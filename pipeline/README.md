# nbadfs.com daily pipeline

How the daily show bundles from Grok get into the site. Read this first in a new chat.

## Setup (once per new chat)
- Clone the repo to `/home/claude/nba-2026-27` (the prompt template uses that path).
- `pip install --break-system-packages highspy` (scripts/ownership.py needs it).
- `mkdir -p transcripts/extra` (transcripts are not kept in git).
- `mkdir -p /tmp/claude-0/log && cp pipeline/prompt_tpl.txt /tmp/claude-0/log/` (helpers write their output files there).
- Find the last transcript number: `ls transcripts/extra | sort -V | tail -1` (files are `xNNN_DATE.txt`). Number new ones from the next number up.

## Daily bundle (`fresh_DATE.txt`)
1. Split on lines starting with `===` into `transcripts/extra/xNNN_DATE.txt`, using the date in each header.
2. Load last night's box scores: `python3 scripts/results.py --date <last night>`.
3. Build one prompt per transcript:
   `sed -e "s/{X}/xNNN/g" -e "s/{D}/DATE/g" -e "s/{L}/LNNN/g" -e "s/{N}/NNN/g" /tmp/claude-0/log/prompt_tpl.txt > /tmp/claude-0/log/pNNN.txt`
4. Run one general-purpose helper per one or two transcripts. Each one reads its prompt and writes `LNNN.json` (notes), `RNNN.json` (if-he-sits facts) and `ONNN.json` (show ownership) in /tmp/claude-0/log.
   - DFS slate shows only: record clearly stated DraftKings ownership for one named player. Skip FanDuel, ranges, group statements, sim win rates, exposures, leverage and "unowned". Never invent numbers.
5. `sed -i 's/Mohamed Bamba/Mo Bamba/g'` on the L and R files.
6. Write a config and merge:
   `{"shows":[["xNNN","Show Name","PFX-"]],"logs":["LNNN"],"out":"/tmp/claude-0/log/KNNN.json"}`
   `python3 pipeline/merge_bundle.py cfg.json`
7. Append R files to `data/role_facts.json`, deduped on (team, out, gains, date), indent=1.
8. Ownership: `python3 pipeline/own_merge.py /tmp/claude-0/log/ONNN.json PFX-MMDD DATE` (keeps the first number per player; falls back to team + last name for site nicknames such as Dom Barlow).
9. Run in order: `scripts/playerlog.py --add KNNN.json`, `scripts/player_db.py`, `scripts/night_why.py` (when a recap is included), `scripts/ownership.py`, `scripts/brief.py`, `scripts/build.py`.
0. **Paywall (12/14): subscriber data is locked.** Git holds only `data/**/*.enc` plus the free files (`data/free/`, `data/nights.json`, `data/shorts.*`). Start every session with `git pull -q && python3 scripts/vault.py open` (key in /root/.nbadfs/master, same as the GitHub secret NBADFS_MASTER and the gate's Script Property MASTER). Before every commit run `python3 scripts/free_build.py && python3 scripts/vault.py seal`, then `git add data`. After `git pull --rebase` run `vault.py open` again. Purge the `.enc` paths on jsDelivr, not the plain ones. Gate: Apps Script "nbadfs gate" bound to the "nbadfs subscribers" Sheet (both nascardataguy2@gmail.com); code copy in gate/Code.gs. Subscribers: one row per Google account (Email, Ends = last day, Paid, Note).
10. Commit as nascardataguy2 (`git -c user.name="nascardataguy2" -c user.email="nascardataguy2@users.noreply.github.com" commit`) after `free_build.py` + `vault.py seal`, then `git pull -q --rebase -X theirs && git push -q && python3 scripts/vault.py open`. Confirm live on nascardataguy2.github.io/nba-2026-27.

## Show prefixes
LO- Locked On, OMS- Old Man Squad, FA- Fantasy Alarm, RW- RotoWire, SE- Sports Ethos, TL- Tory Langley, N2S- Number Two Sports, YN- Yahoo NBA, SP- Splash Play, STK- Stokastic, DB- Dan Besbris (X posts and recaps), KOC- The Kevin O'Connor Show.

## Midday updates
- Besbris X posts (`updates_*.txt`): save as the next transcript, write short notes by hand in an L file only when the post names a player fact, then merge as above.
- Stokastic and Splash Play slate shows arrive in the afternoon; same steps, one helper each.

## Standing facts
Keep the confirmed facts in `prompt_tpl.txt` current (trades, coaching changes, long injuries). Teams always come from box scores, never from the shows or memory.

## Projections
`scripts/projections.py` runs hourly in GitHub Actions. When its baseline table is late, it posts early projections from each player's last 3 games, and the next run replaces them.

## Hand-written Why (every bundle and every afternoon update, after the merge)
The site's "Why" for each player comes from `data/why.json` ({"date", "players": {name: text}}), written by helpers, not by a rule.
1. `python3 pipeline/why_inputs.py /tmp/claude-0/log/why 19` (one input file per ~19 players on today's slate; run after projections for today are up).
2. For each batch N: `sed -e "s/{N}/N/g" -e "s/{D}/DATE/g" pipeline/why_tpl.txt > /tmp/claude-0/log/why/pN.txt`, then one general-purpose helper per batch: "Read and follow /tmp/claude-0/log/why/pN.txt exactly."
3. Combine every `why_out_N.json` into `data/why.json` with today's date. Check: every player covered, no two Whys open with the same three words, no banned filler. Fix by hand if needed.
4. Run `scripts/projections.py`, `scripts/stars.py`, `scripts/ownership.py`, `scripts/brief.py`, `scripts/build.py`, commit and push. The hourly runs keep these Whys for the day.

## Storylines, Trending and Last Night lines (12/10, written by hand every bundle)
The site's words are written from the season's notes, never from box-score reads ("we watch ball, we know ball").
Never name any show, host or site on nbadfs.com (12/14): credit opinions only as "sources". scripts/scrub.py runs in build.py as a safety net and rewrites any name or "the show" to "sources".
1. Storylines: `python3 pipeline/story_inputs.py /tmp/claude-0/log/story_in.json`, then `sed "s/{D}/DATE/g" pipeline/story_tpl.txt > /tmp/claude-0/log/story_p.txt`, helper: "Read and follow /tmp/claude-0/log/story_p.txt exactly", then `python3 pipeline/story_merge.py /tmp/claude-0/log/story_out.json`. Long-term outs (3+ straight games) are never a storyline.
2. Trending: run brief.py, `python3 pipeline/trend_inputs.py /tmp/claude-0/log/trend_in.json`, template pipeline/trend_tpl.txt, then save the output as data/trend_why.json {"date","players"} and run brief.py again.
3. Last Night: `python3 pipeline/night_inputs.py LASTNIGHT /tmp/claude-0/log/night_in.json`, template pipeline/night_tpl.txt, then add the output to data/night_hand.json {"nights": {LASTNIGHT: {...}}} then run `python3 pipeline/check_claims.py LASTNIGHT` and fix every flag by hand (a line that calls a player out who played that night is wrong; a late-game "sat" can be fine), and run night_why.py and brief.py.
