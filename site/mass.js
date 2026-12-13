/* nbadfs.com mass entry: build up to 150 DraftKings Classic lineups with exposure limits,
   a little projection variety, and fill a DraftKings entries file (DKEntries.csv).
   Pure functions; app.js loads this file and passes the solver (lp.js) in. */
(function(root){
  var CORE = ['PG','SG','SF','PF','C','G','F'], SLOTS = ['PG','SG','SF','PF','C','G','F','UTIL'];
  var HALL = [];
  for (var hm = 1; hm < 128; hm++){ HALL.push(CORE.filter(function(x, i){ return hm & (1 << i); })); }

  function elig(pos){
    var e = {};
    String(pos || '').split('/').forEach(function(x){ e[x] = 1; if (x === 'PG' || x === 'SG') e.G = 1; if (x === 'SF' || x === 'PF') e.F = 1; });
    e.UTIL = 1; return e;
  }
  function assign(pl){
    var order = ['C','PG','SG','SF','PF','G','F','UTIL'], used = {}, res = {}, E = pl.map(function(p){ return elig(p.pos); });
    function go(k){
      if (k === order.length) return true;
      for (var i = 0; i < pl.length; i++) if (!used[i] && E[i][order[k]]){ used[i] = 1; res[order[k]] = pl[i]; if (go(k + 1)) return true; used[i] = 0; }
      return false;
    }
    return go(0) ? res : null;
  }
  // Seeded random numbers so the same settings give the same 150.
  function rng(seed){
    var s = (seed >>> 0) || 1;
    return function(){ s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  }
  function gauss(r){ var u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }

  // One lineup. score[i] is the (varied) projection; force[i] 1 = must play, -1 = cannot play.
  function solveOne(lp, pool, score, force, prev, diff, floor){
    var m = {optimize:'dk', opType:'max', constraints:{sal:{max:50000, min:floor || 0}, n:{equal:8}}, variables:{}, ints:{}}, games = {};
    HALL.forEach(function(h, j){ m.constraints['h' + j] = {min:h.length}; });
    pool.forEach(function(p, i){
      if (force[i] < 0) return;
      var g = [p.team, p.opp].sort().join('_'), e = elig(p.pos), v = {dk:score[i], sal:p.salary, n:1};
      games[g] = 1; v['g_' + g] = 1; v['u' + i] = 1;
      m.constraints['u' + i] = force[i] > 0 ? {equal:1} : {max:1};
      HALL.forEach(function(h, j){ for (var q = 0; q < h.length; q++) if (e[h[q]]){ v['h' + j] = 1; break; } });
      prev.forEach(function(L, j){ if (L.keys[p.key]) v['L' + j] = 1; });
      m.variables['y' + i] = v; m.ints['y' + i] = 1;
    });
    var gk = Object.keys(games);
    if (gk.length < 2) return null;
    gk.forEach(function(g){ m.constraints['g_' + g] = {max:7}; });
    prev.forEach(function(L, j){ m.constraints['L' + j] = {max:8 - diff}; });
    var r = lp.Solve(m);
    if (!r.feasible) return null;
    var pl = [];
    pool.forEach(function(p, i){ if (force[i] >= 0 && r['y' + i] > 0.5) pl.push(p); });
    if (pl.length !== 8) return null;
    var slots = assign(pl);
    if (!slots) return null;
    var keys = {}, sal = 0, dk = 0;
    pl.forEach(function(p){ keys[p.key] = 1; sal += p.salary; dk += p.dk; });
    return {slots:slots, keys:keys, salary:sal, dk:dk};
  }

  // Pool trimmed to players who could matter, so 150 solves stay fast: everyone locked or
  // with a minimum, plus the best projections per position and per salary band.
  function trim(pool, keep, per, band){
    per = per || 14; band = band || 24;
    var by = pool.slice().sort(function(a, b){ return b.dk - a.dk; }), take = {};
    by.forEach(function(p){ if (keep[p.key]) take[p.key] = 1; });
    ['PG','SG','SF','PF','C'].forEach(function(pos){
      by.filter(function(p){ return elig(p.pos)[pos]; }).slice(0, per).forEach(function(p){ take[p.key] = 1; });
    });
    var val = pool.slice().sort(function(a, b){ return b.dk / b.salary - a.dk / a.salary; });
    val.slice(0, band).forEach(function(p){ take[p.key] = 1; });
    return pool.filter(function(p){ return take[p.key]; });
  }

  /* opts: n, diff, floor, maxExp (0-100, any player), exp {key: {min, max}} in percent,
     rand (0-0.4: how much each lineup's projections are varied), seed, locks {key:1},
     vol {key: number} optional per-player swing as a share of his projection. */
  function start(poolIn, opts){
    var n = opts.n || 1, exp = opts.exp || {}, locks = opts.locks || {}, keep = {};
    Object.keys(locks).forEach(function(k){ if (locks[k]) keep[k] = 1; });
    Object.keys(exp).forEach(function(k){ if (exp[k] && exp[k].min > 0) keep[k] = 1; });
    // Trim for speed, but keep enough players that the exposure caps can fill 8 spots in every lineup.
    var mx = opts.maxExp == null ? 100 : opts.maxExp, pool = poolIn.slice();
    if (n >= 20){
      var need = Math.ceil(8 * 100 / mx * 2.2), per = 14, band = 24;
      pool = trim(poolIn, keep, per, band);
      while (pool.length < need && pool.length < poolIn.length){ per += 4; band += 8; pool = trim(poolIn, keep, per, band); }
    }
    // Big builds always vary projections a little: identical inputs make the solver crawl.
    if (n >= 20 && !(opts.rand > 0)) opts = Object.assign({}, opts, {rand:0.05});
    var S0 = {n:n, pool:pool, lines:[], misses:0, done:false, r:rng(opts.seed || 20261211), locks:locks,
      diff:Math.max(1, opts.diff || 1), floor:opts.floor || 0, rand:opts.rand || 0, vol:opts.vol || {},
      cnt:pool.map(function(){ return 0; }),
      cap:pool.map(function(p){
        // A player's own minimum beats the "any player" limit.
        var e = exp[p.key], mx = e && e.max != null ? e.max : (locks[p.key] ? 100 : (opts.maxExp == null ? 100 : opts.maxExp));
        return Math.max(e && e.min ? Math.ceil(e.min / 100 * n - 1e-9) : 0, Math.floor(mx / 100 * n + 1e-9));
      }),
      need:pool.map(function(p){ var e = exp[p.key]; return e && e.min ? Math.ceil(e.min / 100 * n - 1e-9) : 0; })};
    // Lineups already chosen (from the sim) count toward exposure and the "different players" rule.
    (opts.have || []).forEach(function(L){ S0.lines.push(L); pool.forEach(function(p, j){ if (L.keys[p.key]) S0.cnt[j]++; }); });
    return S0;
  }
  // Builds lineups until there are `upto` of them (or nothing more fits).
  function more(lp, S, upto){
    var pool = S.pool;
    upto = Math.min(upto, S.n);   // never past the count asked for (12/13: 97 from the sim + steps of 3 made 151)
    while (S.lines.length < upto && !S.done){
      var left = S.n - S.lines.length;
      var force = pool.map(function(p, j){
        if (S.locks[p.key]) return 1;
        if (S.cnt[j] >= S.cap[j]) return -1;
        if (S.need[j] - S.cnt[j] >= left) return 1;   // he must be in every lineup left to reach his minimum
        return 0;
      });
      var score = pool.map(function(p, j){
        if (!S.rand) return p.dk;
        var sd = S.rand * (S.vol[p.key] != null ? S.vol[p.key] / 0.3 : 1);   // 0.3 is a typical swing
        // Players still short of their minimum get a small push so minimums fill early, not all at the end.
        var push = S.need[j] > S.cnt[j] ? 0.08 * (S.need[j] - S.cnt[j]) / left : 0;
        return Math.max(0, p.dk * (1 + push + sd * gauss(S.r)));
      });
      var L = solveOne(lp, pool, score, force, S.lines, S.diff, S.floor);
      if (!L && S.rand) L = solveOne(lp, pool, pool.map(function(p){ return p.dk; }), force, S.lines, S.diff, S.floor);
      if (!L){ if (!S.rand || ++S.misses >= 25) S.done = true; continue; }
      S.lines.push(L);
      pool.forEach(function(p, j){ if (L.keys[p.key]) S.cnt[j]++; });
    }
    if (S.lines.length >= S.n) S.done = true;
    return S;
  }
  function note(S){
    var t = S.lines.length < S.n ? 'Only ' + S.lines.length + ' of ' + S.n + ' lineups fit these settings. Loosen an exposure limit, a lock or the salary minimum.' : '';
    var short = S.pool.filter(function(p, j){ return S.need[j] && S.cnt[j] < S.need[j]; }).map(function(p){ return p.player; });
    if (short.length) t += (t ? ' ' : '') + 'These players fell short of their minimum: ' + short.join(', ') + '.';
    return t;
  }
  function build(lp, poolIn, opts){
    var S = more(lp, start(poolIn, opts), opts.n || 1);
    return {lines:S.lines, note:note(S)};
  }
  // Same result as build(), a few lineups at a time so the page stays responsive.
  function buildAsync(lp, poolIn, opts, onStep){
    var S = start(poolIn, opts);
    return new Promise(function(res){
      (function step(){
        more(lp, S, S.lines.length + 3);
        if (onStep) onStep(S.lines.length, S.n);
        if (S.done) return res({lines:S.lines, note:note(S)});
        setTimeout(step, 0);
      })();
    });
  }

  /* Picks lineups from the sim (data/sim_lineups.json), best top 1% rate first, inside the
     same limits as build(): caps, minimums, locks, players taken out, "different players". 
     cands: [{ids, top1, win}], byId: {dkid: player in tonight's pool (with .key)}. */
  function pickSim(cands, byId, opts){
    var n = opts.n, diff = Math.max(1, opts.diff || 1), exp = opts.exp || {}, locks = opts.locks || {}, floor = opts.floor || 0;
    var cnt = {}, lines = [], lk = Object.keys(locks).filter(function(k){ return locks[k]; });
    function need(k){ var e = exp[k]; return e && e.min ? Math.ceil(e.min / 100 * n - 1e-9) : 0; }
    function cap(k){ var e = exp[k]; var mx = e && e.max != null ? e.max : (locks[k] ? 100 : (opts.maxExp == null ? 100 : opts.maxExp)); return Math.max(need(k), Math.floor(mx / 100 * n + 1e-9)); }
    var mins = Object.keys(exp).filter(function(k){ return need(k) > 0; });
    var C = cands.map(function(c){
      var pl = c.ids.map(function(id){ return byId[String(id)]; });
      if (pl.some(function(p){ return !p; })) return null;
      var keys = {}, sal = 0, dk = 0, slots = {};
      pl.forEach(function(p, i){ keys[p.key] = 1; sal += p.salary; dk += p.dk; slots[SLOTS[i]] = p; });
      if (sal < floor || sal > 50000) return null;
      return {slots:slots, keys:keys, salary:sal, dk:dk, top1:c.top1, win:c.win, cash:c.cash};
    }).filter(function(x){ return x; });
    var used = {};
    function find(must){
      var pick = -1;
      for (var i = 0; i < C.length && pick < 0; i++){
        if (used[i]) continue;
        var L = C[i], ok = true, ks = Object.keys(L.keys);
        for (var a = 0; a < must.length && ok; a++) if (!L.keys[must[a]]) ok = false;
        for (var b = 0; b < ks.length && ok; b++) if ((cnt[ks[b]] || 0) >= cap(ks[b])) ok = false;
        for (var c2 = 0; c2 < lines.length && ok; c2++){
          var same = 0; for (var d = 0; d < ks.length; d++) if (lines[c2].keys[ks[d]]) same++;
          if (same > 8 - diff) ok = false;
        }
        if (ok) pick = i;
      }
      return pick;
    }
    while (lines.length < n){
      var left = n - lines.length, hard = lk.slice(), pace = lk.slice();
      mins.forEach(function(k){
        var c = cnt[k] || 0;
        if (need(k) - c >= left) hard.push(k);
        // Keep minimums on pace: behind schedule means this lineup should include him.
        if (c < need(k) * (lines.length + 1) / n) pace.push(k);
      });
      var pick = pace.length > hard.length ? find(pace) : -1;
      if (pick < 0) pick = find(hard);
      if (pick < 0) break;
      used[pick] = 1; lines.push(C[pick]);
      Object.keys(C[pick].keys).forEach(function(k){ cnt[k] = (cnt[k] || 0) + 1; });
    }
    return lines;
  }

  // Exposure table: [{key, player, team, n, pct}] sorted high to low.
  function exposures(lines, byKey){
    var c = {};
    lines.forEach(function(L){ Object.keys(L.keys).forEach(function(k){ c[k] = (c[k] || 0) + 1; }); });
    return Object.keys(c).map(function(k){ var p = byKey[k] || {}; return {key:k, player:p.player || k, team:p.team || '', n:c[k], pct:100 * c[k] / lines.length}; })
      .sort(function(a, b){ return b.n - a.n; });
  }

  // ---- DraftKings entries file (Lineups > Edit Entries > Download) ----
  function parseCsv(text){
    var rows = [], row = [], f = '', q = false;
    text = String(text).replace(/^﻿/, '');
    for (var i = 0; i < text.length; i++){
      var c = text[i];
      if (q){
        if (c === '"'){ if (text[i + 1] === '"'){ f += '"'; i++; } else q = false; }
        else f += c;
      } else if (c === '"') q = true;
      else if (c === ','){ row.push(f); f = ''; }
      else if (c === '\n' || c === '\r'){ if (c === '\r' && text[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
      else f += c;
    }
    if (f !== '' || row.length){ row.push(f); rows.push(row); }
    return rows;
  }
  function csvCell(s){ s = String(s == null ? '' : s); return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
  // Reads the file: which rows are entries, where the 8 roster columns are, and the
  // DraftKings player list on the right side (to check the file is for tonight's slate).
  function readEntries(text){
    var rows = parseCsv(text), head = rows[0] || [];
    var idc = head.indexOf('Entry ID');
    if (idc < 0) return {error:'This does not look like a DraftKings entries file. On DraftKings, go to Lineups, then Edit Entries, pick the NBA slate and click Download.'};
    var cols = [], used = {};
    SLOTS.forEach(function(s){
      for (var c = idc; c < head.length; c++) if (!used[c] && String(head[c]).trim() === s){ cols.push(c); used[c] = 1; return; }
      cols.push(-1);
    });
    if (cols.indexOf(-1) >= 0) return {error:'This entries file is not for DraftKings NBA Classic (it needs PG, SG, SF, PF, C, G, F and UTIL columns). Showdown files are not supported yet.'};
    var entries = [];
    for (var r = 1; r < rows.length; r++){
      var id = String(rows[r][idc] || '').trim();
      if (/^\d+$/.test(id)) entries.push(r);
    }
    // Player list: a header row with "ID" and "Name + ID" somewhere to the right.
    var ids = {}, ic = -1, hr = -1, nc = -1;
    for (var r2 = 0; r2 < rows.length && ic < 0; r2++){
      for (var c2 = cols[7] + 1; c2 < rows[r2].length; c2++) if (String(rows[r2][c2]).trim() === 'ID' && rows[r2].indexOf('Name + ID') >= 0){ ic = c2; hr = r2; nc = rows[r2].indexOf('Name + ID'); break; }
    }
    if (ic >= 0) for (var r3 = hr + 1; r3 < rows.length; r3++){ var v = String(rows[r3][ic] || '').trim(); if (/^\d+$/.test(v)) ids[v] = String(rows[r3][nc] || '').trim() || 1; }
    return {rows:rows, cols:cols, entries:entries, ids:ids, hasList:ic >= 0};
  }
  // Puts lineup k into entry k. Returns {csv, filled, extra (entries left as they were), missing (our ids not in their list)}.
  function fillEntries(file, lines){
    var rows = file.rows.map(function(r){ return r.slice(); }), filled = 0, missing = {};
    file.entries.forEach(function(r, k){
      var L = lines[k];
      if (!L) return;
      SLOTS.forEach(function(s, j){
        var p = L.slots[s], c = file.cols[j];
        while (rows[r].length <= c) rows[r].push('');
        // Use DraftKings' own "Name (ID)" text from their player list when the file has it.
        var dk = file.ids[String(p.dkid)];
        rows[r][c] = typeof dk === 'string' && dk ? dk : p.player + ' (' + p.dkid + ')';
        if (file.hasList && !file.ids[String(p.dkid)]) missing[p.player] = 1;
      });
      filled++;
    });
    var csv = rows.map(function(r){ return r.map(csvCell).join(','); }).join('\r\n') + '\r\n';
    return {csv:csv, filled:filled, extra:Math.max(0, file.entries.length - lines.length), missing:Object.keys(missing)};
  }

  root.R4PMASS = {pickSim:pickSim, build:build, buildAsync:buildAsync, exposures:exposures, readEntries:readEntries, fillEntries:fillEntries, parseCsv:parseCsv, SLOTS:SLOTS};
  if (typeof module !== 'undefined') module.exports = root.R4PMASS;
})(typeof window !== 'undefined' ? window : this);
