"""Lock and unlock nbadfs.com's paid data (12/14 paywall).

The repo is public, so every data file except the free ones is kept in git only as
an encrypted copy (FILE.enc). Plain files stay on disk for the scripts and are
ignored by git (see .gitignore).

  python3 scripts/vault.py open    # after git pull / checkout: .enc -> plain files
  python3 scripts/vault.py seal    # before git add/commit: plain files -> .enc

Key: AES-256-GCM. The key for month M is HMAC-SHA256(MASTER, "nbadfs-site-" + M).
The site gets the same monthly keys from the Google gate (Apps Script) after a
subscriber signs in, and decrypts the .enc files in the browser.
File format: b"NBX1" + month (7 ascii bytes, e.g. 2026-12) + nonce (12) + ciphertext.
The nonce is the first 12 bytes of HMAC(key, plaintext), so an unchanged file gives
the same bytes (no git churn) and a new month re-locks everything once.

MASTER comes from the NBADFS_MASTER environment variable (GitHub secret) or
/root/.nbadfs/master. A copy lives in the Apps Script project's Script Properties.
"""
import hashlib
import hmac
import os
import sys
from datetime import datetime, timedelta, timezone

from cryptography.hazmat.primitives.ciphers.aead import AESGCM

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
D = os.path.join(ROOT, "data")
MAGIC = b"NBX1"
# Free files stay plain and public (paths relative to data/).
FREE = {"nights.json", "shorts.txt", "shorts.json"}
FREE_DIRS = ("free/",)
# Local-only folders git never tracked (left alone).
SKIP_DIRS = ("stats/", "season/")


def master():
    m = os.environ.get("NBADFS_MASTER", "").strip()
    if not m:
        p = "/root/.nbadfs/master"
        if os.path.exists(p):
            m = open(p).read().strip()
    if not m:
        sys.exit("vault: no key (set NBADFS_MASTER or put it in /root/.nbadfs/master)")
    return m


def month_now():
    et = datetime.now(timezone.utc) - timedelta(hours=5)
    return et.strftime("%Y-%m")


def key_for(month, m):
    return hmac.new(m.encode(), ("nbadfs-site-" + month).encode(), hashlib.sha256).digest()


def is_free(rel):
    return rel in FREE or rel.startswith(FREE_DIRS)


def plain_files():
    out = []
    for dp, dn, fn in os.walk(D):
        rel_dir = os.path.relpath(dp, D).replace(os.sep, "/")
        rel_dir = "" if rel_dir == "." else rel_dir + "/"
        if rel_dir.startswith(SKIP_DIRS):
            continue
        for f in fn:
            rel = rel_dir + f
            if f.endswith(".enc") or is_free(rel):
                continue
            out.append(rel)
    return sorted(out)


def enc_files():
    out = []
    for dp, dn, fn in os.walk(D):
        rel_dir = os.path.relpath(dp, D).replace(os.sep, "/")
        rel_dir = "" if rel_dir == "." else rel_dir + "/"
        for f in fn:
            if f.endswith(".enc"):
                out.append(rel_dir + f)
    return sorted(out)


def seal_bytes(data, month, m):
    k = key_for(month, m)
    nonce = hmac.new(k, data, hashlib.sha256).digest()[:12]
    return MAGIC + month.encode() + nonce + AESGCM(k).encrypt(nonce, data, None)


def open_bytes(blob, m):
    if blob[:4] != MAGIC:
        raise ValueError("not a vault file")
    month = blob[4:11].decode()
    nonce, ct = blob[11:23], blob[23:]
    return AESGCM(key_for(month, m)).decrypt(nonce, ct, None)


def seal():
    m, month = master(), month_now()
    plain = plain_files()
    # Safety: after a fresh checkout the plain files are not there yet. Sealing then
    # would be harmless, but it means "open" was skipped, so stop and say so.
    missing = [r for r in enc_files() if not os.path.exists(os.path.join(D, r[:-4]))]
    if len(missing) > 5:
        sys.exit(f"vault seal: {len(missing)} locked files have no plain copy; run 'vault.py open' first")
    wrote = 0
    for rel in plain:
        src = os.path.join(D, rel)
        with open(src, "rb") as fh:
            data = fh.read()
        out = seal_bytes(data, month, m)
        dst = src + ".enc"
        if os.path.exists(dst):
            with open(dst, "rb") as fh:
                if fh.read() == out:
                    continue
        with open(dst, "wb") as fh:
            fh.write(out)
        wrote += 1
    print(f"vault seal: {len(plain)} files, {wrote} changed, key {month}")


def open_all():
    m = master()
    n = 0
    for rel in enc_files():
        src = os.path.join(D, rel)
        with open(src, "rb") as fh:
            data = open_bytes(fh.read(), m)
        dst = src[:-4]
        if os.path.exists(dst):
            with open(dst, "rb") as fh:
                if fh.read() == data:
                    continue
        with open(dst, "wb") as fh:
            fh.write(data)
        n += 1
    print(f"vault open: {len(enc_files())} files, {n} written")


def check():
    """Exit 1 if any plain paid file differs from its .enc (forgot to seal)."""
    m = master()
    bad = []
    for rel in plain_files():
        src = os.path.join(D, rel)
        enc = src + ".enc"
        if not os.path.exists(enc):
            bad.append(rel)
            continue
        with open(src, "rb") as a, open(enc, "rb") as b:
            if open_bytes(b.read(), m) != a.read():
                bad.append(rel)
    print("vault check:", "ok" if not bad else f"{len(bad)} unsealed: {bad[:8]}")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else ""
    {"seal": seal, "open": open_all, "check": check}.get(cmd, lambda: sys.exit(__doc__))()
