(function(){
  var SOURCES = [
    'https://nascardataguy2.github.io/nba-2026-27/data/db.json',
    'https://cdn.jsdelivr.net/gh/nascardataguy2/nba-2026-27@main/data/db.json'
  ];
  var SSOURCES = [
    'https://nascardataguy2.github.io/nba-2026-27/data/stars.json',
    'https://cdn.jsdelivr.net/gh/nascardataguy2/nba-2026-27@main/data/stars.json'
  ];
  var PSOURCES = [
    'https://nascardataguy2.github.io/nba-2026-27/data/projections.json',
    'https://cdn.jsdelivr.net/gh/nascardataguy2/nba-2026-27@main/data/projections.json'
  ];
  var CSOURCES = [
    'https://nascardataguy2.github.io/nba-2026-27/data/context_notes.json',
    'https://cdn.jsdelivr.net/gh/nascardataguy2/nba-2026-27@main/data/context_notes.json'
  ];
  var GLSOURCES = [
    'https://nascardataguy2.github.io/nba-2026-27/data/gamelogs.json',
    'https://cdn.jsdelivr.net/gh/nascardataguy2/nba-2026-27@main/data/gamelogs.json'
  ];
  var NSOURCES = [
    'https://nascardataguy2.github.io/nba-2026-27/data/nights.json',
    'https://cdn.jsdelivr.net/gh/nascardataguy2/nba-2026-27@main/data/nights.json'
  ];
  var RSOURCES = [
    'https://nascardataguy2.github.io/nba-2026-27/data/season.json',
    'https://cdn.jsdelivr.net/gh/nascardataguy2/nba-2026-27@main/data/season.json'
  ];
  var LPSOURCES = [
    'https://cdn.jsdelivr.net/gh/nascardataguy2/nba-2026-27@main/site/lp.js',
    'https://nascardataguy2.github.io/nba-2026-27/site/lp.js'
  ];
  var SIMSOURCES = [
    'https://nascardataguy2.github.io/nba-2026-27/data/sim_lineups.json',
    'https://cdn.jsdelivr.net/gh/nascardataguy2/nba-2026-27@main/data/sim_lineups.json'
  ];
  var MASSSOURCES = [
    'https://cdn.jsdelivr.net/gh/nascardataguy2/nba-2026-27@main/site/mass.js',
    'https://nascardataguy2.github.io/nba-2026-27/site/mass.js'
  ];
  var GBASE = [
    'https://nascardataguy2.github.io/nba-2026-27/data/games/',
    'https://cdn.jsdelivr.net/gh/nascardataguy2/nba-2026-27@main/data/games/'
  ];
  var NAMES = {ATL:'Atlanta Hawks',BOS:'Boston Celtics',BKN:'Brooklyn Nets',CHA:'Charlotte Hornets',CHI:'Chicago Bulls',CLE:'Cleveland Cavaliers',DAL:'Dallas Mavericks',DEN:'Denver Nuggets',DET:'Detroit Pistons',GSW:'Golden State Warriors',HOU:'Houston Rockets',IND:'Indiana Pacers',LAC:'LA Clippers',LAL:'Los Angeles Lakers',MEM:'Memphis Grizzlies',MIA:'Miami Heat',MIL:'Milwaukee Bucks',MIN:'Minnesota Timberwolves',NOP:'New Orleans Pelicans',NYK:'New York Knicks',OKC:'Oklahoma City Thunder',ORL:'Orlando Magic',PHI:'Philadelphia 76ers',PHX:'Phoenix Suns',POR:'Portland Trail Blazers',SAC:'Sacramento Kings',SAS:'San Antonio Spurs',TOR:'Toronto Raptors',UTA:'Utah Jazz',WAS:'Washington Wizards'};
  // Team primary colors (Color 1 from teamcolorcodes.com NBA team color codes).
  var TEAMC = {ATL:'#E03A3E',BOS:'#007A33',BKN:'#000000',CHA:'#1D1160',CHI:'#CE1141',CLE:'#860038',DAL:'#00538C',DEN:'#0E2240',DET:'#C8102E',GSW:'#1D428A',HOU:'#CE1141',IND:'#002D62',LAC:'#C8102E',LAL:'#552583',MEM:'#5D76A9',MIA:'#98002E',MIL:'#00471B',MIN:'#0C2340',NOP:'#0C2340',NYK:'#006BB6',OKC:'#007AC1',ORL:'#0077C0',PHI:'#006BB6',PHX:'#1D1160',POR:'#E03A3E',SAC:'#5A2D81',SAS:'#C4CED4',TOR:'#CE1141',UTA:'#002B5C',WAS:'#002B5C'};
  var LIGHT = {SAS:1};
  // Team badges: every team a different, easy-to-read look ([background, text, outline]).
  var TBADGE = {ATL:['#C1D32F','#26282A'],BOS:['#007A33','#FFFFFF'],BKN:['#FFFFFF','#000000','#000000'],CHA:['#00788C','#FFFFFF'],
    CHI:['#CE1141','#FFFFFF'],CLE:['#860038','#FDBB30'],DAL:['#B8C4CA','#00538C'],DEN:['#FEC524','#0E2240'],DET:['#1D42BA','#FFFFFF'],
    GSW:['#1D428A','#FFC72C'],HOU:['#000000','#C4CED4'],IND:['#002D62','#FDBB30'],LAC:['#FFFFFF','#C8102E','#1D428A'],LAL:['#552583','#FDB927'],
    MEM:['#5D76A9','#FFFFFF'],MIA:['#000000','#F9A01B'],MIL:['#00471B','#EEE1C6'],MIN:['#0C2340','#78BE20'],NOP:['#85714D','#FFFFFF'],
    NYK:['#F58426','#0B1E3C'],OKC:['#007AC1','#FFFFFF'],ORL:['#FFFFFF','#000000','#0077C0'],PHI:['#FFFFFF','#006BB6','#006BB6'],
    PHX:['#1D1160','#E56020'],POR:['#000000','#E03A3E'],SAC:['#5A2D81','#FFFFFF'],SAS:['#C4CED4','#000000'],TOR:['#FFFFFF','#BA0C2F','#BA0C2F'],
    UTA:['#002B5C','#FFFFFF'],WAS:['#FFFFFF','#002B5C','#E31837']};
  var db = null, srcById = {};
  // 12/23: an Own% estimate under 2 shows as "<2%" (a 0.7% would read as a precise number we do not have).
  function ownTxt(v){ return v == null ? '\u2013' : (v < 2 ? '<2%' : n1(v) + '%'); }
  function $(id){ return document.getElementById(id); }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  function srcLink(id){ return ''; }
  function tm(code, first){
    if (!code) return '';
    var b = TBADGE[code], bg = b ? b[0] : (TEAMC[code] || '#5d6370'), fg = b ? b[1] : (LIGHT[code] ? '#15171c' : '#ffffff');
    return '<span class="tm' + (first ? ' first' : '') + '" style="background:' + bg + ';color:' + fg + (b && b[2] ? ';box-shadow:inset 0 0 0 1.5px ' + b[2] : '') + '" title="' + esc(NAMES[code] || code) + '">' + esc(code) + '</span>';
  }

  // ---- Paywall (12/14). Subscribers' data sits locked (AES-GCM) in the public repo as FILE.enc.
  // The gate (Apps Script owned by nascardataguy2, checks the "nbadfs subscribers" Sheet) takes a
  // Google sign-in and hands back this month's key. Everyone else gets data/free/*.json (Quick Hits
  // preview, game times), Last Night (data/nights.json) and Live.
  var GATE = 'https://script.google.com/macros/s/AKfycbx3LuPmDHWD5rDSFrkvyFJ_wCP4bg07l1Cot_mkxTidyCE7k3QlsjByaa5A7P2htv8O/exec';
  var GCLIENT = '113054352222-vnnsf3aq9cl85u1ka07t4sjmrs4tfh02.apps.googleusercontent.com';
  var PAID_TABS = {proj:'Projections', opt:'Optimizer', stars:'Stars & Scrubs', research:'Season', games:'Rotations', teams:'Lineups', players:'Players', injuries:'Injuries'};
  var AUTH = null, KC = {};
  try { AUTH = JSON.parse(localStorage.getItem('nbadfs-auth') || 'null'); } catch (e) { AUTH = null; }
  var PAID = !!(AUTH && AUTH.s && AUTH.keys);
  function authSave(a){
    AUTH = a;
    try { if (a) localStorage.setItem('nbadfs-auth', JSON.stringify(a)); else localStorage.removeItem('nbadfs-auth'); } catch (e) {}
  }
  function gateCall(body){
    return fetch(GATE, {method:'POST', body:JSON.stringify(body)}).then(function(r){ return r.json(); });
  }
  // Keys come back with each check; a signed-in visitor is re-checked once a day.
  var REFRESH = null;
  function authRefresh(){
    if (!AUTH || !AUTH.s) return Promise.resolve(false);
    if (REFRESH) return REFRESH;
    REFRESH = gateCall({a:'keys', s:AUTH.s}).then(function(r){
      if (r && r.ok){ r.at = Date.now(); authSave(r); return true; }
      if (r && r.why){ authSave(r.email ? {email:r.email, why:r.why} : null); if (PAID) location.reload(); }
      return false;
    }).catch(function(){ return false; });
    return REFRESH;
  }
  function keyFor(month){
    if (AUTH && AUTH.keys && AUTH.keys[month]) return Promise.resolve(AUTH.keys[month]);
    return authRefresh().then(function(){
      if (AUTH && AUTH.keys && AUTH.keys[month]) return AUTH.keys[month];
      throw new Error('no key');
    });
  }
  function openLocked(buf){
    var u = new Uint8Array(buf);
    if (String.fromCharCode(u[0], u[1], u[2], u[3]) !== 'NBX1') return Promise.reject(new Error('not locked'));
    var month = String.fromCharCode.apply(null, u.subarray(4, 11));
    return keyFor(month).then(function(hex){
      if (!KC[hex]){
        var kb = new Uint8Array(32);
        for (var i = 0; i < 32; i++) kb[i] = parseInt(hex.substr(i * 2, 2), 16);
        KC[hex] = crypto.subtle.importKey('raw', kb, 'AES-GCM', false, ['decrypt']);
      }
      return KC[hex];
    }).then(function(k){
      return crypto.subtle.decrypt({name:'AES-GCM', iv:u.subarray(11, 23)}, k, u.subarray(23));
    }).then(function(pt){ return new TextDecoder().decode(pt); });
  }
  // Where a data file is read from: free files as they are, paid files locked (.enc) for
  // subscribers, and for everyone else the free slice of db/projections or nothing.
  function srcOf(u){
    if (u.indexOf('/data/') < 0 || /\/data\/(nights\.json|free\/)/.test(u)) return {u:u};
    if (PAID) return {u:u + '.enc', enc:true};
    var f = u.replace(/\/data\/(db|projections)\.json$/, '/data/free/$1.json');
    return f !== u ? {u:f} : null;
  }
  function fetchFirst(urls, asText){
    var i = 0;
    function next(){
      if (i >= urls.length) return Promise.reject(new Error('all sources failed'));
      var src = srcOf(urls[i++]);
      if (!src) return next();
      var u = src.u + (src.u.indexOf('github.io') > -1 ? ('?t=' + Date.now()) : '');
      return fetch(u, {cache:'no-store'}).then(function(r){
        if (!r.ok) throw new Error('bad status');
        if (!src.enc) return asText ? r.text() : r.json();
        return r.arrayBuffer().then(openLocked).then(function(t){ return asText ? t : JSON.parse(t); });
      }).catch(next);
    }
    return next();
  }

  function quick(){
    var q = db.quickhits || {}, B = db.brief || {};
    function nm(name, team, past){ return '<span class="who">' + esc(name) + '</span>' + (past ? '' : b2bN(name, team)) + tm(team); }
    function sec(cls, title, hint, body){ return body ? '<div class="panel ' + cls + '"><h2>' + title + '</h2>' + (hint ? '<p class="hint">' + hint + '</p>' : '') + body + '</div>' : ''; }
    function d1(v){ return (Math.round(v * 10) / 10).toFixed(1); }
    function day(s){ var d = new Date(s + 'T12:00:00'); return isNaN(d) ? s : d.toLocaleDateString('en-US', {weekday:'long', month:'short', day:'numeric'}); }
    // Last Night recap for Quick Hits: in the left column under Where the Field Is Going on slate
    // days, full width when there are no games.
    function lastQ(L){
      var lastH = '';
      if (L.date){
          var lt = (L.top || []).slice(0, 3).map(function(x){ return '<div class="hit">' + nm(x.player, x.team, 1) + ' <span class="bs-n">' + d1(x.dk) + ' DK in ' + Math.round(x.min) + ' min (' + x.pts + ' pts, ' + x.reb + ' reb, ' + x.ast + ' ast)</span>' + (x.why ? '<p class="tr-why">' + esc(x.why) + '</p>' : '') + '</div>'; }).join('');
          var ls = (L.surprise || []).slice(0, 3).map(function(x){ return '<div class="hit">' + nm(x.player, x.team, 1) + '<p>He played ' + Math.round(x.min) + (Math.round(x.min) === 1 ? ' minute' : ' minutes') + '; we projected ' + d1(x.proj) + '.</p>' + (x.why && !/^He played \d+ minutes/.test(x.why) ? '<p class="tr-why">' + esc(x.why) + '</p>' : '') + '</div>'; }).join('');
          var li = (L.injuries || []).slice(0, 3).map(function(x){ return '<div class="hit">' + nm(x.player, x.team, 1) + '<p>' + esc(x.text) + '</p></div>'; }).join('');
          lastH = sec('last', 'Last Night', esc(day(L.date)) + '. More on each player in his notes.',
            (lt ? '<h3 class="bf-h">Top DK games</h3>' + lt : '') + (li ? '<h3 class="bf-h">Injuries</h3>' + li : '') + (ls ? '<h3 class="bf-h">Minutes surprises</h3>' + ls : ''));
      }
      return lastH;
    }
    var html = '';
    if (db.free){
      // Free Quick Hits: tonight's games, the first 2 Storylines in full and a headline for the rest.
      var fq = (q.storylines || {}), fit = fq.items || [];
      if (B.date === etNow().day && (B.cards || []).length) html += gameTiles(B.cards);
      html += sec('story', 'Storylines', 'The biggest news around the league.', fit.map(function(it){
        if (it.text) return '<div class="hit">' + nm(it.player, it.team) + '<p>' + esc(it.text) + '</p></div>';
        return '<div class="hit pw-head">' + nm(it.player, it.team) + ' <span class="pw-lock" aria-hidden="true">' + LOCKI + '</span><p>' + esc(it.head) + '</p></div>';
      }).join('') + '<p class="pw-more"><b>Subscribers see all ' + (fq.total || fit.length) + ' storylines</b>, every if-he-sits pick, what changed today and where the field is going. <button type="button" class="pw-btn" data-go="proj">$49 for a full year</button></p>');
      html += lastQ(B.last || {});
      $('v-quick').innerHTML = html;
      return;
    }
    var today = PJ && PJ.date ? PJ.date : '';
    var live = B.date && B.date === today && Object.keys(SLATE).length > 0;
    if (live){
      html += gameTiles(B.cards || []);
      // What changed (a line in the top panel when nothing has changed)
      var ch = B.changed || [];
      if (ch.length){
        // Who benefits: the same teammates the Injuries table shows for this player.
        var injRows = (B.injuries || {}).rows || [];
        var chBen = function(c, phone){
          if (/Probable|Available/.test(c.status)) return phone ? '' : '<span class="bs-n">Expected to play</span>';
          var r = injRows.filter(function(x){ return nkey(x.player) === nkey(c.player); })[0];
          var b = r && r.benefits && r.benefits.length ? r.benefits : null;
          // 12/25: "No fantasy impact" next to a questionable Stephen Curry read as wrong.
          var nb = r && r.none ? r.none : r && r.streak >= 3 ? 'Out his last ' + r.streak + ' games, already in his teammates\' numbers' : r && r.min >= 20 ? 'Check before lock' : 'Little impact';
          if (!b) return phone ? esc(nb) : '<span class="bs-n">' + esc(nb) + '</span>';
          // 12/25: name, salary and the gain only; the full why is on the Injuries page.
          var names = b.map(function(x){ return esc(x.player) + b2bN(x.player, x.team) + ' <span class="bs-n">' + (x.salary ? money(x.salary) + ' \u00b7 ' : '') + '<b>' + esc(x.much) + '</b>' + (x.under ? ' \u00b7 undervalued' : '') + '</span>'; }).join('<br>');
          return (phone ? 'Benefits: ' : '') + names;
        };
        var cls2 = function(st){ return /Out/.test(st) ? 'out' : /Doubtful/.test(st) ? 'dbt' : /Questionable/.test(st) ? 'q' : 'ok'; };
        // Biggest changes first, one action line each; the rest and the full list sit behind "Show more".
        var chItem = function(i){
          var c = /Out/.test(i.st) ? 'out' : /Doubtful/.test(i.st) ? 'dbt' : /Questionable/.test(i.st) ? 'q' : 'ok';
          var line = i.names.length ? '<b>' + esc(i.act) + ':</b> ' + i.names.map(function(n){ return esc(n.player) + b2bN(n.player, n.team) + (n.salary ? ' ' + money(n.salary) : '') + ' <span class="bs-n">' + esc(n.much) + '</span>'; }).join(' \u00b7 ') : (i.none ? '<span class="bs-n">' + esc(i.none) + '</span>' : '');
          return '<div class="chx"><div class="chx-h">' + tm(i.team) + b2bTag(i.team) + ' <span class="bc-st ' + c + '">' + esc(i.head) + '</span> <span class="bs-n">' + esc(i.time) + '</span></div>' + (line ? '<div class="chx-l">' + line + '</div>' : '') + '</div>';
        };
        var CX = B.chg || [], TOPN = 4;
        html += sec('brief-ch', 'What Changed Today', 'Biggest changes since the first report' + (B.first_report ? ' at ' + esc(B.first_report) : '') + '. Check here right before lock.',
          CX.slice(0, TOPN).map(chItem).join('') +
          '<details class="chx-more"><summary>Show more' + (CX.length > TOPN ? ' (' + (CX.length - TOPN) + ' more change' + (CX.length - TOPN === 1 ? '' : 's') + ' + full list)' : ' (full list)') + '</summary>' + CX.slice(TOPN).map(chItem).join('') +
          '<div class="tbl-wrap ch-wrap"><table class="inj-tbl ch-tbl"><thead><tr><th>Player</th><th>Now</th><th>Was</th><th>Who benefits</th><th>Time</th></tr></thead><tbody>' +
          ch.map(function(c){
            return '<tr><td><span class="who">' + esc(c.player) + b2bN(c.player, c.team) + '</span> ' + tm(c.team) + '</td>' +
              '<td data-l="Now"><span class="bc-st ' + cls2(c.status) + '">' + esc(c.status) + '</span></td>' +
              '<td data-l="Was">' + (c.was ? '<span class="bc-st ' + cls2(c.was) + '">' + esc(c.was) + '</span>' : '<span class="bs-n">Not listed</span>') + '</td>' +
              '<td data-l="Who benefits">' + chBen(c) + '</td>' +
              '<td data-l="Time" class="bs-n">' + esc(c.time) + '</td>' +
              '<td class="ch-m"><span class="bc-st ' + cls2(c.status) + '">' + esc(c.status) + '</span> <span class="bs-n">' + (c.was ? 'was ' + esc(c.was.toLowerCase()) : 'newly listed') + '</span>' + (chBen(c, true) ? '<div class="bs-n">' + chBen(c, true) + '</div>' : '') + '</td></tr>';
          }).join('') + '</tbody></table></div></details>');
      }
      // If he sits
      var sitsH = sec('sits', 'If He Sits, Who Benefits', 'Tonight\u2019s games only. Biggest impact first, and new news is flagged.', (B.sits || []).map(function(s){
        var outs = s.outs.map(function(o){ return '<span class="who">' + esc(o.player) + b2bN(o.player, o.team) + '</span>' + (o.new ? ' <span class="bc-new">New</span>' : ''); }).join(', ');
        var ben = s.benefits.map(function(b){ return '<span class="who">' + esc(b.player) + b2bN(b.player, b.team) + '</span>' + ' <span class="bs-n">' + (b.why ? benTxt(b) + '</span>' : (b.gdk != null ? benTxt(b, (s.split_of || []).length > 1) + ' \u00b7 tonight ' : b.subs != null || b.note ? benTxt(b) + ', ' + d1(b.dk) + ' DK, ' : d1(b.min) + ' min (up from ' + d1(b.recent) + '), ' + d1(b.dk) + ' DK, ') + money(b.salary) + '</span>'); }).join('<br>');
        return '<div class="hit">' + tm(s.team) + b2bTag(s.team) + ' ' + outs + ' <span class="arrow">\u2192</span><p>' + ben + '</p></div>';
      }).join(''));
      // A storyline is written from the morning shows. When a player it names has changed status on
      // today's official report since then, say so under it, so it never reads stale.
      var storyUpd = function(it){
        var seen = {}, out = [];
        (B.changed || []).forEach(function(c){  // newest first
          if (seen[c.player]) return;
          var last = c.player.split(' ').slice(-1)[0];
          if (c.team !== it.team && c.player !== it.player) return;
          if (it.text.indexOf(c.player) < 0 && it.text.indexOf(last) < 0 && c.player !== it.player) return;
          seen[c.player] = 1;
          // 12/25: no update line when the storyline already says it ("Update: Luka Doncic is now out"
          // under a story about Doncic being out).
          var stw = {out: /\bout\b/i, questionable: /questionable/i, probable: /probable|back|return/i, available: /available|back|return|cleared/i}[c.status.toLowerCase()];
          if (stw && stw.test(it.text)) return;
          out.push(esc(c.player) + ' is now <b>' + esc(c.status.toLowerCase()) + '</b> (' + esc(c.time) + ')');
        });
        return out.length ? '<p class="st-upd">Update: ' + out.join('; ') + '.</p>' : '';
      };
      // Storylines: tonight's players first, then the rest
      var st = q.storylines || {}, items = (st.items || []).slice().sort(function(a, b){ return (SLATE[b.team] ? 1 : 0) - (SLATE[a.team] ? 1 : 0); });
      var storyH = sec('story', 'Storylines', 'Tonight\u2019s players first, then the rest of the league.', items.slice(0, 5).map(function(it){
        return '<div class="hit">' + nm(it.player, it.team) + stLine(it.player) + '<p>' + esc(stText(it)) + '</p>' + storyUpd(it) + '</div>';
      }).join(''));
      // Trending
      var trWhy = function(h){ return h.why ? '<p class="tr-why">' + esc(h.why) + '</p>' : ''; };
      var tr = (B.hot || []).map(function(h){
        return '<div class="hit">' + nm(h.player, h.team) + ' <span class="tag ' + (h.kind === 'hot' ? 'up' : 'down') + '">' + (h.kind === 'hot' ? 'Hot' : 'Cold') + '</span><p>' + d1(h.last) + ' DK points a game over his last 3, ' + (h.kind === 'hot' ? 'up' : 'down') + ' from ' + d1(h.before) + ' in his ' + h.n + ' games before that.</p>' + trWhy(h) + '</div>';
      }).concat((B.minutes || []).map(function(h){
        return '<div class="hit">' + nm(h.player, h.team) + ' <span class="tag ' + (h.kind === 'up' ? 'up' : 'down') + '">Minutes ' + h.kind + '</span><p>' + d1(h.last) + ' minutes a game over his last 3, ' + (h.kind === 'up' ? 'up' : 'down') + ' from ' + d1(h.before) + ' in his ' + h.n + ' games before that.</p>' + trWhy(h) + '</div>';
      })).join('');
      // Field
      var fl = (B.chalk || []).map(function(p){ return '<div class="hit">' + nm(p.player, p.team) + ' <span class="bs-n">' + ownTxt(p.own) + ' \u00b7 ' + d1(p.dk) + ' DK \u00b7 ' + money(p.salary) + '</span></div>'; }).join('');
      var lv = (B.leverage || []).map(function(p){ return '<div class="hit">' + nm(p.player, p.team) + ' <span class="bs-n">' + ownTxt(p.own) + ' \u00b7 ' + d1(p.dk) + ' DK \u00b7 ' + money(p.salary) + '</span></div>'; }).join('');
      var trendH = sec('up', 'Trending', 'Tonight\u2019s players whose recent games stand out, from the box scores.', tr);
      var fieldH = sec('field', 'Where the Field Is Going', 'Our Own% estimate.', (fl ? '<h3 class="bf-h">Chalk</h3>' + fl : '') + (lv ? '<h3 class="bf-h">Low owned, strong projection</h3>' + lv : ''));
      // Two columns on wide screens, so If He Sits and Storylines sit side by side with no gaps.
      var IJ = B.injuries || {};
      var injL = '<button class="inj-link" type="button" data-go="injuries">Injury report' + (IJ.report ? ' \u00b7 ' + esc(IJ.report.replace(/^0/, '')) + ' ET' : '') + ((IJ.rows || []).filter(function(r){ return r.new; }).length ? ' \u00b7 <b>' + IJ.rows.filter(function(r){ return r.new; }).length + ' new</b>' : '') + ' \u2192</button>';
      html += '<div class="bg-cols"><div class="bg-col">' + injL + sitsH + fieldH + lastQ(B.last || {}) + '</div><div class="bg-col">' + storyH + trendH + '</div></div>';
    } else {
      var st2 = q.storylines || {};
      html += sec('story', 'Storylines', 'The biggest news around the league.', (st2.items || []).slice(0, 8).map(function(it){
        // 12/24: storyUpd is only built on slate days; this no-games branch crashed every
        // subscriber page on a day without games.
        return '<div class="hit">' + nm(it.player, it.team) + stLine(it.player) + '<p>' + esc(stText(it)) + '</p>' + (typeof storyUpd === 'function' ? storyUpd(it) : '') + '</div>';
      }).join(''));
    }
    if (!live) html += lastQ(B.last || {});
    $('v-quick').innerHTML = html;
  }

  var BADGES = [['minutes','Minutes'],['usage','Usage'],['threes','Threes'],['rebounds','Rebounds'],['assists','Assists'],['stocks','Stocks']];
  var bOn = {}, BMAP = {};
  function nkey(s){
    s = String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[.']/g, '').replace(/\u2019/g, '').trim();
    return s.replace(/ (iii|ii|jr)$/, '');
  }
  var SLATE = {}, OUTN = {}, TONLY = false;
  function onSlate(team){ return !!SLATE[team]; }
  function tn(team, name){
    if (!SLATE[team]) return '';
    if (name && OUTN[nkey(name)]) return '<span class="tn out">Out tonight</span>';
    return '<span class="tn">Tonight</span>';
  }
  function keep(team){ return !TONLY || !!SLATE[team]; }
  function tbtn(){ return '<button class="tonly' + (TONLY ? ' on' : '') + '" type="button" aria-pressed="' + (TONLY ? 'true' : 'false') + '">Tonight only</button>'; }
  function syncToggles(){
    var b = document.querySelectorAll('.tonly-slot');
    for (var i = 0; i < b.length; i++) b[i].innerHTML = Object.keys(SLATE).length ? tbtn() : '';
  }
  function renderAll(){
    if (!db) return;
    syncToggles(); quick(); teams(); players(); injuries(); moves(); research();
  }
  document.addEventListener('click', function(e){
    var t = e.target.closest ? e.target.closest('.tonly') : null;
    if (!t) return;
    TONLY = !TONLY; renderAll();
  });
  function badgesOf(name){ var p = BMAP[nkey(name)]; return p ? p.badges : {}; }
  // Stat badges are shown only on the Rankings tab.
  function bdg(name){
    var p = BMAP[nkey(name)], icons = db.badge_icons || {};
    if (!p) return '';
    var out = BADGES.map(function(b){
      var tier = p.badges[b[0]];
      if (!tier) return '';
      var rk = p.ranks && p.ranks[b[0]] ? ' (No. ' + p.ranks[b[0]] + ')' : '';
      var tip = (tier === 'gold' ? 'Gold ' : 'Silver ') + b[1] + rk;
      return '<span class="bdg ' + tier + '" title="' + esc(tip) + '"><img alt="' + esc(tip) + '" src="' + (icons[b[0]] || '') + '"/></span>';
    }).join('');
    return out ? '<span class="bdgs">' + out + '</span>' : '';
  }

  function teamOptions(sel){
    var codes = {};
    db.teams.forEach(function(t){ if (t.team) codes[t.team] = 1; });
    db.players.forEach(function(p){ if (p.team) codes[p.team] = 1; });
    Object.keys(codes).sort().forEach(function(c){
      var o = document.createElement('option'); o.value = c; o.textContent = c + ' \u2013 ' + (NAMES[c] || c); sel.appendChild(o);
    });
  }

  // Tonight's slate first: teams by lock time, then the higher game total; players by projected DK points.
  function slateRank(team){
    if (!SLATE[team] || !PJ) return 'z';
    var g = (PJ.games || []).filter(function(x){ return x.away === team || x.home === team; })[0];
    return g ? 'a' + (g.time || '') + String(1000 - (g.ou || 0)) : 'z';
  }
  function projDK(p){
    if (!SLATE[p.team] || !PJ) return 0;
    var k = nkey(p.player), r = (PJ.players || []).filter(function(x){ return nkey(x.player) === k; })[0];
    return r && r.dk ? r.dk : 0.001;
  }
  // Lineups tab: each team's depth chart, laid out like ESPN's (a row per position, starters
  // first), built from real games by scripts/depth.py. Numbers are average minutes.
  var DROWS = ['PG', 'SG', 'SF', 'PF', 'C'], DCOLS = ['Starter', '2nd', '3rd', '4th', '5th'];
  function depthGrid(x){
    var g = x.depth;
    if (!g) return '<span class="lbl">Projected starters</span><div class="row">' + esc(x.starters) + '</div>' + (x.bench ? '<span class="lbl">Bench order</span><div class="row">' + esc(x.bench) + '</div>' : '');
    var cols = 1;
    DROWS.forEach(function(r){ cols = Math.max(cols, (g[r] || []).length); });
    cols = Math.min(cols, DCOLS.length);
    return '<div class="dc"><table><thead><tr><th></th>' + DCOLS.slice(0, cols).map(function(c){ return '<th>' + c + '</th>'; }).join('') + '</tr></thead><tbody>' +
      DROWS.map(function(r){
        var row = g[r] || [], cells = '';
        for (var i = 0; i < cols; i++){
          var p = row[i];
          cells += '<td' + (p && p.start ? ' class="st"' : '') + '>' + (p ? esc(p.player) + ' <span class="dm">(' + p.min + ')</span>' : '\u2013') + '</td>';
        }
        return '<tr><th>' + r + '</th>' + cells + '</tr>';
      }).join('') + '</tbody></table></div>';
  }
  function teams(){
    var t = $('r4p-team').value;
    var list = db.teams.slice().sort(function(a,b){ var ra = slateRank(a.team), rb = slateRank(b.team); if (ra !== rb) return ra < rb ? -1 : 1; return a.team < b.team ? -1 : 1; }).filter(function(x){ return (!t || x.team === t) && keep(x.team); });
    $('r4p-teamcards').innerHTML = list.map(function(x){
      return '<div class="card dcard"><h3>' + esc(NAMES[x.team] || x.team) + b2bTag(x.team) + tm(x.team) + tn(x.team) + '</h3>' +
        depthGrid(x) +
        (x.out ? '<span class="lbl">Out</span><div class="row">' + esc(x.out) + '</div>' : '') +
        (x.depth_through ? '<div class="row sub">From games through ' + esc(new Date(x.depth_through + 'T12:00:00').toLocaleDateString('en-US', {month:'short', day:'numeric'})) + ', tonight\u2019s outs removed. ( ) = avg min this season.</div>' : '') +
        (x.coach ? '<span class="lbl">Coach</span><div class="row">' + esc(x.coach) + '</div>' : '') +
        '</div>';  // 12/25: preseason notes removed (stale: wrong teams, "team is unconfirmed")
    }).join('') || '<p class="sub">No team preview has been processed for this team yet.</p>';
  }

  function playerCard(p){
    var pills = '';
    if (/starter/i.test(p.role)) pills += '<span class="pill start">' + esc(p.role) + '</span>';
    else if (p.role) pills += '<span class="pill">' + esc(p.role) + '</span>';
    if (p.status && !/^healthy$|not on today/i.test(p.status)) pills += '<span class="pill hurt">Injury report</span>';  // 12/25: no "Health note" pill on healthy players
    return '<div class="card"><h3>' + esc(p.player) + b2bN(p.player, p.team) + ' ' + tm(p.team) + tn(p.team, p.player) + '</h3>' + pills +
      (p.minutes ? '<span class="lbl">Minutes</span><div class="row">' + esc(p.minutes) + '</div>' : '') +
      (p.usage ? '<span class="lbl">Usage</span><div class="row">' + esc(p.usage) + '</div>' : '') +
      (p.status ? '<span class="lbl">Health</span><div class="row">' + esc(p.status) + '</div>' : '') +
      logRows(p.player, 3) +
      (p.note && !logFor(p.player).some(function(e){ return samey(e.t, p.note) || samey(p.note, e.t); }) ? '<span class="lbl">Note</span><div class="row">' + esc(p.note) + '</div>' : '') + srcLink(p.source) + updLine(p) + '</div>';  // 12/25: no note that repeats the news above
  }
  function updDate(p){ var s = srcById[p.source], d = (s && s.date) || '', L = logFor(p.player); return L.length && L[0].d > d ? L[0].d : d; }
  function updLine(p){
    var d = updDate(p); if (!d) return '';
    var dd = new Date(d + 'T12:00:00');
    return isNaN(dd) ? '' : '<div class="upd">Updated ' + dd.toLocaleDateString('en-US', {month:'short', day:'numeric'}) + '</div>';
  }

  function players(){
    var q = $('r4p-q').value.trim().toLowerCase(), t = $('r4p-pteam').value;
    var list = db.players.filter(function(p){
      if (t && p.team !== t) return false;
      if (!keep(p.team)) return false;
      if (!q) return true;
      return (p.player + ' ' + p.team + ' ' + (NAMES[p.team] || '') + ' ' + p.role + ' ' + p.minutes + ' ' + p.usage + ' ' + p.status + ' ' + p.note).toLowerCase().indexOf(q) > -1;
    }).sort(function(a,b){
      var pa = projDK(a), pb = projDK(b);
      if ((pa > 0) !== (pb > 0)) return pa > 0 ? -1 : 1;
      if (pa > 0 && pb > 0 && pa !== pb) return pb - pa;
      var da = updDate(a), dbb = updDate(b);
      if (da !== dbb) return da > dbb ? -1 : 1;
      return (a.team + a.player) < (b.team + b.player) ? -1 : 1;
    });
    $('r4p-count').textContent = list.length + ' of ' + db.players.length + ' players';
    $('r4p-playercards').innerHTML = list.map(playerCard).join('');
  }

  // Who benefits: real games without him first (DK gained, minutes then), else our projection.
  function benTxt(b, them){
    if (b.why) return (b.salary ? money(b.salary) + ': ' : '') + esc(b.why) + ' \u00b7 <b>' + esc(b.much) + '</b>';
    return benCore(b, them) + (b.newstart ? ' \u00b7 starting tonight' : '') + (b.note ? '<br><span class="bn-note">' + esc(b.note) + '</span>' : '');
  }
  function benCore(b, them){
    if (b.gdk == null && b.subs == null && b.pdk == null && b.note) return n1(b.dk) + ' DK tonight';
    if (b.gdk != null) return '+' + n1(b.gdk) + ' DK, ' + n1(b.wmin) + ' min (' + b.n + (b.n === 1 ? ' game' : ' games') + ' without ' + (them ? 'them' : 'him') + ')';
    if (b.subs != null) return 'subbed in for him ' + b.subs + ' of ' + b.of + ' times this season \u00b7 ' + n1(b.dk) + ' DK tonight';
    return b.recent != null ? n1(b.min) + ' min, up from ' + n1(b.recent) : '+' + n1(b.plus) + ' min';
  }
  // Game tiles in lock-time order, heat-mapped by game total (site orange = highest, site blue = lowest).
  // extra(c) adds a line to a tile; pick marks the tile whose key matches (injury page filter).
  function gameTiles(cards, extra, pick){
    var cardsL = (cards || []).slice();
    var ous = cardsL.map(function(c){ return c.ou || 0; }), omax = Math.max.apply(null, ous), omin = Math.min.apply(null, ous);
    function heat(ou){
      // Above the middle of the slate fades to orange, below it fades to blue (no muddy mix).
      var t = omax > omin ? (ou - omin) / (omax - omin) : 1, hot = t >= 0.5, k = Math.abs(t - 0.5) * 2;
      var c = hot ? '228,87,46' : '29,53,87';
      return {edge: 'rgba(' + c + ',' + (0.25 + 0.75 * k).toFixed(2) + ')', bg: 'rgba(' + c + ',' + (0.03 + 0.11 * k).toFixed(3) + ')'};
    }
    var ncol = cardsL.length ? Math.ceil(cardsL.length / Math.ceil(cardsL.length / 5)) : 1;  // up to 5 across, rows as even as possible
    return '<div class="bg-grid" style="--cols:' + ncol + '">' + cardsL.map(function(c){
      var fav = c.fav ? c.fav + ' \u2212' + c.line : 'Pick\u2019em', h = heat(c.ou || 0), key = c.away + '@' + c.home;
      var blow = (c.line || 0) >= 9 ? '<span class="bg-blow">Blowout risk</span>' : '';
      var tag = extra ? 'button type="button" data-game="' + esc(key) + '"' : 'div';
      return '<' + tag + ' class="bg-card' + (extra ? ' bg-pick' : '') + (pick === key ? ' on' : '') + '" style="border-left:6px solid ' + h.edge + ';background:' + h.bg + '"><div class="bg-head"><span class="bg-match">' + esc(c.away) + b2bTag(c.away) + ' at ' + esc(c.home) + b2bTag(c.home) + '</span><span class="bg-time">' + esc(gameTime(c.time)) + (c.slate === 'late' ? ' \u00b7 late' : '') + '</span></div>' +
        '<div class="bg-nums">Total <b>' + n1(c.ou) + '</b> \u00b7 ' + esc(fav) + blow + '</div>' + (extra ? extra(c) : '') + '</' + (extra ? 'button' : 'div') + '>';
    }).join('') + '</div>';
  }

  var INJ_GAME = '', INJ_COL = null;
  function injuries(){
    var B = db.brief || {}, IJ = B.injuries || {}, el = $('r4p-injcards');
    var live = B.date && PJ && B.date === PJ.date && Object.keys(SLATE).length > 0 && IJ.rows;
    if (!live){
      el.className = 'cards';
      var tb0 = el.parentNode.querySelector('.toolbar'); if (tb0) tb0.style.display = '';
      el.innerHTML = db.injuries.slice().filter(function(p){ return keep(p.team); }).sort(function(a,b){ return a.team < b.team ? -1 : 1; }).map(function(p){
        return '<div class="card"><h3>' + esc(p.player) + b2bN(p.player, p.team) + ' ' + tm(p.team) + tn(p.team, p.player) + '</h3><div class="row">' + esc(p.status) + '</div>' + (p.note ? '<div class="row">' + esc(p.note) + '</div>' : '') + logRows(p.player, 2) + srcLink(p.source) + '</div>';
      }).join('') || '<p class="sub">No injury notes for tonight\u2019s teams.</p>';
      return;
    }
    el.className = 'inj-wrap';
    var tb = el.parentNode.querySelector('.toolbar'); if (tb) tb.style.display = 'none';
    function cls(st){ return /Out/.test(st) ? 'out' : /Doubtful/.test(st) ? 'dbt' : /Questionable/.test(st) ? 'q' : 'ok'; }
    var head = '<div class="panel inj-head"><h2>Injury Report</h2><p class="hint">Official NBA report' + (IJ.report ? ' from ' + esc(IJ.report.replace(/^0/, '')) + ' ET' : '') + ' for tonight\u2019s games.' + (injSort() === 'team' ? ' Grouped by team.' : injSort() === 'min' ? ' Biggest minutes impact first: players who are out or doubtful, then questionable, each sorted by the minutes a game they play.' : ' Newest changes are listed first.') + ' Click a column to sort.' +
      ((IJ.pending || []).length ? ' Not filed yet: ' + IJ.pending.map(function(t){ return tm(t) + b2bTag(t); }).join(' ') + '.' : ' Every team on the slate has filed.') +
      ' <a href="https://official.nba.com/nba-injury-report-2026-27-season/" target="_blank" rel="noopener">Open the NBA\u2019s injury report page</a>.</p></div>';
    var byTeam = injSort() === 'team', byMin = injSort() === 'min', ORD = {out:0, dbt:1, q:2, ok:3}, last = '';
    var all = (IJ.rows || []).slice();
    var gkey = function(t){ var c = (B.cards || []).filter(function(c){ return c.away === t || c.home === t; })[0]; return c ? c.away + '@' + c.home : ''; };
    if (INJ_GAME && !(B.cards || []).some(function(c){ return c.away + '@' + c.home === INJ_GAME; })) INJ_GAME = '';
    var list = INJ_GAME ? all.filter(function(r){ return gkey(r.team) === INJ_GAME; }) : all;
    // Each tile lists the key new statuses for its two teams: biggest minutes first, up to three.
    var SH = {Out:'out', Doubtful:'doubtful', Questionable:'questionable', Probable:'probable', Available:'available'};
    var tiles = gameTiles(B.cards || [], function(c){
      var nw = all.filter(function(r){ return r.new && (r.team === c.away || r.team === c.home) && (r.min || 0) >= 10 && /Out|Doubtful|Questionable/.test(r.status); })
        .sort(function(a,b){ return (b.min || 0) - (a.min || 0); }).slice(0, 3);
      return nw.length ? '<div class="bg-inj"><b>New:</b> ' + nw.map(function(r){ return esc(r.player.replace(/^(\S)\S*\s+/, '$1. ')) + ' ' + esc(SH[r.status] || r.status.toLowerCase()); }).join(', ') + '</div>' : '';
    }, INJ_GAME);
    var gnote = '<p class="hint inj-gnote">' + (INJ_GAME ? 'Showing ' + esc(INJ_GAME.replace('@', ' at ')) + ' only. <button type="button" class="linkbtn" data-game="">Show all games</button>' : 'Click a game to see only its injuries.') + '</p>';
    // Biggest minutes impact: out and doubtful first, then questionable, then everyone expected to play; most minutes first in each.
    var TIER = {out:0, dbt:0, q:1, ok:2};
    // When the status last changed, in minutes after midnight ("3:46 PM" -> 946); new rows from the first report have no time.
    function tmin(r){ var m = /(\d+):(\d+)\s*([AP]M)/i.exec(r.changed_at || ''); if (!m) return -1; return (+m[1] % 12 + (/p/i.test(m[3]) ? 12 : 0)) * 60 + +m[2]; }
    function newRank(r){ return r.new ? (tmin(r) >= 0 ? 2000 + tmin(r) : 1000) : (r.known ? 0 : 500); }
    function gain(r){ return Math.max.apply(null, [0].concat((r.benefits || []).map(function(b){ var m = /\+(\d+(\.\d+)?)/.exec(b.much || ''); return m ? +m[1] : 0; }))); }
    if (!byTeam && !byMin) list.sort(function(a,b){ return newRank(b) - newRank(a) || ((b.min || 0) - (a.min || 0)); });
    if (byMin) list.sort(function(a,b){ return (TIER[cls(a.status)] - TIER[cls(b.status)]) || ((b.min || 0) - (a.min || 0)); });
    if (byTeam) list.sort(function(a,b){
      var ta = NAMES[a.team] || a.team, tb2 = NAMES[b.team] || b.team;
      return ta < tb2 ? -1 : ta > tb2 ? 1 : (ORD[cls(a.status)] - ORD[cls(b.status)]) || ((b.min || 0) - (a.min || 0));
    });
    // Clickable column headers; clicking the same one again flips the order.
    var COLS = {player: function(a,b){ return a.player < b.player ? -1 : a.player > b.player ? 1 : 0; },
      status: function(a,b){ return (ORD[cls(a.status)] - ORD[cls(b.status)]) || ((b.min || 0) - (a.min || 0)); },
      new: function(a,b){ return newRank(b) - newRank(a) || ((b.min || 0) - (a.min || 0)); },
      ben: function(a,b){ return gain(b) - gain(a) || ((b.min || 0) - (a.min || 0)); }};
    if (INJ_COL && COLS[INJ_COL.k]){ list.sort(COLS[INJ_COL.k]); if (INJ_COL.rev) list.reverse(); byTeam = false; }
    function th(k, label){ var on = INJ_COL && INJ_COL.k === k; return '<th><button type="button" class="th-sort' + (on ? ' on' : '') + '" data-col="' + k + '">' + label + (on ? (INJ_COL.rev ? ' \u25b2' : ' \u25bc') : '') + '</button></th>'; }
    var colOn = !!INJ_COL;
    var bar = '<div class="inj-sort"><span class="bs-n">Sort:</span> <button type="button" class="btn' + (byTeam || byMin || colOn ? '' : ' solid') + '" data-isort="new">New first</button> <button type="button" class="btn' + (byTeam && !colOn ? ' solid' : '') + '" data-isort="team">By team</button> <button type="button" class="btn' + (byMin && !colOn ? ' solid' : '') + '" data-isort="min">Biggest minutes impact</button></div>';
    var rows = list.map(function(r){
      var grp = '';
      if (byTeam && r.team !== last){ last = r.team; grp = '<tr class="inj-grp"><td colspan="8">' + tm(r.team, true) + ' ' + esc(NAMES[r.team] || r.team) + b2bTag(r.team) + '</td></tr>'; }
      var ben = (r.benefits || []).map(function(b){
        var mm = b.why ? /^(about )?([+-]?[\d.]+ DK)\s*(.*)$/.exec(b.much || '') : null;
        // 12/25: the whole "how much" stays together on the top line ("+16.0 DK without him (5 games)"),
        // and the reason is one plain sentence underneath. Splitting it left "vs. his last 3 games"
        // stranded next to the minutes, where it meant nothing.
        var big = b.why ? esc(b.much) : (b.gdk != null ? '+' + n1(b.gdk) + ' DK' : n1(b.dk) + ' DK');
        var wy = b.why ? String(b.why) : '';
        if (wy) { wy = wy.charAt(0).toUpperCase() + wy.slice(1); if (!/[.!?]$/.test(wy)) wy += '.'; }
        var sub = b.why ? esc(wy) : benCore(b);
        return '<div class="ben-it"><div class="ben-top"><span class="who">' + esc(b.player) + b2bN(b.player, b.team) + '</span><span class="nowrap"><b>' + big + '</b></span></div><div class="ben-sub">' + (b.salary ? money(b.salary) + ' \u00b7 ' : '') + sub + '</div></div>';
      }).join('');
      if (ben && r.estimate) ben = '<div class="bs-n">If he sits:</div>' + ben;
      var nw = r.new ? '<span class="nowrap"><span class="bc-new">New</span>' + (r.changed_at ? ' <span class="bs-n">' + esc(r.changed_at) + '</span>' : '') + '</span>' + (r.was ? '<div class="ben-sub">was ' + esc(r.was.toLowerCase()) + '</div>' : '') : (r.known ? '<span class="bs-n">Same as last report</span>' : '<span class="bs-n">\u2013</span>');
      var gm = (r.game || '').split(' at '), opp = gm.length === 2 ? (gm[1] === r.team ? 'vs ' + tm(gm[0]) + b2bTag(gm[0]) : '@ ' + tm(gm[1]) + b2bTag(gm[1])) : '';
      var L = r.last, lg = L ? '<div class="nowrap">' + esc(L.date.slice(5).replace('-', '/').replace(/^0/, '')) + (L.opp ? ' ' + esc(L.ha) + ' ' + esc(L.opp) + ' (' + esc(L.res) + ' ' + esc(L.score) + ')' : '') + '</div><div class="nowrap"><b>' + n1(L.dk) + ' DK</b> in ' + L.min + ' min</div>' : '<span class="bs-n">\u2013</span>';
      return grp + '<tr' + (r.new ? ' class="is-new"' : '') + '><td class="nowrap"><span class="who">' + esc(r.player) + b2bN(r.player, r.team) + '</span>' + (r.salary ? ' <span class="bs-n">' + money(r.salary) + '</span>' : '') + '</td>' +
        '<td data-l="Team">' + tm(r.team) + '</td><td data-l="Opp" class="nowrap">' + opp + '</td><td data-l="Game time" class="nowrap">' + esc(gameTime(r.time)) + '</td>' +
        '<td data-l="Status"><span class="bc-st ' + cls(r.status) + '">' + esc(r.status) + '</span>' + (r.reason ? '<div class="bs-n">' + esc(r.reason) + '</div>' : '') + '</td>' +
        '<td data-l="New?">' + nw + '</td><td data-l="Last game">' + lg + '</td><td data-l="Who benefits">' + (ben || '<span class="bs-n">' + (r.none && !/Probable|Available/.test(r.status) ? esc(r.none) : r.streak >= 3 && !/Probable|Available/.test(r.status) ? 'Out his last ' + r.streak + ' games, so his teammates\' recent numbers already include it' : /Probable|Available/.test(r.status) ? 'Expected to play' : /Questionable/.test(r.status) ? (r.missed >= 3 ? 'No teammate gained 3+ DK in the ' + r.missed + ' games he missed' : r.missed ? 'Missed only ' + r.missed + ' game' + (r.missed > 1 ? 's' : '') + ', too few to measure' : 'Has not missed a game yet') : 'No teammate is projected to gain much') + '</span>') + '</td></tr>';
    }).join('');
    var tbl = '<div class="tbl-wrap"><table class="inj-tbl"><thead><tr>' + th('player', 'Player') + '<th>Team</th><th>Opp</th><th>Game time</th>' + th('status', 'Status') + th('new', 'New?') + '<th>Last game</th>' + th('ben', 'Who benefits') + '</tr></thead><tbody>' +
      (rows || '<tr><td colspan="8" class="sub">No rotation players on tonight\u2019s report.</td></tr>') + '</tbody></table></div>';
    var minor = (IJ.minor || []).length ? '<details class="inj-minor"><summary>Also on the report (' + IJ.minor.length + ' players under 10 minutes a game)</summary><p>' +
      IJ.minor.map(function(m){ return esc(m.player) + b2bN(m.player, m.team) + ' ' + tm(m.team) + ' ' + esc(m.status); }).join(' \u00b7 ') + '</p></details>' : '';
    el.innerHTML = head + tiles + gnote + bar + tbl + (INJ_GAME ? '' : minor);
    Array.prototype.forEach.call(el.querySelectorAll('[data-isort]'), function(b){
      b.addEventListener('click', function(){ INJ_COL = null; injSort(b.getAttribute('data-isort')); injuries(); });
    });
    Array.prototype.forEach.call(el.querySelectorAll('[data-col]'), function(b){
      b.addEventListener('click', function(){ var k = b.getAttribute('data-col'); INJ_COL = INJ_COL && INJ_COL.k === k ? {k: k, rev: !INJ_COL.rev} : {k: k, rev: false}; injuries(); });
    });
    Array.prototype.forEach.call(el.querySelectorAll('[data-game]'), function(b){
      b.addEventListener('click', function(){ var g = b.getAttribute('data-game'); INJ_GAME = (g && g !== INJ_GAME) ? g : ''; injuries(); });
    });
  }

  var INJ_SORT = null;
  function injSort(v){
    if (v){ INJ_SORT = v; try { localStorage.setItem('r4p-injsort', v); } catch(e){} return v; }
    if (INJ_SORT == null){ try { INJ_SORT = localStorage.getItem('r4p-injsort') || 'new'; } catch(e){ INJ_SORT = 'new'; } }
    return INJ_SORT;
  }

  function moves(){
    var q = $('r4p-mq').value.trim().toLowerCase();
    var seenMv = {};
    $('r4p-movecards').innerHTML = db.moves.filter(function(m){
      if (!keep(m.to)) return false;
      var mk = m.player + '|' + m.to + '|' + (m.type || '');  // 12/25: same signing listed twice (Johni Broome)
      if (seenMv[mk]) return false; seenMv[mk] = 1;
      return !q || (m.player + ' ' + m.from + ' ' + m.to + ' ' + (NAMES[m.from]||'') + ' ' + (NAMES[m.to]||'')).toLowerCase().indexOf(q) > -1;
    }).map(function(m){
      return '<div class="card"><h3>' + esc(m.player) + b2bN(m.player, m.to) + tn(m.to, m.player) + '</h3><div class="row">' + (m.from ? tm(m.from, true) : 'Free agent') + ' <span class="arrow">\u2192</span> ' + tm(m.to, true) + (m.type ? ' \u00b7 ' + esc(m.type) : '') + '</div>' + (m.note ? '<div class="row">' + esc(m.note) + '</div>' : '') + srcLink(m.source) + '</div>';
    }).join('');
  }


  var PJ = null;
  function n1(v){ return (v == null || isNaN(v)) ? '\u2013' : (Math.round(v * 10) / 10).toFixed(1); }
  function money(v){ return v ? '$' + (v / 1000).toFixed(1) + 'K' : '\u2013'; }
  function gameTime(t){
    if (!t) return '';
    var d = new Date(t);
    return isNaN(d) ? '' : d.toLocaleTimeString('en-US', {hour:'numeric', minute:'2-digit', timeZone:'America/New_York'}) + ' ET';
  }
  function setSub(){
    if (!db) return;
    var up = db.updated;
    if (PJ && PJ.date && PJ.date > up) up = PJ.date;
    var cn = db.counts || {players:db.players.length, teams:db.teams.length};
    $('r4p-sub').textContent = 'Updated ' + up + ' \u00b7 ' + cn.players + ' players \u00b7 ' + cn.teams + ' teams';
  }
  // Tonight's slate in the header: game count, main-slate lock and late games.
  // The latest slate file stays up (for up to a week) until the next day's projections post, so the pages
  // never fall back to an empty state after midnight or on days with no games.
  function etNow(){ var d = new Date(); return {day: d.toLocaleDateString('en-CA', {timeZone:'America/New_York'}), hour: +d.toLocaleString('en-US', {timeZone:'America/New_York', hour:'numeric', hour12:false}) % 24}; }
  function isCur(date){
    var n = etNow(); if (date === n.day) return true;
    var y = new Date(n.day + 'T12:00:00'); y.setDate(y.getDate() - 1);
    y.setDate(y.getDate() - 6);
    return !!date && date < n.day && date >= y.toISOString().slice(0, 10);
  }
  function isStale(){ return !!(PJ && PJ.date !== etNow().day); }
  function hdSlate(){
    var el = $('r4p-hslate');
    if (!el || !PJ) return;
    var gs = isCur(PJ.date) ? (PJ.games || []) : [];
    if (!gs.length){ el.hidden = true; return; }
    var main = gs.filter(function(g){ return g.slate === 'main'; });
    var late = gs.filter(function(g){ return g.slate === 'late'; });
    var lock = main.map(function(g){ return g.time; }).filter(Boolean).sort()[0];
    var dd = new Date(PJ.date + 'T12:00:00');
    var bits = [(isStale() ? '<b>Last slate (' + esc(dd.toLocaleDateString('en-US', {weekday:'short', month:'short', day:'numeric'})) + '):</b> ' : '<b>Tonight:</b> ') + gs.length + (gs.length === 1 ? ' game' : ' games')];
    if (main.length) bits.push('Main slate (' + main.length + ') locks <b>' + esc(gameTime(lock)) + '</b>');
    var llock = late.map(function(g){ return g.time; }).filter(Boolean).sort()[0];
    if (late.length) bits.push((lock && llock && llock < lock ? 'Early' : 'Late') + ' slate (' + late.length + ') locks <b>' + esc(gameTime(llock)) + '</b>');
    if (isStale()) bits = [bits[0], 'Next slate posts soon'];
    el.innerHTML = bits.join(' \u00b7 ');
    el.hidden = false;
  }
  var PLATE = false, PGSEL = {};
  function pSplit(){ return !!(PJ && PJ.players.some(function(p){ return p.slate && p.slate !== 'main'; })); }
  // Games on no DraftKings classic slate (an afternoon game, say) have no prices, so they stay hidden.
  function pShow(slate){ return !pSplit() || !slate || slate === 'main' || (PLATE && slate === 'late'); }
  // The second DraftKings slate is "early" when it locks before the main slate (an afternoon game
  // on a Sunday) and "late" when it locks after. Data calls it 'late' either way.
  function otherSlate(){
    var gs = (PJ && PJ.games) || [];
    var t = function(sl){ return gs.filter(function(g){ return g.slate === sl; }).map(function(g){ return g.time; }).filter(Boolean).sort()[0]; };
    var m = t('main'), o = t('late');
    return m && o && o < m ? 'Early' : 'Late';
  }
  // Back-to-back icon: purple 1 = first night (plays again tomorrow), navy 2 = second night (played yesterday).
  // Works for tonight (PJ.b2b) and any past night (from the season game index).
  // Position filter: G matches PG or SG, F matches SF or PF (12/7)
  function posHas(ps, want) {
    var a = String(ps || '').replace(/\s/g,'').split(/[\/,]/);
    var ok = want === 'G' ? ['PG','SG','G'] : want === 'F' ? ['SF','PF','F'] : [want];
    return a.some(function(x){ return ok.indexOf(x) >= 0; });
  }
  var B2BD = null;
  function dAdd(d, k){ var t = new Date(d + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + k); return t.toISOString().slice(0, 10); }
  function b2bDays(){
    var n = (GIDX || []).length;
    if (B2BD && B2BD.n === n && B2BD.pj === (PJ && PJ.date)) return B2BD.m;
    var m = {};
    (GIDX || []).forEach(function(x){ var o = {}; x.games.forEach(function(g){ o[g.away] = 1; o[g.home] = 1; }); m[x.date] = o; });
    if (PJ && PJ.date && PJ.games){ var o = {}; PJ.games.forEach(function(g){ o[g.away] = 1; o[g.home] = 1; }); m[PJ.date] = o; }
    B2BD = {n: n, pj: PJ && PJ.date, m: m};
    return m;
  }
  function b2bAt(team, date){
    if (!team) return 0;
    if (!date || (PJ && date === PJ.date)) return PJ && isCur(PJ.date) && PJ.b2b ? (PJ.b2b[team] || 0) : 0;
    var m = b2bDays(), y = m[dAdd(date, -1)], t = m[dAdd(date, 1)];
    if (y && y[team]) return 2;
    if (t && t[team]) return 1;
    return 0;
  }
  function b2bTag(team, date){
    var n = b2bAt(team, date);
    if (!n) return '';
    var now = !date || (PJ && date === PJ.date);
    var t = n === 2 ? (now ? 'Back-to-back, second night: played yesterday' : 'Back-to-back, second night: played the day before') : (now ? 'Back-to-back, first night: plays again tomorrow' : 'Back-to-back, first night: played again the next day');
    return '<img class="b2b" src="https://nascardataguy2.github.io/nba-2026-27/site/b2b' + n + '.png" alt="B2B ' + n + '" title="' + t + '" width="45" height="16">';
  }
  // B2B icon by player name (looks up tonight's team when the row has none).
  var B2BT = null;
  function b2bN(name, team){
    if (!PJ || !PJ.b2b) return '';
    if (!team){
      if (!B2BT || B2BT.d !== PJ.date){ B2BT = {d: PJ.date, m: {}}; (PJ.players || []).forEach(function(q){ B2BT.m[nkey(q.player)] = q.team; }); }
      team = B2BT.m[nkey(name)];
    }
    return team ? b2bTag(team) : '';
  }
  function slateTag(p){ return p.slate === 'late' ? '<span class="role ' + otherSlate().toLowerCase() + '">' + otherSlate() + '</span>' : (p.slate === 'off' ? '<span class="role late">No DK slate</span>' : ''); }
  function projGames(){
    var d = PJ;
    $('r4p-games').innerHTML = (d.games || []).filter(function(g){ return pShow(g.slate); }).map(function(g){
      var fav = g.fav ? esc(g.fav) + ' \u2212' + n1(g.line) : 'Even';
      var os = otherSlate(), key = g.away + '|' + g.home;
      var lbl = pSplit() && g.slate !== 'main' ? '<span class="gm-sl ' + (g.slate === 'late' ? os.toLowerCase() : '') + '">' + (g.slate === 'late' ? os + ' slate' : 'No DK slate') + '</span>' : '';
      return '<div class="gm gm-pick' + (lbl ? ' gm-late' : '') + (PGSEL[key] ? ' on' : '') + '" data-pg="' + key + '" role="button" tabindex="0" title="Show only this game (click more to add games)"><div class="gm-t">' + tm(g.away, true) + b2bTag(g.away) + ' <span class="gm-at">at</span> ' + tm(g.home, true) + b2bTag(g.home) + '<span class="gm-time">' + esc(gameTime(g.time)) + '</span></div>' + lbl +
        '<div class="gm-l">Total ' + n1(g.ou) + ' \u00b7 ' + fav + '</div>' +
        '<div class="gm-l">' + esc(g.away) + ' ' + n1(g.away_pts) + ' \u00b7 ' + esc(g.home) + ' ' + n1(g.home_pts) + '</div></div>';
    }).join('');
    var ng = Object.keys(PGSEL).length;
    $('r4p-pgclr').innerHTML = ng ? 'Showing ' + ng + (ng === 1 ? ' game' : ' games') + ' \u00b7 <a href="#" data-pgclr="1">Show all games</a>' : 'Click a game to show only its players. Click more games to add them.';
    var sel = $('r4p-pgame'), cur = sel.value;
    sel.innerHTML = '<option value="">All games</option>' + (d.games || []).filter(function(g){ return pShow(g.slate); }).map(function(g){
      return '<option value="' + g.away + '|' + g.home + '">' + g.away + ' at ' + g.home + (pSplit() && g.slate !== 'main' ? ' (' + (g.slate === 'late' ? otherSlate().toLowerCase() : 'no DK slate') + ')' : '') + '</option>';
    }).join('');
    if (cur && [].some.call(sel.options, function(o){ return o.value === cur; })) sel.value = cur;
    var b = $('r4p-plate');
    if (b){
      var nl = (d.games || []).filter(function(g){ return g.slate === 'late'; }).length;
      b.hidden = !nl;
      b.textContent = PLATE ? 'Hide ' + otherSlate().toLowerCase() + ' games' : 'Show ' + otherSlate().toLowerCase() + ' games (' + nl + ')';
      b.classList.toggle('on', PLATE);
    }
  }
  function projInit(d){
    PJ = d;
    setSub();
    hdSlate();
    SLATE = {}; OUTN = {};
    if (isCur(d.date)){
      (d.games || []).forEach(function(g){ SLATE[g.away] = 1; SLATE[g.home] = 1; });
      (d.out || []).forEach(function(o){ OUTN[nkey(o.player)] = 1; });
    }
    renderAll();
    var dd = new Date(d.date + 'T12:00:00');
    var day = isNaN(dd) ? d.date : dd.toLocaleDateString('en-US', {weekday:'long', month:'short', day:'numeric'});
    var acc = d.accuracy ? ' Our minutes have missed by ' + n1(d.accuracy.our_min_miss) + ' a player on average over ' + d.accuracy.days + (d.accuracy.days === 1 ? ' night' : ' nights') + '.' : '';
    var nMain = d.players.filter(function(p){ return !p.slate || p.slate === 'main'; }).length;
    $('r4p-psub').textContent = day + ' \u00b7 ' + (pSplit() ? nMain + ' players on the DraftKings main slate' : d.players.length + ' players') + ' \u00b7 updated ' + d.updated + '.' + acc;
    projGames();
    var outs = d.out || [];
    $('r4p-pout').innerHTML = outs.length ? '<div class="panel out-list"><h2>Ruled Out Tonight</h2>' + outs.map(function(o){
      return '<div class="hit"><span class="who">' + esc(o.player) + b2bN(o.player, o.team) + '</span>' + tm(o.team) + '<p>' + esc(o.note) + '</p></div>';
    }).join('') + '</div>' : '';
    proj();
  }
  // Player notes: everything we know about a player, opened by the notes icon.
  var CTX = {}, NOPEN = {};
  var NICON = '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" d="M3.5 1.8h6.2l2.8 2.8v9.6h-9zM5.6 7h4.8M5.6 9.6h4.8M5.6 12.2h3"/></svg>';
  var LOG = {};
  function logInit(){
    LOG = {};
    (db.log || []).forEach(function(e){ var k = nkey(e[0]); (LOG[k] = LOG[k] || []).push({d: e[1], k: e[2], t: e[3]}); });
    Object.keys(LOG).forEach(function(k){ LOG[k].sort(function(a, b){ return a.d < b.d ? 1 : a.d > b.d ? -1 : 0; }); });
  }
  // 12/7: a one-line injury-report storyline gives way to the player's written Why when there is one.
  function stText(it){
    var hw = null;
    if (PJ) PJ.players.forEach(function(p){ if (!hw && p.why && nkey(p.player) === nkey(it.player)) hw = p.why; });
    return (hw && String(it.text || '').length < 100) ? hw : it.text;
  }
  function samey(a, b){
    var w = function(x){ return String(x).toLowerCase().match(/[a-z0-9]+/g) || []; }, A = w(a), B = w(b), set = {}, hit = 0;
    A.forEach(function(x){ set[x] = 1; }); B.forEach(function(x){ if (set[x]) hit++; });
    return B.length && hit / B.length > 0.55;
  }
  function logFor(name){ return LOG[nkey(name)] || []; }
  function logDay(d){ var dd = new Date(d + 'T12:00:00'); return isNaN(dd) ? d : dd.toLocaleDateString('en-US', {month:'short', day:'numeric'}); }
  function logRows(name, n){
    var L = logFor(name); if (!L.length) return '';
    var row = function(e){ return '<div class="row lg"><b>' + esc(logDay(e.d)) + ':</b> ' + esc(e.t) + '</div>'; };
    return '<span class="lbl">Latest news</span>' + L.slice(0, n).map(row).join('') +
      (L.length > n ? '<details class="nt-more"><summary>More news (' + (L.length - n) + ')</summary>' + L.slice(n).map(row).join('') + '</details>' : '');
  }
  function noteBits(name){
    var k = nkey(name), out = [], seen = {};
    function same(x){ return nkey(x) === k; }
    function add(lbl, txt){ txt = String(txt == null ? '' : txt).trim(); if (!txt || seen[txt]) return; seen[txt] = 1; out.push([lbl, txt]); }
    if (CTX[k]) add('Tonight', CTX[k]);
    if (SS){
      (SS.stars || []).concat(SS.scrubs || []).forEach(function(p){
        if (same(p.player) && p.why && !(CTX[k] && p.why.indexOf(CTX[k]) === 0)) add('Why', p.why);
      });
    }
    if (PJ) PJ.players.forEach(function(p){ if (same(p.player)){ add('Why', p.why); add('Projection', p.note); } });
    logFor(name).forEach(function(e){ add(logDay(e.d), e.t); });
    if (db){
      db.players.forEach(function(p){
        if (!same(p.player)) return;
        add('Role', p.role);
        add('Minutes', p.minutes);
        add('Usage', p.usage);
        if (p.status && !/^healthy$/i.test(p.status)) add('Health', p.status);
        add('Note', p.note);
      });
      (db.injuries || []).forEach(function(p){ if (same(p.player)){ add('Injury', p.status); add('Injury', p.note); } });
      var q = db.quickhits || {};
      [['role_up','Role up'], ['role_down','Role down'], ['rest_watch','Rest watch'], ['out_to_start','Out to start']].forEach(function(x){
        (q[x[0]] || []).forEach(function(it){ if (same(it.player)) add(x[1], it.text); });
      });
      ((q.storylines || {}).items || []).forEach(function(it){ if (same(it.player)) add('Storyline', it.text); });
      (q.if_sits || []).forEach(function(it){
        var outs = String(it.out || '').split(' or '), ben = String(it.benefits || '').split(' and ');
        if (outs.some(same)) add('If he sits', it.benefits ? it.benefits + ' benefits. ' + it.text : it.text);
        else if (ben.some(same)) add('If ' + it.out + ' sits', it.text);
      });
      (db.moves || []).forEach(function(m){
        if (same(m.player)) add('Move', (m.from || 'Free agent') + ' to ' + m.to + (m.type ? ' (' + m.type + ')' : '') + (m.note ? '. ' + m.note : ''));
      });
    }
    return out;
  }
  var GL = {}, GLIDX = null;
  // Names differ between sources (hyphens, apostrophes, suffixes, nicknames such as Bones Hyland
  // for Nah'Shon Hyland), so the game log is found by a letters-only key, then a nickname list,
  // then a last name that only one player in the logs has.
  var GLALIAS = {nahshonhyland:'boneshyland', gregoryjackson:'ggjackson', carltoncarrington:'bubcarrington',
    benedictmathurin:'bennedictmathurin', nicolasclaxton:'nicclaxton', moritzwagner:'mowagner', mowagner:'moritzwagner'};
  function gkey(s){
    s = String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/[ .]+(iii|ii|iv|jr|sr)\.?$/, '');
    return s.replace(/[^a-z]/g, '');
  }
  // Storylines stat line: salary (tonight's, or his most recent with its date), DK points and
  // minutes a game this season, each with his last-3-game average.
  function stLine(name){
    var k = nkey(name), bits = [], pj = null, i;
    if (PJ) for (i = 0; i < PJ.players.length; i++){ var x = PJ.players[i]; if (nkey(x.player) === k && SLATE[x.team]){ pj = x; break; } }
    if (pj && pj.salary) bits.push(money(pj.salary) + ' tonight');
    else {
      var g = glRows(name);
      for (i = 0; i < g.length; i++) if (g[i][16]){ bits.push(money(g[i][16]) + ' on ' + (+g[i][0].slice(5, 7)) + '/' + (+g[i][0].slice(8, 10))); break; }
    }
    if (SEA) for (i = 0; i < SEA.players.length; i++){
      var r = SEA.players[i];
      if (nkey(r.player) === k){
        bits.push(n1(r.dk) + ' DK a game' + (r.l3_dk != null ? ' (' + n1(r.l3_dk) + ' last 3)' : ''));
        if (r.min != null) bits.push(n1(r.min) + ' min' + (r.l3_min != null ? ' (' + n1(r.l3_min) + ' last 3)' : ''));
        break;
      }
    }
    return bits.length ? '<div class="st-line"><span>' + bits.join('</span> \u00b7 <span>') + '</span></div>' : '';
  }
  function glRows(name){
    if (!GLIDX){
      GLIDX = {k: {}, last: {}};
      Object.keys(GL).forEach(function(k){
        GLIDX.k[gkey(k)] = GL[k];
        var rows = GL[k] || [], t = rows.length ? rows[0][1] : '', l = gkey(k.split(' ').slice(-1)[0]) + '|' + t;
        GLIDX.last[l] = GLIDX.last[l] === undefined ? rows : null;
      });
      // Field cutoffs for the game log heat map: every game of 15+ minutes this season, all players.
      var pm = [], us = [];
      Object.keys(GL).forEach(function(k){ (GL[k] || []).forEach(function(r){
        if (r[5] >= 15){ pm.push(r[13] / r[5]); if (r[17] != null) us.push(r[17]); } }); });
      var cuts = function(a){ a.sort(function(x, y){ return x - y; }); return a.length ? [.1, .25, .4, .6, .75, .9].map(function(q){ return a[Math.floor(q * (a.length - 1))]; }) : null; };
      GLIDX.cut = {pm: cuts(pm), us: cuts(us)};
    }
    var g = gkey(name), hit = GLIDX.k[g] || GLIDX.k[GLALIAS[g]];
    if (hit) return hit;
    // Last resort: same last name and same team, and only one such player in the logs.
    var me = PJ && PJ.players ? PJ.players.filter(function(p){ return p.player === name; })[0] : null;
    if (!me) return [];
    var last = gkey(String(name || '').replace(/[ .]+(iii|ii|iv|jr|sr)\.?$/i, '').split(' ').slice(-1)[0]);
    return GLIDX.last[last + '|' + me.team] || [];
  }
  function noteHtml(bits, name){
    var lead = null, info = [], rest = [];
    bits.forEach(function(b){
      if (!lead && (b[0] === 'Tonight' || b[0] === 'Why')) lead = b;
      else if (b[0] === 'Role' || b[0] === 'Minutes' || b[0] === 'Usage' || b[0] === 'Health') info.push(b);
      else rest.push(b);
    });
    var left = (lead ? '<p class="nt-lead">' + esc(lead[1]) + '</p>' : '') +
      (info.length ? '<p class="nt-info">' + info.map(function(b){ return '<span class="nt-tag"><b>' + esc(b[0]) + '</b> ' + esc(b[1]) + '</span>'; }).join('') + '</p>' : '') +
      rest.slice(0, 3).map(function(b){ return '<p class="nt"><b>' + esc(b[0]) + ':</b> ' + esc(b[1]) + '</p>'; }).join('') +
      (rest.length > 3 ? '<details class="nt-more"><summary>More notes (' + (rest.length - 3) + ')</summary>' + rest.slice(3).map(function(b){ return '<p class="nt"><b>' + esc(b[0]) + ':</b> ' + esc(b[1]) + '</p>'; }).join('') + '</details>' : '');
    var g = name ? glRows(name) : [];
    var right = '';
    if (g.length){
      var head = '<tr><th>Date</th><th>Opp</th><th>Score</th><th>Min</th><th>Proj</th><th>DK</th><th>Proj</th><th title="DK points per minute">DK/M</th><th title="Usage: share of team shots, free throws and turnovers while he played (our estimate from the box score)">Usg</th><th>Pts</th><th>Reb</th><th>Ast</th><th>3PM</th><th>Stl</th><th>Blk</th><th>TO</th></tr>';
      // Colored against the whole league: green = top 25% of every 15+ minute game this season,
      // red = bottom 25%, navy = in between.
      glRows(name);
      var heat = function(v, c, txt){
        var k = v == null || !c ? '' : (v >= c[4] ? ' up' : (v <= c[1] ? ' down' : ''));
        return '<td class="gl-dk' + k + '">' + txt + '</td>';
      };
      var row = function(r){
        var d = r[0].slice(5).replace('-', '/').replace(/^0/, ''), op = r[2] ? (r[3] ? 'vs\u00a0' : '@') + r[2] : '';
        var hit = r[15] != null ? (r[13] >= r[15] ? ' up' : ' down') : '';
        var f = r[18], sc = f ? '<td class="gl-sc"><b class="' + (f[0] > f[1] ? 'w' : 'l') + '">' + (f[0] > f[1] ? 'W' : 'L') + '</b>\u00a0' + f[0] + '\u2011' + f[1] + '</td>' : '<td>\u2013</td>';
        return '<tr><td>' + esc(d) + (r[4] ? ' <i>S</i>' : '') + '</td><td>' + esc(op) + '</td>' + sc + '<td>' + n1(r[5]) + '</td><td class="gl-p">' + (r[14] == null ? '\u2013' : n1(r[14])) + '</td>' +
          '<td class="gl-dk' + hit + '">' + n1(r[13]) + '</td><td class="gl-p">' + (r[15] == null ? '\u2013' : n1(r[15])) + '</td>' +
          heat(r[5] ? r[13] / r[5] : null, GLIDX.cut.pm, r[5] ? (r[13] / r[5]).toFixed(2) : '\u2013') +
          heat(r[17], GLIDX.cut.us, r[17] == null ? '\u2013' : Math.round(r[17]) + '%') +
          [6, 7, 8, 12, 9, 10, 11].map(function(i){ return '<td>' + Math.round(r[i]) + '</td>'; }).join('') + '</tr>';
      };
      right = '<div class="gl"><p class="gl-h">Game log <span>' + g.length + (g.length === 1 ? ' game' : ' games') + ' \u00b7 S = started \u00b7 Proj = our projection that night</span></p>' +
        '<div class="gl-w"><table class="gl-t"><thead>' + head + '</thead><tbody>' + g.slice(0, 5).map(row).join('') + '</tbody></table></div>' +
        (g.length > 5 ? '<details class="nt-more"><summary>Show all ' + g.length + ' games</summary><div class="gl-w"><table class="gl-t"><tbody>' + g.slice(5).map(row).join('') + '</tbody></table></div></details>' : '') + '</div>';
    }
    return '<div class="nt-box' + (right && left ? ' two' : '') + '">' + (left ? '<div class="nt-l">' + left + '</div>' : '') + right + '</div>';
  }
  // gold = there is a new "why" note for last night (Last Night tab); click to read it.
  function nbtn(name, has, gold){
    if (!has) return '';
    var on = !!NOPEN[nkey(name)];
    return '<button class="nb' + (on ? ' on' : '') + (gold ? ' gold' : '') + '" type="button" data-n="' + esc(name) + '" aria-expanded="' + on + '" title="' + (gold ? 'New note: why he hit or missed' : 'Notes') + '" aria-label="Notes for ' + esc(name) + '">' + NICON + '</button>';
  }
  document.addEventListener('click', function(e){
    var t = e.target.closest ? e.target.closest('.nb, .pj-name.has') : null;
    if (!t) return;
    var n = t.getAttribute('data-n'), k = nkey(n);
    NOPEN[k] = !NOPEN[k];
    proj(); research(); optPool(); nights();
  });

  var PCOLS = [
    ['player','Player','t'], ['pos','Pos','p'], ['salary','Sal','n'], ['team','Team','t'], ['opp','Opp','t'],
    ['ou','O/U','n'], ['spread','Spread','s'], ['dk','DK','n'], ['value','Val','n'], ['own','Own%','n'], ['min','Min','n'], ['usg','Usg','n'],
    ['pts','Pts','n'], ['reb','Reb','n'], ['ast','Ast','n'], ['stl','Stl','n'], ['blk','Blk','n'], ['to','TO','n']
  ];
  var HEAT = {ou:1, dk:1, value:1, min:1, usg:1, pts:1, reb:1, ast:1, stl:1, blk:1, to:-1, salary:-1, spread:-1};
  var PSORT = {key:'dk', dir:-1};
  var POSORD = {PG:1, SG:2, SF:3, PF:4, C:5, G:1.5, F:3.5};
  function heatCss(key, v){
    if (!HEAT[key] || v == null || !PJ) return '';
    var f = function(x){ return key === 'spread' && x != null ? Math.abs(x) : x; };
    var vals = PJ.players.map(function(p){ return f(p[key]); }).filter(function(x){ return x != null; });
    return gHeat(vals, f(v), HEAT[key]);
  }
  function sortVal(p, k){
    if (k === 'pos') return POSORD[String(p.pos).split('/')[0]] || 9;
    return p[k];
  }
  function fmt(p, k){
    var v = p[k];
    if (k === 'salary') return money(v);
    if (k === 'value') return v == null ? '\u2013' : v.toFixed(2) + 'x';
    if (k === 'spread') return v == null ? '\u2013' : (v > 0 ? '+' : v < 0 ? '\u2212' : '') + n1(Math.abs(v));
    if (k === 'own') return ownTxt(v);
    if (k === 'usg') return v == null ? '\u2013' : n1(v) + '%';
    return n1(v);
  }
  function setSort(k){
    if (PSORT.key === k) PSORT.dir = -PSORT.dir;
    else {
      var typ = '';
      PCOLS.forEach(function(c){ if (c[0] === k) typ = c[2]; });
      PSORT = {key:k, dir:(typ === 't' || typ === 'p' || typ === 's') ? 1 : -1};
    }
    var sel = $('r4p-psort'), found = false;
    for (var i = 0; i < sel.options.length; i++) if (sel.options[i].value === k) found = true;
    sel.value = (found && PSORT.dir < 0) ? k : '';
    proj();
  }
  function proj(){
    if (!PJ) return;
    var q = $('r4p-pq').value.trim().toLowerCase(), g = $('r4p-pgame').value, pos = $('r4p-ppos').value;
    var k = PSORT.key, dir = PSORT.dir;
    var shown = PJ.players.filter(function(p){ return pShow(p.slate); });
    var list = shown.filter(function(p){
      if (Object.keys(PGSEL).length && !Object.keys(PGSEL).some(function(x){ var gg = x.split('|'); return p.team === gg[0] || p.team === gg[1]; })) return false;
      if (g){ var gg = g.split('|'); if (p.team !== gg[0] && p.team !== gg[1]) return false; }
      if (pos && !posHas(p.pos, pos)) return false;
      if (!q) return true;
      return (p.player + ' ' + p.team + ' ' + (NAMES[p.team] || '')).toLowerCase().indexOf(q) > -1;
    }).sort(function(a, b){
      var x = sortVal(a, k), y = sortVal(b, k);
      if (x == null && y == null) return b.dk - a.dk;
      if (x == null) return 1;
      if (y == null) return -1;
      if (typeof x === 'string') return dir * x.localeCompare(y) || (b.dk - a.dk);
      return dir * (x - y) || (b.dk - a.dk);
    });
    $('r4p-pcount').textContent = list.length + ' of ' + shown.length + ' players';
    var arrow = function(c){ return c === k ? (dir > 0 ? ' \u25b2' : ' \u25bc') : ''; };
    var th = PCOLS.map(function(c){
      return '<th class="c-' + c[0] + (c[0] === k ? ' on' : '') + '" data-k="' + c[0] + '" scope="col" tabindex="0" aria-sort="' + (c[0] === k ? (dir > 0 ? 'ascending' : 'descending') : 'none') + '">' + c[1] + arrow(c[0]) + '</th>';
    }).join('');
    var rows = list.map(function(p){
      var bits = noteBits(p.player), has = bits.length > 0 || glRows(p.player).length > 0, open = has && NOPEN[nkey(p.player)];
      var tags = b2bTag(p.team) + (p.start ? '<span class="role starter">Starter</span>' : '') + (p.q ? '<span class="role out">Q</span>' : '') + slateTag(p) + nbtn(p.player, has);
      var tds = PCOLS.map(function(c){
        var key = c[0];
        if (key === 'player') return '<td class="c-player"><span class="pj-name' + (has ? ' has' : '') + '" data-n="' + esc(p.player) + '">' + esc(p.player) + '</span>' + tags + '</td>';
        if (key === 'team') return '<td class="c-team">' + tm(p.team, true) + '</td>';
        if (key === 'opp') return '<td class="c-opp">' + (p.opp ? tm(p.opp, true) + b2bTag(p.opp) : '') + '</td>';
        if (key === 'pos') return '<td class="c-pos">' + esc(p.pos) + '</td>';
        var st = heatCss(key, p[key]);
        return '<td class="c-' + key + '"' + (st ? ' style="' + st + '"' : '') + '>' + fmt(p, key) + '</td>';
      }).join('');
      return '<tr' + (open ? ' class="nt-open"' : '') + '>' + tds + '</tr>' + (open ? '<tr class="pj-notes"><td colspan="' + PCOLS.length + '">' + noteHtml(bits, p.player) + '</td></tr>' : '');
    }).join('') || '<tr><td colspan="' + PCOLS.length + '">No players match.</td></tr>';
    var cards = list.map(function(p){
      var bits = noteBits(p.player), has = bits.length > 0 || glRows(p.player).length > 0, open = has && NOPEN[nkey(p.player)];
      var tags = b2bTag(p.team) + (p.start ? '<span class="role starter">Starter</span>' : '') + (p.q ? '<span class="role out">Questionable</span>' : '') + slateTag(p) + nbtn(p.player, has);
      var box = function(key, lbl){ var st = heatCss(key, p[key]); return '<div class="pjc-n"' + (st ? ' style="' + st + '"' : '') + '><span>' + lbl + '</span>' + fmt(p, key) + '</div>'; };
      return '<div class="pjc"><div class="pjc-who"><span class="pj-name' + (has ? ' has' : '') + '" data-n="' + esc(p.player) + '">' + esc(p.player) + '</span> <span class="pk-pos">' + esc(p.pos) + '</span>' + tags + '</div>' +
        '<div class="pjc-game">' + tm(p.team, true) + ' vs ' + (p.opp ? tm(p.opp, true) + b2bTag(p.opp) : '') + ' \u00b7 O/U ' + fmt(p, 'ou') + ' \u00b7 Spread ' + fmt(p, 'spread') + '</div>' +
        '<div class="pjc-nums">' + box('salary', 'Sal') + box('dk', 'DK') + box('value', 'Val') + box('own', 'Own%') + box('min', 'Min') + box('usg', 'Usg') + '</div>' +
        '<div class="pjc-line">' + [['pts','pts'],['reb','reb'],['ast','ast'],['stl','stl'],['blk','blk'],['to','to']].map(function(x){ return '<b>' + n1(p[x[0]]) + '</b> ' + x[1]; }).join(' \u00b7 ') + '</div>' +
        (open ? noteHtml(bits, p.player) : '') + '</div>';
    }).join('') || '<div class="pjc"><p class="pj-note">No players match.</p></div>';
    $('r4p-projlist').innerHTML = '<div class="pjt-wrap"><table class="pjt"><thead><tr>' + th + '</tr></thead><tbody>' + rows + '</tbody></table></div><div class="pjc-list">' + cards + '</div>';
  }
  document.addEventListener('click', function(e){
    var t = e.target.closest ? e.target.closest('#r4p-projlist .pjt th[data-k]') : null;
    if (t) setSort(t.getAttribute('data-k'));
    var r = e.target.closest ? e.target.closest('#r4p-statlist .pjt th[data-k]') : null;
    if (r) rSetSort(r.getAttribute('data-k'));
  });
  document.addEventListener('keydown', function(e){
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var t = e.target.closest ? e.target.closest('#r4p-projlist .pjt th[data-k]') : null;
    if (t){ e.preventDefault(); setSort(t.getAttribute('data-k')); }
    var r = e.target.closest ? e.target.closest('#r4p-statlist .pjt th[data-k]') : null;
    if (r){ e.preventDefault(); rSetSort(r.getAttribute('data-k')); }
  });

  // Last Night tab: actual results next to what we had at lock.
  var NT = null, NREQ = false;
  var NCOLS = [
    ['player','Player','t'], ['pos','Pos','p'], ['sal','Sal','n'], ['team','Team','t'], ['opp','Opp','t'],
    ['dk','DK','n'], ['proj','Proj','n'], ['diff','+/\u2212','n'], ['min','Min','n'], ['pmin','Proj Min','n'], ['val','Val','n'], ['tagr','Tag','n'],
    ['pts','Pts','n'], ['reb','Reb','n'], ['ast','Ast','n'], ['stl','Stl','n'], ['blk','Blk','n'], ['tpm','3PM','n'], ['to','TO','n']
  ];
  var NH = {dk:1, proj:1, diff:1, min:1, pmin:1, val:1, pts:1, reb:1, ast:1, stl:1, blk:1, tpm:1, to:-1};
  var NSORT = {key:'dk', dir:-1};
  function nNight(){ var d = $('r4p-ndate').value; return NT && NT.nights[d] ? NT.nights[d] : null; }
  function nHeat(list, key, v){
    if (!NH[key] || v == null) return '';
    var vals = list.map(function(p){ return p[key]; }).filter(function(x){ return x != null; });
    return gHeat(vals, v, NH[key]);
  }
  function nFmt(p, k){
    var v = p[k];
    if (k === 'sal') return money(v);
    if (k === 'tagr') return p.tag ? '<span class="nr-tag" title="' + p.tagt + '">' + p.tag + '</span>' : '';
    if (k === 'val') return v == null ? '\u2013' : v.toFixed(2) + 'x';
    if (k === 'own') return ownTxt(v);
    if (k === 'diff') return v == null ? '\u2013' : (v > 0 ? '+' : v < 0 ? '\u2212' : '') + n1(Math.abs(v));
    if (k === 'tpm' || k === 'pts' || k === 'reb' || k === 'ast' || k === 'stl' || k === 'blk' || k === 'to') return v == null ? '\u2013' : String(Math.round(v));
    return n1(v);
  }
  function nDay(d){ var dd = new Date(d + 'T12:00:00'); return isNaN(dd) ? d : dd.toLocaleDateString('en-US', {weekday:'short', month:'short', day:'numeric'}); }
  function nGames(n){
    $('r4p-ngames').innerHTML = (n.games || []).map(function(g){
      var tot = g.as != null && g.hs != null ? g.as + g.hs : null;
      var line = g.ou != null && tot != null ? ' \u00b7 Line ' + n1(g.ou) + ' (' + (tot > g.ou ? 'over' : tot < g.ou ? 'under' : 'push') + ')' : '';
      var aw = g.as > g.hs, hw = g.hs > g.as;
      var sc = function(t, v, w){ return '<div class="nr-row' + (w ? ' w' : '') + '"><span class="nr-t">' + tm(t, true) + b2bTag(t, $('r4p-ndate').value) + '</span><b>' + (v == null ? '\u2013' : v) + '</b></div>'; };
      return '<div class="nr-g">' + sc(g.away, g.as, aw) + sc(g.home, g.hs, hw) + '<div class="nr-tot">Total ' + (tot == null ? '\u2013' : tot) + line + '</div></div>';
    }).join('');
    var sel = $('r4p-ngame'), cur = sel.value;
    sel.innerHTML = '<option value="">All games</option>' + (n.games || []).map(function(g){ return '<option value="' + g.away + '|' + g.home + '">' + g.away + ' at ' + g.home + '</option>'; }).join('');
    if (cur && [].some.call(sel.options, function(o){ return o.value === cur; })) sel.value = cur;
  }
  function nSetSort(k){
    if (NSORT.key === k) NSORT.dir = -NSORT.dir;
    else {
      var typ = '';
      NCOLS.forEach(function(c){ if (c[0] === k) typ = c[2]; });
      NSORT = {key:k, dir:(typ === 't' || typ === 'p') ? 1 : -1};
    }
    nights();
  }
  function nights(){
    var n = nNight();
    if (!n) return;
    var ND = $('r4p-ndate').value;
    var q = $('r4p-nq').value.trim().toLowerCase(), g = $('r4p-ngame').value, pos = $('r4p-npos').value;
    var k = NSORT.key, dir = NSORT.dir, all = n.players || [];
    var list = all.filter(function(p){
      if (Object.keys(PGSEL).length && !Object.keys(PGSEL).some(function(x){ var gg = x.split('|'); return p.team === gg[0] || p.team === gg[1]; })) return false;
      if (g){ var gg = g.split('|'); if (p.team !== gg[0] && p.team !== gg[1]) return false; }
      if (pos && !posHas(p.pos, pos)) return false;
      if (!q) return true;
      return (p.player + ' ' + p.team + ' ' + (NAMES[p.team] || '')).toLowerCase().indexOf(q) > -1;
    }).sort(function(a, b){
      var x = k === 'pos' ? (POSORD[String(a.pos).split('/')[0]] || 9) : a[k], y = k === 'pos' ? (POSORD[String(b.pos).split('/')[0]] || 9) : b[k];
      if (x == null && y == null) return b.dk - a.dk;
      if (x == null) return 1;
      if (y == null) return -1;
      if (typeof x === 'string') return dir * x.localeCompare(y) || (b.dk - a.dk);
      return dir * (x - y) || (b.dk - a.dk);
    });
    $('r4p-ncount').textContent = list.length + ' of ' + all.length + ' players';
    var arrow = function(c){ return c === k ? (dir > 0 ? ' \u25b2' : ' \u25bc') : ''; };
    var th = NCOLS.map(function(c){
      return '<th class="c-' + c[0] + (c[0] === k ? ' on' : '') + '" data-k="' + c[0] + '" scope="col" tabindex="0" aria-sort="' + (c[0] === k ? (dir > 0 ? 'ascending' : 'descending') : 'none') + '">' + c[1] + arrow(c[0]) + '</th>';
    }).join('');
    var rows = list.map(function(p){
      var has = glRows(p.player).length > 0, open = has && NOPEN[nkey(p.player)];
      var tags = b2bTag(p.team, ND) + (p.start ? '<span class="role starter">Starter</span>' : '') + nbtn(p.player, has, !!p.why);
      var why = p.why ? '<p class="nt-why"><b>Why:</b> ' + esc(p.why) + '</p>' : '';
      var tds = NCOLS.map(function(c){
        var key = c[0];
        if (key === 'player') return '<td class="c-player"><span class="pj-name' + (has ? ' has' : '') + '" data-n="' + esc(p.player) + '">' + esc(p.player) + '</span>' + tags + '</td>';
        if (key === 'team') return '<td class="c-team">' + tm(p.team, true) + '</td>';
        if (key === 'opp') return '<td class="c-opp">' + (p.opp ? tm(p.opp, true) + b2bTag(p.opp, ND) : '') + '</td>';
        if (key === 'pos') return '<td class="c-pos">' + esc(p.pos) + '</td>';
        var st = nHeat(all, key, p[key]);
        return '<td class="c-' + key + '"' + (st ? ' style="' + st + '"' : '') + '>' + nFmt(p, key) + '</td>';
      }).join('');
      return '<tr' + (open ? ' class="nt-open"' : '') + '>' + tds + '</tr>' + (open ? '<tr class="pj-notes"><td colspan="' + NCOLS.length + '">' + nWhy(p, why) + '</td></tr>' : '');
    }).join('') || '<tr><td colspan="' + NCOLS.length + '">No players match.</td></tr>';
    var cards = list.map(function(p){
      var has = glRows(p.player).length > 0, open = has && NOPEN[nkey(p.player)];
      var tags = b2bTag(p.team, ND) + (p.start ? '<span class="role starter">Starter</span>' : '') + nbtn(p.player, has, !!p.why);
      var why = p.why ? '<p class="nt-why"><b>Why:</b> ' + esc(p.why) + '</p>' : '';
      var box = function(key, lbl){ var st = nHeat(all, key, p[key]); return '<div class="pjc-n"' + (st ? ' style="' + st + '"' : '') + '><span>' + lbl + '</span>' + nFmt(p, key) + '</div>'; };
      return '<div class="pjc"><div class="pjc-who"><span class="pj-name' + (has ? ' has' : '') + '" data-n="' + esc(p.player) + '">' + esc(p.player) + '</span> <span class="pk-pos">' + esc(p.pos) + '</span>' + (p.tag ? ' ' + nFmt(p, 'tagr') : '') + tags + '</div>' +
        '<div class="pjc-game">' + tm(p.team, true) + ' vs ' + (p.opp ? tm(p.opp, true) + b2bTag(p.opp, ND) : '') + ' \u00b7 Sal ' + nFmt(p, 'sal') + '</div>' +
        '<div class="pjc-nums">' + box('dk', 'DK') + box('proj', 'Proj') + box('diff', '+/\u2212') + '<div class="pjc-n"' + (nHeat(all, 'min', p.min) ? ' style="' + nHeat(all, 'min', p.min) + '"' : '') + '><span>Min</span>' + (p.min == null ? '\u2013' : Math.round(p.min)) + '/' + nFmt(p, 'pmin') + '</div>' + box('val', 'Val') + '</div>' +
        '<div class="pjc-line">' + [['pts','pts'],['reb','reb'],['ast','ast'],['stl','stl'],['blk','blk'],['tpm','3pm'],['to','to']].map(function(x){ return '<b>' + nFmt(p, x[0]) + '</b> ' + x[1]; }).join(' \u00b7 ') + '</div>' +
        (open ? nWhy(p, why) : '') + '</div>';
    }).join('') || '<div class="pjc"><p class="pj-note">No players match.</p></div>';
    $('r4p-nlist').innerHTML = '<div class="pjt-wrap"><table class="pjt"><thead><tr>' + th + '</tr></thead><tbody>' + rows + '</tbody></table></div><div class="pjc-list">' + cards + '</div>';
  }
  // Notes panel for Last Night: the why line first, unless the same note is already in his notes.
  function nWhy(p, why){
    var nh = noteHtml(noteBits(p.player), p.player);
    return (why && nh.indexOf(esc(p.why.slice(0, 60))) < 0 ? why : '') + nh;
  }
  // Unicorn first: 6x+ value and beat our projection by 30% or more. Star: 6x+ otherwise. Dud: under 4x.
  function nTag(p){
    p.tag = ''; p.tagt = ''; p.tagr = null;
    if (!p.sal || p.val == null) return;
    if (p.val >= 6 && (p.proj == null || p.proj <= 0 || p.dk >= p.proj * 1.3)){ p.tag = '\ud83e\udd84'; p.tagt = 'Unicorn'; p.tagr = 3; }
    else if (p.val >= 6){ p.tag = '\u2b50'; p.tagt = 'Star'; p.tagr = 2; }
    else if (p.val < 4){ p.tag = '\ud83d\udc4e'; p.tagt = 'Dud'; p.tagr = 0; }
    else p.tagr = 1;
  }
  function nightsPick(){
    var n = nNight();
    if (!n) return;
    (n.players || []).forEach(nTag);
    $('r4p-nsub').textContent = 'Results for ' + nDay($('r4p-ndate').value) + ' \u00b7 ' + (n.games || []).length + ' games \u00b7 ' + (n.players || []).length + ' players.';
    nGames(n);
    nights();
  }
  function nightsLoad(){
    if (NREQ) return;
    NREQ = true;
    fetchFirst(NSOURCES, false).then(function(d){
      NT = d;
      $('r4p-ndate').innerHTML = (d.dates || []).map(function(x){ return '<option value="' + x + '">' + esc(nDay(x)) + '</option>'; }).join('');
      if (!(d.dates || []).length){ $('r4p-nsub').textContent = 'Results are not posted yet. Please check back soon.'; return; }
      nightsPick();
    }).catch(function(){ NREQ = false; $('r4p-nsub').textContent = 'Results are not posted yet. Please check back soon.'; });
  }
  document.addEventListener('click', function(e){
    var t = e.target.closest ? e.target.closest('#r4p-nlist .pjt th[data-k]') : null;
    if (t) nSetSort(t.getAttribute('data-k'));
  });
  document.addEventListener('keydown', function(e){
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var t = e.target.closest ? e.target.closest('#r4p-nlist .pjt th[data-k]') : null;
    if (t){ e.preventDefault(); nSetSort(t.getAttribute('data-k')); }
  });

  // Research tab: season stats from every box score, joined with tonight's game.
  var SEA = null, RHEAT = {};
  var RCOLS = [
    ['player','Player','t'], ['pos','Pos','p'], ['salary','Sal','n'], ['team','Team','t'], ['opp','Opp','t'],
    ['ou','O/U','n'], ['spread','Spread','s'], ['gp','GP','n'], ['min','Min','n'], ['dk','DK','n'], ['fppm','FP/Min','n'],
    ['l3_dk','L3 DK','n'], ['pts','Pts','n'], ['reb','Reb','n'], ['ast','Ast','n'], ['stl','Stl','n'], ['blk','Blk','n'], ['to','TO','n'], ['tpm','3PM','n']
  ];
  // Heat map direction: 1 = higher is better, -1 = lower is better. Spread is judged by its size
  // (close game = green, blowout risk = red); salary: cheap = green, expensive = red.
  var RH = {min:1, dk:1, fppm:1, l3_dk:1, pts:1, reb:1, ast:1, stl:1, blk:1, to:-1, tpm:1, ou:1, spread:-1, salary:-1};
  var RGAME = {ou:1, spread:1, salary:1};
  function rVal(key, v){ return key === 'spread' && v != null ? Math.abs(v) : v; }
  var RSORT = {key:'dk', dir:-1};
  function rRows(){
    if (!SEA) return [];
    var tonight = {};
    if (PJ && Object.keys(SLATE).length) PJ.players.forEach(function(p){ tonight[nkey(p.player)] = p; });
    return SEA.players.map(function(r){
      var t = tonight[nkey(r.player)], o = {};
      for (var x in r) o[x] = r[x];
      if (t){ o.salary = t.salary; o.opp = t.opp; o.ou = t.ou; o.spread = t.spread; o.pos = t.pos || r.pos; o.team = t.team || r.team; o.start = t.start; o.q = t.q; }
      return o;
    });
  }
  // True heat map: every value gets its own shade from where it sits between the middle of the
  // pool (white) and the best (green, then deep blue at the very top) or worst (deep red) values.
  // The ends are the best and worst values in the pool, so only the very top reaches deep blue.
  var RSTOPS = {up:[[0,[255,255,255]],[0.5,[190,228,201]],[0.85,[60,150,100]],[1,[34,84,168]]],
                dn:[[0,[255,255,255]],[0.5,[245,182,173]],[1,[184,46,46]]]};
  function rMix(st, x){
    for (var i = 1; i < st.length; i++) if (x <= st[i][0]){
      var a = st[i - 1], b = st[i], f = (x - a[0]) / (b[0] - a[0]);
      return a[1].map(function(c, j){ return Math.round(c + (b[1][j] - c) * f); });
    }
    return st[st.length - 1][1];
  }
  // Shared gradient heat map used across the site. vals = the comparison pool, dir = 1 when higher
  // is better, -1 when lower is better. Returns a CSS style string ('' for middle values).
  function gHeat(vals, v, dir){
    if (!dir || v == null || isNaN(v) || !vals || vals.length < 3) return '';
    var s = vals.slice().sort(function(a, b){ return a - b; });
    var lo = s[0], mid = s[Math.round(0.5 * (s.length - 1))], hi = s[s.length - 1], x;
    if (v >= mid) x = hi > mid ? Math.min(1, (v - mid) / (hi - mid)) : 0;
    else x = mid > lo ? -Math.min(1, (mid - v) / (mid - lo)) : 0;
    if (dir < 0) x = -x;
    if (Math.abs(x) < 0.04) return '';
    var c = rMix(x > 0 ? RSTOPS.up : RSTOPS.dn, Math.abs(x));
    return 'background:rgb(' + c.join(',') + ')' + (Math.abs(x) > 0.8 ? ';color:#fff;font-weight:700' : '');
  }
  function rHeat(key, v){
    return RH[key] ? gHeat(RHEAT[key], rVal(key, v), RH[key]) : '';
  }
  function rFmt(p, k){
    var v = p[k];
    if (k === 'salary') return money(v);
    if (k === 'spread') return v == null ? '\u2013' : (v > 0 ? '+' : v < 0 ? '\u2212' : '') + n1(Math.abs(v));
    if (k === 'fppm') return v == null ? '\u2013' : v.toFixed(2);
    if (k === 'gp') return v == null ? '\u2013' : String(v);
    return n1(v);
  }
  function rSetSort(k){
    if (RSORT.key === k) RSORT.dir = -RSORT.dir;
    else {
      var typ = '';
      RCOLS.forEach(function(c){ if (c[0] === k) typ = c[2]; });
      RSORT = {key:k, dir:(typ === 't' || typ === 'p' || typ === 's') ? 1 : -1};
    }
    research();
  }
  function research(){
    if (!SEA || !$('r4p-statlist')) return;
    var all = rRows();
    RHEAT = {};
    // Stats are ranked against rotation players (20+ minutes a game); salary, O/U and spread against
    // everyone playing tonight.
    Object.keys(RH).forEach(function(key){
      RHEAT[key] = all.filter(function(p){ return RGAME[key] ? p.salary != null : p.min >= 20; })
        .map(function(p){ return rVal(key, p[key]); }).filter(function(x){ return x != null; });
    });
    var q = $('r4p-sq').value.trim().toLowerCase(), tf = $('r4p-steam').value, pos = $('r4p-spos').value;
    var k = RSORT.key, dir = RSORT.dir;
    var list = all.filter(function(p){
      if (tf && p.team !== tf) return false;
      if (!keep(p.team)) return false;
      if (pos && String(p.pos).indexOf(pos) < 0) return false;
      if (!q) return true;
      return (p.player + ' ' + p.team + ' ' + (NAMES[p.team] || '')).toLowerCase().indexOf(q) > -1;
    }).sort(function(a, b){
      var x = k === 'pos' ? (POSORD[String(a.pos).split('/')[0]] || 9) : a[k], y = k === 'pos' ? (POSORD[String(b.pos).split('/')[0]] || 9) : b[k];
      if (k === 'fppm' && (a.min >= 10) !== (b.min >= 10)) return a.min >= 10 ? -1 : 1;
      if (x == null && y == null) return b.dk - a.dk;
      if (x == null) return 1;
      if (y == null) return -1;
      if (typeof x === 'string') return dir * x.localeCompare(y) || (b.dk - a.dk);
      return dir * (x - y) || (b.dk - a.dk);
    });
    $('r4p-scount').textContent = list.length + ' of ' + all.length + ' players';
    var arrow = function(c){ return c === k ? (dir > 0 ? ' \u25b2' : ' \u25bc') : ''; };
    var th = RCOLS.map(function(c){
      return '<th class="c-' + c[0] + (c[0] === k ? ' on' : '') + '" data-k="' + c[0] + '" scope="col" tabindex="0" aria-sort="' + (c[0] === k ? (dir > 0 ? 'ascending' : 'descending') : 'none') + '">' + c[1] + arrow(c[0]) + '</th>';
    }).join('');
    var rows = list.map(function(p){
      var bits = noteBits(p.player), has = bits.length > 0 || glRows(p.player).length > 0, open = has && NOPEN[nkey(p.player)];
      var tags = (p.opp ? b2bTag(p.team) : '') + (p.start ? '<span class="role starter">Starter</span>' : '') + (p.q ? '<span class="role out">Q</span>' : '') + nbtn(p.player, has);
      var tds = RCOLS.map(function(c){
        var key = c[0];
        if (key === 'player') return '<td class="c-player"><span class="pj-name' + (has ? ' has' : '') + '" data-n="' + esc(p.player) + '">' + esc(p.player) + '</span>' + tags + '</td>';
        if (key === 'team') return '<td class="c-team">' + tm(p.team, true) + '</td>';
        if (key === 'opp') return '<td class="c-opp">' + (p.opp ? tm(p.opp, true) + b2bTag(p.opp) : '') + '</td>';
        if (key === 'pos') return '<td class="c-pos">' + esc(p.pos) + '</td>';
        var st = rHeat(key, p[key]);
        return '<td class="c-' + key + '"' + (st ? ' style="' + st + '"' : '') + '>' + rFmt(p, key) + '</td>';
      }).join('');
      return '<tr' + (open ? ' class="nt-open"' : '') + '>' + tds + '</tr>' + (open ? '<tr class="pj-notes"><td colspan="' + RCOLS.length + '">' + noteHtml(bits, p.player) + '</td></tr>' : '');
    }).join('') || '<tr><td colspan="' + RCOLS.length + '">No players match.</td></tr>';
    var cards = list.map(function(p){
      var bits = noteBits(p.player), has = bits.length > 0 || glRows(p.player).length > 0, open = has && NOPEN[nkey(p.player)];
      var tags = (p.opp ? b2bTag(p.team) : '') + (p.start ? '<span class="role starter">Starter</span>' : '') + (p.q ? '<span class="role out">Questionable</span>' : '') + nbtn(p.player, has);
      var box = function(key, lbl){ var st = rHeat(key, p[key]); return '<div class="pjc-n"' + (st ? ' style="' + st + '"' : '') + '><span>' + lbl + '</span>' + rFmt(p, key) + '</div>'; };
      var game = p.opp ? tm(p.team, true) + ' vs ' + tm(p.opp, true) + b2bTag(p.opp) + ' \u00b7 ' + money(p.salary) + ' \u00b7 O/U ' + rFmt(p, 'ou') + ' \u00b7 Spread ' + rFmt(p, 'spread') : tm(p.team, true) + ' \u00b7 No game tonight';
      return '<div class="pjc"><div class="pjc-who"><span class="pj-name' + (has ? ' has' : '') + '" data-n="' + esc(p.player) + '">' + esc(p.player) + '</span> <span class="pk-pos">' + esc(p.pos) + '</span>' + tags + '</div>' +
        '<div class="pjc-game">' + game + '</div>' +
        '<div class="pjc-nums">' + box('gp', 'GP') + box('min', 'Min') + box('dk', 'DK') + box('fppm', 'FP/Min') + box('l3_dk', 'L3 DK') + '</div>' +
        '<div class="pjc-line">' + [['pts','pts'],['reb','reb'],['ast','ast'],['stl','stl'],['blk','blk'],['to','to'],['tpm','3pm']].map(function(x){ return '<b>' + n1(p[x[0]]) + '</b> ' + x[1]; }).join(' \u00b7 ') + '</div>' +
        (open ? noteHtml(bits, p.player) : '') + '</div>';
    }).join('') || '<div class="pjc"><p class="pj-note">No players match.</p></div>';
    $('r4p-statlist').innerHTML = '<div class="pjt-wrap"><table class="pjt rst"><thead><tr>' + th + '</tr></thead><tbody>' + rows + '</tbody></table></div><div class="pjc-list">' + cards + '</div>';
  }

  // Optimizer: DraftKings Classic lineups from our projections.
  var OLOCK = {}, OEXCL = {}, OLINES = [], OBUSY = false, LPP = null;
  var OCORE = ['PG','SG','SF','PF','C','G','F'], OSLOTS = ['PG','SG','SF','PF','C','G','F','UTIL'];
  var OHALL = [];
  for (var hm = 1; hm < 128; hm++){ OHALL.push(OCORE.filter(function(x, i){ return hm & (1 << i); })); }
  function lpLoad(){
    if (LPP) return LPP;
    LPP = new Promise(function(res, rej){
      var i = 0;
      (function next(){
        if (window.solver) return res(window.solver);
        if (i >= LPSOURCES.length) return rej(new Error('solver'));
        var sc = document.createElement('script'); sc.src = LPSOURCES[i++];
        sc.onload = function(){ if (window.solver) res(window.solver); else next(); };
        sc.onerror = next; document.head.appendChild(sc);
      })();
    });
    LPP.catch(function(){ LPP = null; });
    return LPP;
  }
  var MASSP = null;
  function massLoad(){
    if (MASSP) return MASSP;
    MASSP = new Promise(function(res, rej){
      var i = 0;
      (function next(){
        if (window.R4PMASS) return res(window.R4PMASS);
        if (i >= MASSSOURCES.length) return rej(new Error('mass'));
        var sc = document.createElement('script'); sc.src = MASSSOURCES[i++] + '?v=' + (PJ && PJ.date || '');
        sc.onload = function(){ if (window.R4PMASS) res(window.R4PMASS); else next(); };
        sc.onerror = next; document.head.appendChild(sc);
      })();
    });
    MASSP.catch(function(){ MASSP = null; });
    return MASSP;
  }
  // Mass entry (50-150 lineups): per-player exposure {key: {min, max}} in percent, and the
  // DraftKings entries file the user loaded (Lineups > Edit Entries > Download).
  var OEXP = {}, OENT = null;
  function oMassMode(){ return +$('r4p-on').value >= 50; }
  function oElig(pos){
    var e = {};
    String(pos || '').split('/').forEach(function(x){ e[x] = 1; if (x === 'PG' || x === 'SG') e.G = 1; if (x === 'SF' || x === 'PF') e.F = 1; });
    e.UTIL = 1; return e;
  }
  function oStarted(){
    var st = {}, now = new Date().toISOString().slice(0, 16) + 'Z';
    if (PJ) (PJ.games || []).forEach(function(g){ if (g.time && g.time <= now){ st[g.away] = 1; st[g.home] = 1; } });
    return st;
  }
  var OSLATE = 'main';
  function oMainOnly(){ return !!(PJ && PJ.players.some(function(p){ return p.dkid; })); }
  var OGSEL = {};
  function oMain(p){ return !oMainOnly() || (!!p.dkid && (p.slate || 'main') === OSLATE); }
  // Optimizer game picker (12/12): every game is in; clicking a game takes it out (OGSEL holds
  // the games taken out), and clicking it again puts it back.
  function oPicked(p){
    return !Object.keys(OGSEL).some(function(x){ var gg = x.split('|'); return p.team === gg[0] || p.team === gg[1]; });
  }
  function oGames(){
    if (!PJ) return [];
    var t = {};
    PJ.players.forEach(function(p){ if (p.salary && oMain(p)) t[p.team] = 1; });
    return (PJ.games || []).filter(function(g){ return t[g.home] || t[g.away]; });
  }
  function oToday(){ return !!(PJ && isCur(PJ.date)); }
  function oAssign(pl){
    var order = ['C','PG','SG','SF','PF','G','F','UTIL'], used = {}, res = {}, E = pl.map(function(p){ return oElig(p.pos); });
    function go(k){
      if (k === order.length) return true;
      for (var i = 0; i < pl.length; i++) if (!used[i] && E[i][order[k]]){ used[i] = 1; res[order[k]] = pl[i]; if (go(k + 1)) return true; used[i] = 0; }
      return false;
    }
    return go(0) ? res : null;
  }
  function oSolve(lp, pool, prev, diff, floor){
    var m = {optimize:'dk', opType:'max', constraints:{sal:{max:50000, min:floor}, n:{equal:8}}, variables:{}, ints:{}}, games = {};
    OHALL.forEach(function(h, j){ m.constraints['h' + j] = {min:h.length}; });
    pool.forEach(function(p, i){
      var g = [p.team, p.opp].sort().join('_'), e = oElig(p.pos), v = {dk:p.dk, sal:p.salary, n:1};
      games[g] = 1; v['g_' + g] = 1; v['u' + i] = 1;
      m.constraints['u' + i] = OLOCK[nkey(p.player)] ? {equal:1} : {max:1};
      OHALL.forEach(function(h, j){ for (var q = 0; q < h.length; q++) if (e[h[q]]){ v['h' + j] = 1; break; } });
      prev.forEach(function(L, j){ if (L.keys[nkey(p.player)]) v['L' + j] = 1; });
      m.variables['y' + i] = v; m.ints['y' + i] = 1;
    });
    Object.keys(games).forEach(function(g){ m.constraints['g_' + g] = {max:7}; });
    prev.forEach(function(L, j){ m.constraints['L' + j] = {max:8 - diff}; });
    var r = lp.Solve(m);
    if (!r.feasible) return null;
    var pl = [];
    pool.forEach(function(p, i){ if (r['y' + i] > 0.5) pl.push(p); });
    if (pl.length !== 8) return null;
    var slots = oAssign(pl);
    if (!slots) return null;
    var keys = {}, sal = 0, dk = 0;
    pl.forEach(function(p){ keys[nkey(p.player)] = 1; sal += p.salary; dk += p.dk; });
    return {slots:slots, keys:keys, salary:sal, dk:dk};
  }
  function oPool(){
    if (!PJ) return [];
    return PJ.players.filter(function(p){
      var k = nkey(p.player);
      if (!p.salary || p.dk == null || OEXCL[k] || !oMain(p) || !oPicked(p)) return false;
      if (OLOCK[k]) return true;
      return p.min >= 8;
    });
  }
  function oMsg(t){ $('r4p-omsg').textContent = t || ''; }
  function optBuild(pre){
    pre = typeof pre === 'string' ? pre + ' ' : '';
    if (OBUSY || !PJ) return;
    if (!oToday()){ oMsg('Tonight\u2019s projections are not posted yet.'); return; }
    var n = +$('r4p-on').value, diff = +$('r4p-odiff').value, floor = +$('r4p-ofloor').value;
    var pool = oPool(), locked = pool.filter(function(p){ return OLOCK[nkey(p.player)]; });
    if (n >= 50) return optMass(pre, n, diff, floor, pool, locked);

    var lsal = locked.reduce(function(a, p){ return a + p.salary; }, 0);
    if (locked.length > 8){ oMsg('You have ' + locked.length + ' players locked. A lineup only has 8 spots.'); return; }
    if (lsal > 50000){ oMsg('Your locked players cost ' + money(lsal) + ', which is over the $50,000 cap.'); return; }
    OBUSY = true; OLINES = []; oMsg('Building lineups\u2026'); optLines();
    lpLoad().then(function(lp){
      var i = 0;
      (function step(){
        var L = oSolve(lp, pool, OLINES, diff, floor);
        if (L){ OLINES.push(L); i++; }
        if (L && i < n){ oMsg('Built ' + i + ' of ' + n + ' lineups\u2026'); optLines(); setTimeout(step, 0); return; }
        OBUSY = false;
        if (!OLINES.length) oMsg('No lineup fits these settings. Try fewer locks or a lower salary minimum.');
        else if (OLINES.length < n) oMsg(pre + 'Only ' + OLINES.length + ' of ' + n + ' lineups fit these settings.');
        else oMsg(pre + 'Built ' + n + (n === 1 ? ' lineup.' : ' lineups.'));
        optLines();
      })();
    }).catch(function(){ OBUSY = false; oMsg('The optimizer could not load right now. Please refresh the page in a minute.'); });
  }
  function optMass(pre, n, diff, floor, pool, locked){
    var lsal = locked.reduce(function(a, p){ return a + p.salary; }, 0);
    if (locked.length > 8){ oMsg('You have ' + locked.length + ' players locked. A lineup only has 8 spots.'); return; }
    if (lsal > 50000){ oMsg('Your locked players cost ' + money(lsal) + ', which is over the $50,000 cap.'); return; }
    var minSum = 0;
    Object.keys(OEXP).forEach(function(k){ if (OEXP[k] && OEXP[k].min) minSum += OEXP[k].min; });
    if (minSum > 800){ oMsg('Your player minimums add up to more than 8 players a lineup. Lower some of them.'); return; }
    OBUSY = true; OLINES = []; optLines(); $('r4p-oexp').innerHTML = '';
    oMsg('Building ' + n + ' lineups\u2026');
    var mp = pool.map(function(p){ var o = {}; for (var k in p) o[k] = p[k]; o.key = nkey(p.player); return o; });
    var locks = {}; locked.forEach(function(p){ locks[nkey(p.player)] = 1; });
    var useSim = $('r4p-osrc').value === 'sim';
    var simP = useSim ? fetchFirst(SIMSOURCES, false).catch(function(){ return null; }) : Promise.resolve(null);
    Promise.all([lpLoad(), massLoad(), simP]).then(function(r){
      var lp = r[0], M = r[1], sim = r[2], fromSim = [], simNote = '';
      var opts = {n:n, diff:diff, floor:floor, maxExp:+$('r4p-omax').value, rand:+$('r4p-orand').value, exp:OEXP, locks:locks, seed:20261211};
      if (useSim){
        var sl = sim && sim.date === PJ.date && sim.slates && sim.slates[OSLATE];
        if (!sl) simNote = 'The sim is not posted for tonight\u2019s ' + (OSLATE === 'late' ? otherSlate().toLowerCase() : 'main') + ' slate yet, so these come from our projections.';
        else {
          var byId = {};
          mp.forEach(function(p){ if (p.dkid) byId[String(p.dkid)] = p; });
          fromSim = M.pickSim(sl.lineups, byId, opts);
          if (fromSim.length < n) simNote = fromSim.length + ' came from the sim and the other ' + (n - fromSim.length) + ' from our projections, because the sim ran out of lineups that fit your limits.';
        }
      }
      opts.have = fromSim;
      var go = fromSim.length >= n ? Promise.resolve({lines:fromSim, note:''}) : M.buildAsync(lp, mp, opts, function(i, t){ oMsg('Built ' + i + ' of ' + t + ' lineups\u2026'); });
      return go.then(function(out){
        OBUSY = false; OLINES = out.lines;
        var msg = out.lines.length ? pre + 'Built ' + out.lines.length + ' lineups' + (fromSim.length >= n ? ' from the sim.' : '.') : 'No lineup fits these settings. Try fewer locks, looser limits or a lower salary minimum.';
        if (simNote) msg += ' ' + simNote;
        if (out.note) msg += ' ' + out.note;
        if (OENT && out.lines.length) msg += ' Your entries file has ' + OENT.entries.length + ' entries.';
        oMsg(msg); optLines(); optExp(M);
      });
    }).catch(function(){ OBUSY = false; oMsg('The optimizer could not load right now. Please refresh the page in a minute.'); });
  }
  // After a mass build: how often each player made it, with flags for news that matters.
  function optExp(M){
    var el = $('r4p-oexp');
    if (!el) return;
    if (!OLINES.length || OLINES.length < 50){ el.innerHTML = ''; return; }
    var by = {}, st = oStarted();
    PJ.players.forEach(function(p){ by[nkey(p.player)] = p; });
    var ex = M.exposures(OLINES, by);
    var avg = OLINES.reduce(function(a, L){ return a + L.dk; }, 0) / OLINES.length;
    var sal = OLINES.reduce(function(a, L){ return a + L.salary; }, 0) / OLINES.length;
    var sims = OLINES.filter(function(L){ return L.top1 != null; });
    var simTxt = sims.length ? ' In the sim, these ' + sims.length + ' lineups finish in the top 1% ' + (sims.reduce(function(a, L){ return a + L.top1; }, 0) / sims.length).toFixed(1) + '% of the time on average, where a random field lineup does it 1% of the time.' : '';
    el.innerHTML = '<div class="panel oexp"><h2>Exposure</h2><p class="hint">' + ex.length + ' players used across ' + OLINES.length + ' lineups. The average lineup projects ' + n1(avg) + ' DK points and uses $' + Math.round(sal).toLocaleString('en-US') + '.' + simTxt + ' Q means questionable tonight, so check his news before lock.</p>' +
      '<div class="ox-grid">' + ex.map(function(e){
        var p = by[e.key] || {}, flag = (p.q ? '<span class="role out">Q</span>' : '') + (st[p.team] ? '<span class="role">Started</span>' : '');
        return '<div class="ox-row"><span class="ox-who">' + esc(e.player) + flag + '</span>' + tm(e.team, true) + '<span class="ox-bar"><i style="width:' + Math.round(e.pct) + '%"></i></span><span class="ox-p">' + Math.round(e.pct) + '%</span><span class="ox-n">' + e.n + '</span></div>';
      }).join('') + '</div></div>';
  }
  function optLines(){
    if (OLINES.length < 50 && $('r4p-oexp')) $('r4p-oexp').innerHTML = '';
    if (OLINES.length > 20){
      $('r4p-olines').innerHTML = '<div class="ol-table"><div class="ol-th"><span>#</span>' + OSLOTS.map(function(s){ return '<span>' + s + '</span>'; }).join('') + '<span>Sal</span><span>DK</span><span title="How often the lineup finished in the top 1% in our sim">Top 1%</span></div>' +
        OLINES.map(function(L, i){
          return '<div class="ol-tr"><span class="ol-n">' + (i + 1) + '</span>' + OSLOTS.map(function(s){ var p = L.slots[s];
            return '<span class="ol-c' + (OLOCK[nkey(p.player)] ? ' lk' : '') + (p.q ? ' q' : '') + '" title="' + esc(p.player + ' (' + p.team + ')') + '">' + esc(p.player) + '</span>'; }).join('') +
            '<span class="ol-s">$' + L.salary.toLocaleString('en-US') + '</span><span class="ol-dk">' + n1(L.dk) + '</span><span class="ol-t1">' + (L.top1 != null ? L.top1.toFixed(1) + '%' : '\u2013') + '</span></div>';
        }).join('') + '</div>';
      return;
    }
    $('r4p-olines').innerHTML = OLINES.length ? '<div class="ol-grid">' + OLINES.map(function(L, i){
      return '<div class="ol-card"><div class="ol-top"><span class="ol-n">Lineup ' + (i + 1) + '</span><span class="ol-dk">' + n1(L.dk) + ' DK</span><span class="ol-sal">$' + L.salary.toLocaleString('en-US') + '</span></div>' +
        OSLOTS.map(function(s){
          var p = L.slots[s];
          return '<div class="ol-row' + (OLOCK[nkey(p.player)] ? ' lk" title="Locked' : '') + '"><span class="ol-slot">' + s + '</span><span class="ol-who">' + esc(p.player) + b2bN(p.player, p.team) + '</span>' + tm(p.team, true) + '<span class="ol-s">' + money(p.salary) + '</span><span class="ol-d">' + n1(p.dk) + '</span></div>';
        }).join('') + '</div>';
    }).join('') + '</div>' : '';
  }
  var OHEAT = {};
  // One short line of context for the optimizer row: our projection note first, else his newest news.
  function oCtx(p){
    var t = p.why ? String(p.why) : (p.note ? String(p.note) : '');
    if (!t){
      var L = logFor(p.player);
      if (L.length){
        var x = L[0].t;  // the name is already on the row, so open with "He" instead
        if (x.indexOf(p.player + ' ') === 0) x = 'He ' + x.slice(p.player.length + 1);
        t = logDay(L[0].d) + ': ' + x;
      }
    }
    if (t.length > 140) t = t.slice(0, 137).replace(/\s+\S*$/, '') + '\u2026';
    return t ? '<div class="op-ctx">' + esc(t) + '</div>' : '';
  }
  var ODIR = {min:1, ou:1, sal:-1, dk:1, val:1};
  function heat(k, v){
    var r = OHEAT[k];
    if (v == null || isNaN(v) || !r || r.length < 3) return '';
    if (k === 'own'){
      // Own% is not good or bad by itself: it keeps the old orange (high) / blue (low) shading.
      var lo = Math.min.apply(null, r), hi = Math.max.apply(null, r);
      if (!(hi > lo)) return '';
      var t = (v - lo) / (hi - lo), hot = t >= 0.5, a = Math.abs(t - 0.5) * 2;
      return ' style="background:rgba(' + (hot ? '228,87,46' : '29,53,87') + ',' + (0.04 + 0.2 * a).toFixed(3) + ')"';
    }
    var st = gHeat(r, v, ODIR[k]);
    return st ? ' style="' + st + '"' : '';
  }
  function optPool(){
    if (!PJ || !$('r4p-opool')) return;
    if (!oToday()){ $('r4p-osub').textContent = 'Tonight\u2019s projections are not posted yet. Please check back closer to the first game.'; $('r4p-opool').innerHTML = ''; return; }
    var st = oStarted(), q = $('r4p-oq').value.trim().toLowerCase();
    var og = oGames();
    Object.keys(OGSEL).forEach(function(x){ if (!og.some(function(g){ return g.away + '|' + g.home === x; })) delete OGSEL[x]; });
    var ogEl = $('r4p-ogames');
    if (ogEl){
      var nog = Object.keys(OGSEL).length;
      ogEl.innerHTML = '<div class="games">' + og.map(function(g){ var key = g.away + '|' + g.home;
        return '<div class="gm gm-pick' + (OGSEL[key] ? ' off' : '') + '" data-og="' + key + '" role="button" tabindex="0" title="' + (OGSEL[key] ? 'Click to put this game back' : 'Click to take this game out') + '"><div class="gm-t">' + tm(g.away, true) + b2bTag(g.away) + ' <span class="gm-at">at</span> ' + tm(g.home, true) + b2bTag(g.home) + '<span class="gm-time">' + (OGSEL[key] ? 'Out' : esc(gameTime(g.time))) + '</span></div><div class="gm-l">Total ' + n1(g.ou) + '</div></div>'; }).join('') + '</div>' +
        '<p class="count">' + (nog ? 'Building from ' + (og.length - nog) + ' of ' + og.length + ' games \u00b7 <a href="#" data-ogclr="1">Use all games</a>' : 'Building from all ' + og.length + ' games. Click a game to take it out.') + '</p>';
    }
    var hasLate = PJ.players.some(function(p){ return p.slate === 'late' && p.dkid; });
    var ss = $('r4p-oslate');
    if (ss){
      ss.hidden = !hasLate;
      if (hasLate){
        var nm = (PJ.games || []).filter(function(g){ return g.slate === 'main'; }).length, nl = (PJ.games || []).filter(function(g){ return g.slate === 'late'; }).length;
        ss.innerHTML = '<option value="main">Main slate (' + nm + ' games)</option><option value="late">' + otherSlate() + ' slate (' + nl + ' games)</option>';
        ss.value = OSLATE;
      } else OSLATE = 'main';
    }
    $('r4p-osub').textContent = 'We watch ball. We know ball. Build DraftKings ' + (OSLATE === 'late' ? otherSlate().toLowerCase() + '-slate' : 'main-slate') + ' lineups from our projections for ' + og.length + (og.length === 1 ? ' game' : ' games') + ' tonight \u00b7 updated ' + PJ.updated + '.';
    var list = PJ.players.filter(function(p){
      if (!p.salary || !oMain(p) || !oPicked(p)) return false;
      return !q || (p.player + ' ' + p.team + ' ' + (NAMES[p.team] || '')).toLowerCase().indexOf(q) > -1;
    });
    $('r4p-opool').className = oMassMode() ? 'mass' : '';
    $('r4p-omass').hidden = !oMassMode();
    $('r4p-opool').innerHTML = oTable(list, st);
  }
  // 12/12: the pool is drawn like the Projections table (same columns, colors, sorting and
  // note rows), with the optimizer's controls at the end of each row.
  var OCOLS = [
    ['player','Player','t'], ['pos','Pos','p'], ['salary','Sal','n'], ['team','Team','t'], ['opp','Opp','t'],
    ['ou','O/U','n'], ['spread','Spread','s'], ['dk','DK','n'], ['value','Val','n'], ['own','Own%','n'], ['min','Min','n'], ['usg','Usg','n']
  ];
  var OSORT = {key:'dk', dir:-1};
  function oSetSort(k){
    if (OSORT.key === k) OSORT.dir = -OSORT.dir;
    else { var typ = ''; OCOLS.forEach(function(c){ if (c[0] === k) typ = c[2]; }); OSORT = {key:k, dir:(typ === 't' || typ === 'p' || typ === 's') ? 1 : -1}; }
    optPool();
  }
  function oBtns(p, k, lk, ex){
    return '<button class="ob' + (lk ? ' on' : '') + '" data-lock="' + esc(p.player) + '" type="button" aria-pressed="' + lk + '">' + (lk ? 'Locked' : 'Lock') + '</button>' +
      '<button class="ob x' + (ex ? ' on' : '') + '" data-excl="' + esc(p.player) + '" type="button" aria-pressed="' + ex + '">' + (ex ? 'Out' : 'Take out') + '</button>';
  }
  function oExpIn(p, k){
    return '<input aria-label="Minimum percent for ' + esc(p.player) + '" class="oe" data-emin="' + esc(p.player) + '" inputmode="numeric" placeholder="Min" value="' + ((OEXP[k] && OEXP[k].min) || '') + '"/>' +
      '<input aria-label="Maximum percent for ' + esc(p.player) + '" class="oe" data-emax="' + esc(p.player) + '" inputmode="numeric" placeholder="Max" value="' + ((OEXP[k] && OEXP[k].max != null) ? OEXP[k].max : '') + '"/>';
  }
  function oTable(list, st){
    var k0 = OSORT.key, dir = OSORT.dir, mass = oMassMode();
    list = list.slice().sort(function(a, b){
      var x = sortVal(a, k0), y = sortVal(b, k0);
      if (x == null && y == null) return b.dk - a.dk;
      if (x == null) return 1;
      if (y == null) return -1;
      if (typeof x === 'string') return dir * x.localeCompare(y) || (b.dk - a.dk);
      return dir * (x - y) || (b.dk - a.dk);
    });
    var arrow = function(c){ return c === k0 ? (dir > 0 ? ' \u25b2' : ' \u25bc') : ''; };
    var ncol = OCOLS.length + (mass ? 2 : 1);
    var th = OCOLS.map(function(c){
      return '<th class="c-' + c[0] + (c[0] === k0 ? ' on' : '') + '" data-k="' + c[0] + '" scope="col" tabindex="0" aria-sort="' + (c[0] === k0 ? (dir > 0 ? 'ascending' : 'descending') : 'none') + '">' + c[1] + arrow(c[0]) + '</th>';
    }).join('') + (mass ? '<th class="c-exp" scope="col">Min% / Max%</th>' : '') + '<th class="c-ctl" scope="col"></th>';
    var rows = list.map(function(p){
      var k = nkey(p.player), lk = !!OLOCK[k], ex = !!OEXCL[k];
      var bits = noteBits(p.player), has = bits.length > 0 || glRows(p.player).length > 0, open = has && NOPEN[k];
      var tags = b2bTag(p.team) + (p.start ? '<span class="role starter">Starter</span>' : '') + (p.q ? '<span class="role out">Q</span>' : '') + (st[p.team] ? '<span class="role">Started</span>' : '') + nbtn(p.player, has);
      var tds = OCOLS.map(function(c){
        var key = c[0];
        if (key === 'player') return '<td class="c-player"><span class="pj-name' + (has ? ' has' : '') + '" data-n="' + esc(p.player) + '">' + esc(p.player) + '</span>' + tags + '</td>';
        if (key === 'team') return '<td class="c-team">' + tm(p.team, true) + '</td>';
        if (key === 'opp') return '<td class="c-opp">' + (p.opp ? tm(p.opp, true) + b2bTag(p.opp) : '') + '</td>';
        if (key === 'pos') return '<td class="c-pos">' + esc(p.pos) + '</td>';
        var css = heatCss(key, p[key]);
        return '<td class="c-' + key + '"' + (css ? ' style="' + css + '"' : '') + '>' + fmt(p, key) + '</td>';
      }).join('') + (mass ? '<td class="c-exp">' + oExpIn(p, k) + '</td>' : '') + '<td class="c-ctl">' + oBtns(p, k, lk, ex) + '</td>';
      return '<tr class="' + (lk ? 'lk' : '') + (ex ? ' ex' : '') + (open ? ' nt-open' : '') + '">' + tds + '</tr>' + (open ? '<tr class="pj-notes"><td colspan="' + ncol + '">' + noteHtml(bits, p.player) + '</td></tr>' : '');
    }).join('') || '<tr><td colspan="' + ncol + '">No players match.</td></tr>';
    var cards = list.map(function(p){
      var k = nkey(p.player), lk = !!OLOCK[k], ex = !!OEXCL[k];
      var bits = noteBits(p.player), has = bits.length > 0 || glRows(p.player).length > 0, open = has && NOPEN[k];
      var tags = b2bTag(p.team) + (p.start ? '<span class="role starter">Starter</span>' : '') + (p.q ? '<span class="role out">Questionable</span>' : '') + (st[p.team] ? '<span class="role">Started</span>' : '') + nbtn(p.player, has);
      var box = function(key, lbl){ var css = heatCss(key, p[key]); return '<div class="pjc-n"' + (css ? ' style="' + css + '"' : '') + '><span>' + lbl + '</span>' + fmt(p, key) + '</div>'; };
      return '<div class="pjc' + (lk ? ' lk' : '') + (ex ? ' ex' : '') + '"><div class="pjc-who"><span class="pj-name' + (has ? ' has' : '') + '" data-n="' + esc(p.player) + '">' + esc(p.player) + '</span> <span class="pk-pos">' + esc(p.pos) + '</span>' + tags + '</div>' +
        '<div class="pjc-game">' + tm(p.team, true) + ' vs ' + (p.opp ? tm(p.opp, true) + b2bTag(p.opp) : '') + ' \u00b7 O/U ' + fmt(p, 'ou') + ' \u00b7 Spread ' + fmt(p, 'spread') + '</div>' +
        '<div class="pjc-nums">' + box('salary', 'Sal') + box('dk', 'DK') + box('value', 'Val') + box('own', 'Own%') + box('min', 'Min') + box('usg', 'Usg') + '</div>' +
        '<div class="pjc-ctl">' + (mass ? '<span class="pjc-exp">' + oExpIn(p, k) + '</span>' : '') + oBtns(p, k, lk, ex) + '</div>' +
        (open ? noteHtml(bits, p.player) : '') + '</div>';
    }).join('') || '<div class="pjc"><p class="pj-note">No players match.</p></div>';
    return '<div class="pjt-wrap"><table class="pjt opt"><thead><tr>' + th + '</tr></thead><tbody>' + rows + '</tbody></table></div><div class="pjc-list">' + cards + '</div>';
  }
  document.addEventListener('click', function(e){
    var t = e.target.closest ? e.target.closest('#r4p-opool .pjt th[data-k]') : null;
    if (t) oSetSort(t.getAttribute('data-k'));
  });
  document.addEventListener('keydown', function(e){
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var t = e.target.closest ? e.target.closest('#r4p-opool .pjt th[data-k]') : null;
    if (t){ e.preventDefault(); oSetSort(t.getAttribute('data-k')); }
  });
  function optStars(){
    if (OSLATE === 'late'){ oMsg('Stars & Scrubs covers the main slate only. Switch to the main slate to start from it.'); return; }
    if (!SS || !oToday() || SS.date !== PJ.date){ oMsg('Tonight\u2019s Stars & Scrubs are not posted yet.'); return; }
    var st = oStarted(), have = {};
    PJ.players.forEach(function(p){ if (p.salary && oMain(p)) have[nkey(p.player)] = p; });
    function pick(arr){ return (arr || []).filter(function(p){ var x = have[nkey(p.player)]; return x && !x.q && !OEXCL[nkey(p.player)]; }).slice(0, 2); }
    OLOCK = {};
    var chosen = pick(SS.stars).concat(pick(SS.scrubs));
    if (!chosen.length){ optBuild(); return; }
    chosen.forEach(function(p){ OLOCK[nkey(p.player)] = 1; });
    optPool();
    optBuild('Locked ' + chosen.map(function(p){ return p.player; }).join(', ') + ' from Stars & Scrubs.');
  }
  function optCsv(){
    if (!OLINES.length){ oMsg('Build lineups first, then download them.'); return; }
    var miss = false;
    var rows = OLINES.map(function(L){ return OSLOTS.map(function(s){ var id = L.slots[s].dkid; if (!id) miss = true; return id || ''; }).join(','); });
    if (miss){ oMsg('DraftKings player IDs are missing for tonight, so the download is not available yet.'); return; }
    if (OENT && window.R4PMASS){
      var f = window.R4PMASS.fillEntries(OENT, OLINES);
      if (f.missing.length > 2){ oMsg('Your entries file is for a different slate: ' + f.missing.slice(0, 3).join(', ') + ' and others are not in it. Download the file for tonight\u2019s ' + (OSLATE === 'late' ? otherSlate().toLowerCase() : 'main') + ' slate and load it again.'); return; }
      var b = document.createElement('a');
      b.href = URL.createObjectURL(new Blob([f.csv], {type:'text/csv'}));
      b.download = 'DKEntries-nbadfs-' + PJ.date + '.csv';
      document.body.appendChild(b); b.click();
      setTimeout(function(){ URL.revokeObjectURL(b.href); b.remove(); }, 500);
      oMsg('Filled ' + f.filled + (f.filled === 1 ? ' entry' : ' entries') + ' with your lineups.' + (f.extra ? ' ' + f.extra + ' more ' + (f.extra === 1 ? 'entry was' : 'entries were') + ' left as they were, so build more lineups to fill them.' : '') + (f.missing.length ? ' Not on their list: ' + f.missing.join(', ') + '.' : '') + ' On DraftKings, go to Lineups, then Edit Entries, and upload this file.');
      return;
    }
    var csv = OSLOTS.join(',') + '\n' + rows.join('\n') + '\n';
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], {type:'text/csv'}));
    a.download = 'nbadfs-lineups-' + PJ.date + (OSLATE === 'late' ? '-late' : '') + '.csv';
    document.body.appendChild(a); a.click();
    setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 500);
    oMsg('Downloaded ' + OLINES.length + (OLINES.length === 1 ? ' lineup.' : ' lineups.') + ' On DraftKings, open your contest and use Upload Lineups.');
  }
  document.addEventListener('click', function(e){
    if (!e.target.closest) return;
    var b = e.target.closest('[data-lock]'), x = e.target.closest('[data-excl]');
    if (b){ var k = nkey(b.getAttribute('data-lock')); OLOCK[k] = !OLOCK[k]; if (OLOCK[k]) OEXCL[k] = false; optPool(); }
    else if (x){ var k2 = nkey(x.getAttribute('data-excl')); OEXCL[k2] = !OEXCL[k2]; if (OEXCL[k2]) OLOCK[k2] = false; optPool(); }
  });

  // Games tab: who was on the court, when, and what he did with it.
  var GIDX = null, GDAY = {}, GSEL = null;
  function gUrls(f){ return GBASE.map(function(b){ return b + f; }); }
  function gClock(t, end, isEnd){
    var q, left;
    if (isEnd && t > 0 && ((t <= 2880 && t % 720 === 0) || (t > 2880 && (t - 2880) % 300 === 0))) t = t - 0.001;
    if (t < 2880){ q = Math.min(4, Math.floor(t / 720) + 1); left = q * 720 - t; }
    else { var o = Math.min(Math.floor((t - 2880) / 300) + 1, Math.max(1, Math.round((end - 2880) / 300))); q = 4 + o; left = 2880 + o * 300 - t; }
    left = Math.max(0, Math.round(left));
    var m = Math.floor(left / 60), sx = left % 60;
    if (sx === 60){ m++; sx = 0; }
    return (q <= 4 ? 'Q' + q : (q === 5 ? 'OT' : 'OT' + (q - 4))) + ' ' + m + ':' + (sx < 10 ? '0' : '') + sx;
  }
  function gDate(d){ var x = new Date(d + 'T12:00:00'); return isNaN(x) ? d : x.toLocaleDateString('en-US', {weekday:'short', month:'numeric', day:'numeric'}); }
  function gMatches(){
    var dv = $('r4p-gdate').value, tv = $('r4p-gteam').value, out = [];
    (GIDX || []).forEach(function(d){
      if (dv && d.date !== dv) return;
      d.games.forEach(function(g){ if (!tv || g.away === tv || g.home === tv) out.push({date:d.date, g:g}); });
    });
    return out;
  }
  function gList(){
    if (!GIDX) return;
    var list = gMatches();
    if (!list.length){ $('r4p-glist').innerHTML = '<p class="sub">No games match.</p>'; $('r4p-gview').innerHTML = ''; return; }
    if (!GSEL || !list.some(function(x){ return x.g.id === GSEL.id; })) GSEL = {id:list[0].g.id, date:list[0].date};
    $('r4p-glist').innerHTML = list.length > 1 ? list.map(function(x){
      var g = x.g;
      return '<button class="gt-chip' + (g.id === GSEL.id ? ' on' : '') + '" type="button" data-gid="' + esc(g.id) + '" data-gd="' + esc(x.date) + '">' +
        ($('r4p-gdate').value ? '' : '<span class="gt-cd">' + esc(gDate(x.date)) + '</span>') + esc(g.away) + b2bTag(g.away, x.date) + ' ' + g.final[0] + ' at ' + esc(g.home) + b2bTag(g.home, x.date) + ' ' + g.final[1] + '</button>';
    }).join('') : '';
    gLoad(GSEL.date);
  }
  function gLoad(day){
    if (GDAY[day]){ gRender(); return; }
    $('r4p-gview').innerHTML = '<p class="sub">Loading the game\u2026</p>';
    fetchFirst(gUrls(day + '.json'), false).then(function(d){ GDAY[day] = d; gRender(); })
      .catch(function(){ $('r4p-gview').innerHTML = '<p class="sub">This game could not load right now. Please try again in a minute.</p>'; });
  }
  function gRender(){
    var G = (GDAY[GSEL.date] || []).filter(function(g){ return g.id === GSEL.id; })[0];
    if (!G){ $('r4p-gview').innerHTML = ''; return; }
    var END = G.end, per = Math.max(4, G.periods || 4);
    function pct(t){ return (t / END * 100).toFixed(3) + '%'; }
    var lines = [];
    for (var q = 1; q < per; q++){ lines.push(q <= 3 ? q * 720 : 2880 + (q - 4) * 300); }
    var labels = [];
    for (var q2 = 1; q2 <= per; q2++){ var a0 = q2 <= 4 ? (q2 - 1) * 720 : 2880 + (q2 - 5) * 300, a1 = q2 <= 4 ? q2 * 720 : a0 + 300; labels.push('<span style="left:' + pct(a0) + ';width:' + ((a1 - a0) / END * 100).toFixed(3) + '%">' + (q2 <= 4 ? 'Q' + q2 : (q2 === 5 ? 'OT' : 'OT' + (q2 - 4))) + '</span>'); }
    var grid = lines.map(function(t){ return '<i style="left:' + pct(t) + '"></i>'; }).join('');
    var W = 1000, H = 70, mx = Math.max(10, Math.max.apply(null, G.margin.map(function(x){ return Math.abs(x[1]); })));
    var pts = [], prev = 0;
    G.margin.forEach(function(x){ var X = (x[0] / END * W).toFixed(1); pts.push('L' + X + ',' + (H / 2 - prev / mx * (H / 2 - 4)).toFixed(1)); pts.push('L' + X + ',' + (H / 2 - x[1] / mx * (H / 2 - 4)).toFixed(1)); prev = x[1]; });
    var path = 'M0,' + H / 2 + ' ' + pts.join(' ') + ' L' + W + ',' + (H / 2 - prev / mx * (H / 2 - 4)).toFixed(1) + ' L' + W + ',' + H / 2 + ' Z';
    var hc = TEAMC[G.home] || '#5d6370', ac = TEAMC[G.away] || '#5d6370';
    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true"><defs><clipPath id="gu"><rect x="0" y="0" width="' + W + '" height="' + H / 2 + '"/></clipPath><clipPath id="gd"><rect x="0" y="' + H / 2 + '" width="' + W + '" height="' + H / 2 + '"/></clipPath></defs>' +
      '<path d="' + path + '" fill="' + hc + '" opacity=".6" clip-path="url(#gu)"/><path d="' + path + '" fill="' + ac + '" opacity=".6" clip-path="url(#gd)"/>' +
      '<line x1="0" x2="' + W + '" y1="' + H / 2 + '" y2="' + H / 2 + '" stroke="#9aa1ad" stroke-width="1"/>' +
      lines.map(function(t){ var X = (t / END * W).toFixed(1); return '<line x1="' + X + '" x2="' + X + '" y1="0" y2="' + H + '" stroke="#d6dae1"/>'; }).join('') + '</svg>';
    var gb = (G.garbage || []).map(function(x){ return '<div class="gt-gb" style="left:' + pct(x[0]) + ';width:' + ((x[1] - x[0]) / END * 100).toFixed(3) + '%"></div>'; }).join('');
    function teamBox(ab){
      var c = TEAMC[ab] || '#5d6370', fg = LIGHT[ab] ? '#15171c' : '#ffffff';
      var ps = G.players.filter(function(p){ return p.team === ab; }).sort(function(a, b){ return (b.start - a.start) || (b.min - a.min); });
      var rows = ps.map(function(p){
        var segs = p.stints.map(function(s){
          var mn = ((s[1] - s[0]) / 60).toFixed(1), dk = s[2].toFixed(1);
          return '<div class="gt-seg" style="left:' + pct(s[0]) + ';width:' + ((s[1] - s[0]) / END * 100).toFixed(3) + '%;background:' + c + ';color:' + fg + '" data-a="' + mn + ' min \u00b7 ' + dk + ' DK" data-b="' + mn + ' \u00b7 ' + dk + '" title="' + esc(gClock(s[0], END) + ' to ' + gClock(s[1], END, true) + ': ' + mn + ' min, ' + dk + ' DK') + '"></div>';
        }).join('');
        return '<div class="gt-row"><div class="gt-n">' + esc(p.player) + (p.start ? '<small>START</small>' : '') + '</div><div class="gt-v">' + n1(p.min) + '</div><div class="gt-v dk">' + n1(p.dk) + '</div><div class="gt-track">' + grid + gb + segs + '</div></div>';
      }).join('');
      var ph = ps.map(function(p){
        return '<div class="gp"><div class="gp-top"><span>' + esc(p.player) + (p.start ? ' <small>START</small>' : '') + '</span><span>' + n1(p.min) + ' min \u00b7 <b>' + n1(p.dk) + ' DK</b></span></div><div class="gp-s">' + p.stints.map(function(s){
          var c0 = gClock(s[0], END), c1 = gClock(s[1], END, true), same = c0.split(' ')[0] === c1.split(' ')[0];
          var gm = (G.garbage || []).some(function(x){ return s[1] > x[0] && s[0] < x[1]; });
          return '<span' + (gm ? ' class="g"' : '') + '>' + esc(c0 + ' to ' + (same ? c1.split(' ')[1] : c1)) + ' \u00b7 ' + ((s[1] - s[0]) / 60).toFixed(1) + ' min \u00b7 ' + s[2].toFixed(1) + ' DK</span>';
        }).join('') + '</div></div>';
      }).join('');
      return '<div class="gt"><h3>' + tm(ab, true) + ' ' + esc(NAMES[ab] || ab) + b2bTag(ab, GSEL.date) + '</h3>' +
        '<div class="gt-row hd"><div>Player</div><div class="r">Min</div><div class="r">DK</div><div class="gt-q">' + labels.join('') + '</div></div>' + rows +
        '<div class="gt-ph">' + ph + '</div></div>';
    }
    $('r4p-gview').innerHTML = '<p class="gt-cap">' + esc(G.caption) + '</p>' +
      '<div class="gt gt-mwrap"><h3>Score margin \u00b7 ' + esc(gDate(GSEL.date)) + ' \u00b7 ' + tm(G.away, true) + b2bTag(G.away, GSEL.date) + ' ' + G.final[0] + ' at ' + tm(G.home, true) + b2bTag(G.home, GSEL.date) + ' ' + G.final[1] + '</h3><div class="gt-m" id="r4p-gm">' + svg + '<div class="gt-hl" hidden="hidden"></div><div class="gt-tip" hidden="hidden"></div></div>' +
      '</div><p class="gt-legend">Above the line: ' + esc(NAMES[G.home] || G.home) + ' ahead. Below the line: ' + esc(NAMES[G.away] || G.away) + ' ahead. The score chart stays at the top while you scroll. Move along it, or tap it, to see the time and score.</p>' +
      teamBox(G.away) + teamBox(G.home);
    gFit();
    gHover(G);
    gStick();
  }
  function gHover(G){
    var box = $('r4p-gm'); if (!box || !G.score) return;
    var hl = box.querySelector('.gt-hl'), tip = box.querySelector('.gt-tip'), END = G.end;
    function at(clientX){
      var r = box.getBoundingClientRect(), x = Math.max(0, Math.min(r.width, clientX - r.left)), t = x / r.width * END, sc = G.score[0];
      for (var i = 0; i < G.score.length && G.score[i][0] <= t; i++) sc = G.score[i];
      var a = sc[1], h = sc[2], d = h - a;
      var lead = d === 0 ? 'Tied' : (d > 0 ? G.home + ' by ' + d : G.away + ' by ' + (-d));
      tip.innerHTML = '<b>' + esc(gClock(t, END, true)) + '</b> \u00b7 ' + esc(G.away) + ' ' + a + ', ' + esc(G.home) + ' ' + h + ' \u00b7 ' + esc(lead);
      hl.hidden = false; tip.hidden = false;
      hl.style.left = x + 'px';
      var w = tip.offsetWidth, left = Math.max(0, Math.min(r.width - w, x - w / 2));
      tip.style.left = left + 'px';
    }
    box.addEventListener('mousemove', function(e){ at(e.clientX); });
    var touched = 0;
    box.addEventListener('mouseleave', function(){ if (Date.now() - touched > 1500){ hl.hidden = true; tip.hidden = true; } });
    box.addEventListener('click', function(e){ at(e.clientX); });
    box.addEventListener('touchstart', function(e){ touched = Date.now(); if (e.touches[0]) at(e.touches[0].clientX); }, {passive:true});
    box.addEventListener('touchmove', function(e){ touched = Date.now(); if (e.touches[0]) at(e.touches[0].clientX); }, {passive:true});
  }
  function gStick(){
    var t = document.querySelector('.tabs');
    var h = t ? t.getBoundingClientRect().height : 0;
    document.documentElement.style.setProperty('--gt-top', Math.round(h) + 'px');
  }
  window.addEventListener('resize', gStick);
  function gFit(){
    var sg = document.querySelectorAll('#r4p-gview .gt-seg');
    for (var k = 0; k < sg.length; k++){
      var e = sg[k];
      e.textContent = e.getAttribute('data-a');
      if (e.scrollWidth > e.clientWidth){ e.textContent = e.getAttribute('data-b'); if (e.scrollWidth > e.clientWidth) e.textContent = ''; }
    }
  }
  window.addEventListener('resize', function(){ if (!$('v-games').hidden) gFit(); });
  document.addEventListener('click', function(e){
    var c = e.target.closest ? e.target.closest('.gt-chip') : null;
    if (!c) return;
    GSEL = {id:c.getAttribute('data-gid'), date:c.getAttribute('data-gd')};
    gList();
  });

  // Who benefits when he sits: take players off the court, see every teammate's DK per minute.
  var WYI = null, WYT = {}, WOFF = {};
  function wyUrls(f){ return GBASE.map(function(b){ return b.replace('/games/', '/wowy/') + f; }); }
  function wyTeam(){
    var t = $('r4p-wyteam').value;
    WOFF = {};
    if (WYT[t]){ wyChips(); return; }
    $('r4p-wychips').innerHTML = ''; $('r4p-wybox').innerHTML = '<p class="sub">Loading\u2026</p>';
    fetchFirst(wyUrls(t + '.json'), false).then(function(d){ WYT[t] = d; if ($('r4p-wyteam').value === t) wyChips(); })
      .catch(function(){ $('r4p-wybox').innerHTML = '<p class="sub">These splits could not load right now. Please try again in a minute.</p>'; });
  }
  function wyTotals(d){
    var tot = {};
    d.games.forEach(function(g){ Object.keys(g.players).forEach(function(n){ var p = g.players[n]; tot[n] = (tot[n] || 0) + p.st.reduce(function(a, s){ return a + s[1] - s[0]; }, 0) / 60; }); });
    return tot;
  }
  function wyChips(){
    var d = WYT[$('r4p-wyteam').value]; if (!d) return;
    var tot = wyTotals(d), names = Object.keys(tot).sort(function(a, b){ return tot[b] - tot[a]; });
    $('r4p-wychips').innerHTML = names.map(function(n){
      var on = !!WOFF[n];
      return '<button class="wy-chip' + (on ? ' on' : '') + '" type="button" data-off="' + esc(n) + '" aria-pressed="' + on + '">' + esc(n) + '</button>';
    }).join('');
    wyRender();
  }
  function wyRender(){
    var d = WYT[$('r4p-wyteam').value]; if (!d) return;
    var off = Object.keys(WOFF).filter(function(n){ return WOFF[n]; });
    if (!off.length){ $('r4p-wybox').innerHTML = '<p class="sub">Click one or more players above to take them off the court.</p>'; return; }
    function anyOn(g, t){ for (var k = 0; k < off.length; k++){ var p = g.players[off[k]]; if (p && p.st.some(function(s){ return s[0] <= t && t <= s[1]; })) return true; } return false; }
    function offIntervals(g){
      // stretches of the game where at least one chosen player is on the court
      var iv = []; off.forEach(function(n){ var p = g.players[n]; if (p) iv = iv.concat(p.st.map(function(s){ return [s[0], s[1]]; })); });
      iv.sort(function(a, b){ return a[0] - b[0]; });
      var m = []; iv.forEach(function(x){ if (m.length && x[0] <= m[m.length - 1][1]) m[m.length - 1][1] = Math.max(m[m.length - 1][1], x[1]); else m.push(x); });
      return m;
    }
    var acc = {};
    d.games.forEach(function(g){
      var onIv = offIntervals(g);
      Object.keys(g.players).forEach(function(n){
        if (WOFF[n]) return;
        var p = g.players[n], a = acc[n] || (acc[n] = {mOn:0, dOn:0, mOff:0, dOff:0});
        p.st.forEach(function(s){
          var len = s[1] - s[0], ov = 0;
          onIv.forEach(function(x){ ov += Math.max(0, Math.min(s[1], x[1]) - Math.max(s[0], x[0])); });
          a.mOn += ov / 60; a.mOff += (len - ov) / 60;
        });
        p.ev.forEach(function(e){ if (anyOn(g, e[0])) a.dOn += e[1]; else a.dOff += e[1]; });
      });
    });
    var who = off.length === 1 ? off[0] : (off.length === 2 ? off.join(' and ') : off.slice(0, -1).join(', ') + ' and ' + off[off.length - 1]);
    var onLbl = off.length === 1 ? 'With him on' : 'With any of them on', offLbl = off.length === 1 ? 'With him off' : 'With all of them off';
    var rows = Object.keys(acc).map(function(n){ var a = acc[n]; return {n:n, a:a, on:a.mOn > 0 ? a.dOn / a.mOn : null, of:a.mOff > 0 ? a.dOff / a.mOff : null}; })
      .filter(function(x){ return x.a.mOff > 0; })
      .map(function(x){ x.small = x.a.mOn < 10 || x.a.mOff < 10; x.d = (x.on != null && x.of != null) ? x.of - x.on : null; return x; })
      .sort(function(x, y){ return (x.small - y.small) || ((y.d == null ? -99 : y.d) - (x.d == null ? -99 : x.d)); });
    $('r4p-wybox').innerHTML = '<p class="wy-all">How each teammate scores with <b>' + esc(who) + '</b> off the court, in DraftKings points per minute. Green means he scores more without ' + (off.length === 1 ? 'him' : 'them') + '.</p>' +
      '<div class="wy-t"><div class="wy-r wy-h"><span>Teammate</span><span>' + onLbl + '</span><span>' + offLbl + '</span><span>Diff</span></div>' +
      (rows.map(function(x){
        var dc = x.d == null || x.small ? '' : (x.d >= 0.15 ? ' up' : (x.d <= -0.15 ? ' down' : ''));
        return '<div class="wy-r' + (x.small ? ' small' : '') + '"><span class="wy-m">' + esc(x.n) + (x.small ? ' <small>small sample</small>' : '') + '</span>' +
          '<span><b>' + (x.on == null ? '\u2013' : x.on.toFixed(2)) + '</b> in ' + n1(x.a.mOn) + ' min</span>' +
          '<span><b>' + (x.of == null ? '\u2013' : x.of.toFixed(2)) + '</b> in ' + n1(x.a.mOff) + ' min</span>' +
          '<span class="wy-d' + dc + '">' + (x.d == null ? '\u2013' : (x.d > 0 ? '+' : x.d < 0 ? '\u2212' : '') + Math.abs(x.d).toFixed(2)) + '</span></div>';
      }).join('') || '<div class="wy-r"><span>No teammate has played without ' + esc(who) + ' yet.</span></div>') + '</div>';
  }
  document.addEventListener('click', function(e){
    var c = e.target.closest ? e.target.closest('.wy-chip') : null;
    if (!c) return;
    var n = c.getAttribute('data-off'); WOFF[n] = !WOFF[n];
    c.classList.toggle('on', !!WOFF[n]); c.setAttribute('aria-pressed', !!WOFF[n]);
    wyRender();
  });

  var SS = null;
  function starsRender(){
    if (!SS) return;
    if (!isCur(SS.date) && !(PJ && SS.date === PJ.date)){ $('r4p-ssub').textContent = 'Tonight\u2019s stars and scrubs are not posted yet. Please check back soon.'; $('r4p-starsbox').innerHTML = ''; return; }
    $('r4p-ssub').textContent = 'We watch ball. We know ball. Updated ' + (SS.updated || '') + '. ' + (SS.guide || '');
    function card(p){
      var tags = (p['new'] ? '<span class="tn">New today</span>' : '') + b2bTag(p.team) + (p.start ? '<span class="role starter">Starter</span>' : '') + (p.q ? '<span class="role out">Questionable</span>' : '');
      var box = function(key, lbl){ var st = PJ ? heatCss(key, p[key]) : ''; return '<div class="ssc-n"' + (st ? ' style="' + st + '"' : '') + '><span>' + lbl + '</span>' + fmt(p, key) + '</div>'; };
      return '<div class="ssc"><div class="ssc-top"><div class="ssc-who"><span class="ssc-name">' + esc(p.player) + '</span> <span class="pk-pos">' + esc(p.pos) + '</span>' + tags + '</div><div class="ssc-sal">' + money(p.salary) + '</div></div>' +
        '<div class="ssc-game">' + tm(p.team, true) + ' vs ' + (p.opp ? tm(p.opp, true) + b2bTag(p.opp) : '') + ' \u00b7 O/U ' + fmt(p, 'ou') + ' \u00b7 Spread ' + fmt(p, 'spread') + '</div>' +
        '<div class="ssc-nums">' + box('min', 'Min') + box('dk', 'DK') + box('value', 'Val') + box('usg', 'Usg') + '</div>' +
        '<div class="ssc-line">' + [['pts','pts'],['reb','reb'],['ast','ast'],['stl','stl'],['blk','blk'],['to','to']].map(function(x){ return '<b>' + n1(p[x[0]]) + '</b> ' + x[1]; }).join(' \u00b7 ') + '</div>' +
        (p.why ? '<p class="ssc-why"><b>Why:</b> ' + esc(p.why) + '</p>' : '') +
        (function(){ var kept = []; return logFor(p.player).filter(function(e){ if ((p.why && samey(p.why, e.t)) || kept.some(function(k){ return samey(k, e.t) || samey(e.t, k); })) return false; kept.push(e.t); return true; }); })().slice(0, 1).map(function(e){ return '<p class="ssc-why"><b>' + esc(logDay(e.d)) + ':</b> ' + esc(e.t) + '</p>'; }).join('') + '</div>';
    }
    $('r4p-starsbox').innerHTML =
      '<div class="panel ss-panel stars"><h2>Stars</h2><p class="hint">The high-salary locks for tonight, $8,000 and up.</p><div class="ssc-grid">' + (SS.stars || []).map(card).join('') + '</div></div>' +
      '<div class="panel ss-panel scrubs"><h2>Scrubs</h2><p class="hint">Cheap value that popped up today, $4,500 and under. Every scrub has a reason.</p><div class="ssc-grid">' + ((SS.scrubs || []).map(card).join('') || '<p class="sub">No scrubs with a real reason yet today.</p>') + '</div></div>';
  }

  // ---- Live scoring tab: live box scores straight from ESPN in the visitor's browser.
  var LV_ESPN = 'https://site.api.espn.com/apis/site/v2/sports/basketball/nba/', LV_T = null, LV_ON = false;
  var LV_FIX = {NY:'NYK',SA:'SAS',GS:'GSW',NO:'NOP',UTAH:'UTA',WSH:'WAS',PHO:'PHX',BK:'BKN'};
  function lvFix(t){ return LV_FIX[t] || t; }
  function lvNorm(s){ return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\./g, '').replace(/\s+(jr|sr|ii|iii|iv)$/, '').trim(); }
  function lvDk(s){
    var v = s.pts + .5 * s.t3 + 1.25 * s.reb + 1.5 * s.ast + 2 * s.stl + 2 * s.blk - .5 * s.to;
    var d = [s.pts, s.reb, s.ast, s.stl, s.blk].filter(function(x){ return x >= 10; }).length;
    if (d >= 2) v += 1.5; if (d >= 3) v += 3; return v;
  }
  var LV_STOPS = ['#d73027','#fc8d59','#fee08b','#f3f4f6','#d9ef8b','#66bd63','#1a9850'];
  function lvHeat(d){ if (d == null) return 'background:#f3f4f6;color:#15171c'; var x = Math.max(-1, Math.min(1, d / 15)), c = LV_STOPS[Math.round((x + 1) / 2 * 6)];
    return 'background:' + c + ';color:' + ((c === '#d73027' || c === '#1a9850') ? '#fff' : '#15171c'); }
  function liveSetup(){
    var inj = document.querySelector('#r4p-tabs .tab[data-v="injuries"]'), mv = document.querySelector('#r4p-tabs .tab[data-v="moves"]');
    if (mv) mv.parentNode.removeChild(mv);  // the Moves tab was dropped so the tab bar fits on one line
    if (!inj || document.querySelector('#r4p-tabs .tab[data-v="live"]')) return;
    var b = document.createElement('button'); b.className = 'tab'; b.type = 'button'; b.setAttribute('data-v', 'live'); b.textContent = 'Live';
    inj.parentNode.insertBefore(b, inj.nextSibling);
    var sec = document.createElement('section'); sec.className = 'view'; sec.id = 'v-live'; sec.hidden = true;
    sec.innerHTML = '<div class="panel"><h2>Live Scoring</h2><p class="hint">Live DK, updated every 30 seconds. DK color: his pace vs. our proj for the minutes played. On Track For: where he is headed (shows after 5 min). \ud83d\udd25 way ahead of proj, \u2744\ufe0f well behind.</p>' +
      '<div class="lv-tiles" id="r4p-lvtiles"></div>' +
      '<div class="toolbar lv-tools"><input type="search" id="r4p-lvq" placeholder="Search a player or team" aria-label="Search live players"/>' +
      '<select id="r4p-lvgame" aria-label="Game filter"><option value="">All games</option></select>' +
      '<select id="r4p-lvslate" aria-label="Slate filter"><option value="">Both slates</option><option value="main">Main slate</option><option value="late">Late slate</option></select>' +
      '<select id="r4p-lvpos" aria-label="Position filter"><option value="">All positions</option><option>PG</option><option>SG</option><option>SF</option><option>PF</option><option>C</option><option value="G">G (PG/SG)</option><option value="F">F (SF/PF)</option></select>' +
      '<select id="r4p-lvsort" aria-label="Sort"><option value="" hidden>Sort: by column</option><option value="dk">Sort: Most DK</option><option value="pace">Sort: Highest on track for</option><option value="vs">Sort: Most ahead of projection</option><option value="-vs">Sort: Most behind projection</option><option value="own">Sort: Highest Own%</option><option value="sal">Sort: Salary</option><option value="mins">Sort: Minutes</option></select></div>' +
      '<div class="lv-key"><span>Behind projection</span><span class="lv-bar"></span><span>Ahead of projection</span></div><div id="r4p-lvtbl"></div></div>';
    $('r4p-app').appendChild(sec);
    ['r4p-lvq','r4p-lvgame','r4p-lvslate','r4p-lvpos'].forEach(function(id){ $(id).addEventListener(id === 'r4p-lvq' ? 'input' : 'change', lvRender); });
    $('r4p-lvsort').addEventListener('change', function(){ var v = this.value; LV_SORT = {k: v.replace('-', ''), dir: v.charAt(0) === '-' ? 1 : -1}; lvRender(); });
    sec.addEventListener('click', function(e){
      var h = e.target.closest ? e.target.closest('[data-lvk]') : null;
      if (h){ var k = h.getAttribute('data-lvk'); LV_SORT = {k:k, dir: LV_SORT.k === k ? -LV_SORT.dir : (k === 'name' || k === 'team' ? 1 : -1)}; $('r4p-lvsort').value = ''; lvRender(); return; }
      var sb = e.target.closest ? e.target.closest('[data-lvss]') : null;
      if (sb){ LV_SS = sb.getAttribute('data-lvss'); lvRender(); return; }
      var t = e.target.closest ? e.target.closest('[data-lvg]') : null;
      if (t){ var g = t.getAttribute('data-lvg'); $('r4p-lvgame').value = $('r4p-lvgame').value === g ? '' : g; lvRender(); }
    });
  }
  var LV_ROWS = [], LV_SORT = {k:'dk', dir:-1}, LV_GAMES = [], LV_SS = 'stars';
  // Fire: on track to beat our projection by 12+ DK and 30%+. Snowflake: on track to miss it by 10+ DK and 30%+.
  // Only after 8 minutes (or a final), so a hot or cold first few minutes does not flag him.
  function lvFlag(r){
    var vs = (r.pace != null && r.proj) ? r.pace - r.proj : null, ok = r.mins >= 8 || r.fin;
    return (ok && vs != null && vs >= 12 && r.pace >= 1.3 * r.proj) ? ' <span title="Blowing away his projection">\ud83d\udd25</span>' :
           (ok && vs != null && vs <= -10 && r.pace <= 0.7 * r.proj) ? ' <span title="Well short of his projection">\u2744\ufe0f</span>' : '';
  }
  // Live Stars & Scrubs: tonight's top scorers and the best DK per $1K of salary so far.
  function lvSS(rows){
    var card = function(r){
      var s = r.s, opp = '', val = r.sal ? r.dk / (r.sal / 1000) : null;
      var g = LV_GAMES.filter(function(x){ return x.id === r.gid; })[0];
      var line = [['pts','pts'],['reb','reb'],['ast','ast'],['stl','stl'],['blk','blk'],['t3','3pm'],['to','to']].map(function(x){ return '<b>' + s[x[0]] + '</b> ' + x[1]; }).join(' \u00b7 ');
      var box = function(lbl, v, st){ return '<div class="ssc-n"' + (st ? ' style="' + st + '"' : '') + '><span>' + lbl + '</span>' + v + '</div>'; };
      return '<div class="ssc lv-ssc"><div class="ssc-top"><div class="ssc-who"><span class="ssc-name">' + esc(r.name) + b2bN(r.name, r.team) + '</span>' + lvFlag(r) + '</div><div class="ssc-sal">' + (r.sal ? money(r.sal) : '') + '</div></div>' +
        '<div class="ssc-game">' + tm(r.team) + ' \u00b7 ' + esc(g ? g.label : r.game) + ' \u00b7 ' + r.mins + ' min</div>' +
        '<div class="ssc-nums">' + box('DK', n1(r.dk), lvHeat(r.diff)) + box('Proj', r.proj != null ? n1(r.proj) : '\u2013') + box('Value', val != null ? val.toFixed(1) + 'x' : '\u2013') +
        box('On track', r.pace != null ? n1(r.pace) : '\u2013', r.pace != null && r.proj ? lvHeat(r.pace - r.proj) : '') + '</div>' +
        '<div class="ssc-line">' + line + '</div></div>';
    };
    var stars = rows.slice().sort(function(a, b){ return b.dk - a.dk; }).slice(0, 8);
    var scrubs = rows.filter(function(r){ return r.sal; }).sort(function(a, b){ return b.dk / b.sal - a.dk / a.sal || b.dk - a.dk; }).slice(0, 8);
    return '<h3 class="lv-allh">Stars &amp; Scrubs Live</h3><div class="lv-ssbtns"><button type="button" data-lvss="stars" class="' + (LV_SS === 'stars' ? 'on' : '') + '">Stars</button><button type="button" data-lvss="scrubs" class="' + (LV_SS === 'scrubs' ? 'on' : '') + '">Scrubs</button></div>' +
      '<div class="lv-ss show-' + LV_SS + '"><div class="lv-ss-col lv-ss-stars"><h3>Stars</h3><p class="sub">Top scores: most DK points tonight.</p>' + stars.map(card).join('') + '</div>' +
      '<div class="lv-ss-col lv-ss-scrubs"><h3>Scrubs</h3><p class="sub">Best value: most DK points per $1K of salary tonight.</p>' + scrubs.map(card).join('') + '</div></div>';
  }
  function lvVal(r, k){
    if (k === 'vs') return r.pace == null || r.proj == null ? null : r.pace - r.proj;
    return r[k];
  }
  function lvRender(){
    var box = $('r4p-lvtbl'); if (!box) return;
    var gs = $('r4p-lvgame'), cur = gs.value;
    gs.innerHTML = '<option value="">All games</option>' + LV_GAMES.map(function(g){ return '<option value="' + esc(g.id) + '">' + esc(g.label) + '</option>'; }).join('');
    gs.value = cur;
    var tiles = document.querySelectorAll('#r4p-lvtiles .lv-tile');
    for (var i = 0; i < tiles.length; i++) tiles[i].classList.toggle('pick', tiles[i].getAttribute('data-lvg') === gs.value);
    if (!LV_ROWS.length){ box.innerHTML = '<p class="sub">No games have started yet tonight. Scores show up here as soon as the first game tips.</p>'; return; }
    var q = ($('r4p-lvq').value || '').toLowerCase().trim(), sl = $('r4p-lvslate').value, pos = $('r4p-lvpos').value;
    var rows = LV_ROWS.filter(function(r){
      if (gs.value && r.gid !== gs.value) return false;
      if (sl && r.slate !== sl) return false;
      if (pos && !posHas(r.pos, pos)) return false;
      if (q && (r.name + ' ' + r.team + ' ' + (NAMES[r.team] || '')).toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
    var k = LV_SORT.k, d = LV_SORT.dir;
    rows.sort(function(a, b){
      var x = lvVal(a, k), y = lvVal(b, k);
      if (x == null && y == null) return b.dk - a.dk; if (x == null) return 1; if (y == null) return -1;
      if (typeof x === 'string') return d * x.localeCompare(y);
      return d * (x - y) || b.dk - a.dk;
    });
    function th(key, label, cls){ return '<th' + (cls ? ' class="' + cls + '"' : '') + '><button type="button" class="th-sort' + (k === key ? ' on' : '') + '" data-lvk="' + key + '">' + label + (k === key ? (d < 0 ? ' \u2193' : ' \u2191') : '') + '</button></th>'; }
    box.innerHTML = lvSS(rows) + '<h3 class="lv-allh">All players</h3><p class="count">' + rows.length + ' of ' + LV_ROWS.length + ' players</p><table class="lv-tbl"><thead><tr>' + th('name', 'Player') + th('team', 'Team') + '<th>Game</th>' + th('mins', 'Min', 'n') + '<th>Stat line</th>' +
      th('dk', 'DK', 'n') + th('proj', 'Proj', 'n') + th('pace', 'On Track For', 'n') + th('own', 'Own%', 'n') + '</tr></thead><tbody>' +
      rows.map(function(r){
        var s = r.s, line = s.pts + ' pts, ' + s.reb + ' reb, ' + s.ast + ' ast' + (s.stl ? ', ' + s.stl + ' stl' : '') + (s.blk ? ', ' + s.blk + ' blk' : '') + (s.t3 ? ', ' + s.t3 + ' 3pm' : '') + (s.to ? ', ' + s.to + ' to' : '');
        // Fire: on track to beat our projection by 12+ DK and 30%+. Snowflake: on track to miss it by 10+ DK and 30%+.
        // Only after 8 minutes (or a final), so a hot or cold first few minutes does not flag him.
        var flag = lvFlag(r);
        return '<tr><td class="nowrap"><span class="who">' + esc(r.name) + b2bN(r.name, r.team) + '</span>' + flag + (r.sal ? ' <span class="bs-n">' + money(r.sal) + '</span>' : '') + '</td><td class="lv-team">' + tm(r.team) + '</td>' +
          '<td class="lv-game bs-n">' + esc(r.game) + '</td><td class="n lv-min">' + r.mins + '</td><td class="lv-line bs-n">' + esc(line) + '</td>' +
          '<td class="n lv-dk"><span class="lv-heat" style="' + lvHeat(r.diff) + '">' + n1(r.dk) + '</span></td><td class="n lv-proj">' + (r.proj != null ? n1(r.proj) : '\u2013') + '</td>' +
          '<td class="n lv-pace"><span class="lv-heat" style="' + lvHeat(r.pace == null ? null : r.pace - r.proj) + '">' + (r.pace != null ? n1(r.pace) : '\u2013') + '</span></td>' +
          '<td class="n lv-own">' + (r.own != null ? ownTxt(r.own) : '\u2013') + '</td></tr>';
      }).join('') + '</tbody></table>' + (rows.length ? '' : '<p class="sub">No players match these filters.</p>');
  }
  function liveLoad(){
    if (!LV_ON) return;
    fetch(LV_ESPN + 'scoreboard?t=' + Date.now()).then(function(r){ return r.json(); }).then(function(sb){
      var evs = sb.events || [];
      $('r4p-lvtiles').innerHTML = evs.map(function(e){
        var c = e.competitions[0].competitors, a = c.filter(function(x){ return x.homeAway === 'away'; })[0], h = c.filter(function(x){ return x.homeAway === 'home'; })[0], st = e.status.type.state;
        return '<div class="lv-tile' + (st === 'in' ? ' on' : '') + '" data-lvg="' + esc(e.id) + '" role="button" tabindex="0">' + tm(lvFix(a.team.abbreviation)) + b2bTag(lvFix(a.team.abbreviation)) + ' <b>' + (st === 'pre' ? '' : esc(a.score)) + '</b> @ ' + tm(lvFix(h.team.abbreviation)) + b2bTag(lvFix(h.team.abbreviation)) + ' <b>' + (st === 'pre' ? '' : esc(h.score)) + '</b><div class="lv-st">' + esc(e.status.type.shortDetail) + '</div></div>';
      }).join('');
      LV_GAMES = evs.map(function(e){ var c = e.competitions[0].competitors; return {id: e.id, label: lvFix(c.filter(function(x){ return x.homeAway === 'away'; })[0].team.abbreviation) + ' @ ' + lvFix(c.filter(function(x){ return x.homeAway === 'home'; })[0].team.abbreviation)}; });
      var go = evs.filter(function(e){ return e.status.type.state !== 'pre'; });
      return Promise.all(go.map(function(e){ return fetch(LV_ESPN + 'summary?event=' + e.id + '&t=' + Date.now()).then(function(r){ return r.json(); }).then(function(s){ return {e:e, s:s}; }).catch(function(){ return null; }); }));
    }).then(function(list){
      var pj = {}; ((PJ && PJ.players) || []).forEach(function(x){ pj[lvNorm(x.player) + '|' + x.team] = x; });
      var rows = [];
      (list || []).forEach(function(o){
        if (!o) return;
        var e = o.e, state = e.status.type.state, c = e.competitions[0].competitors;
        // Game minutes played and left, from the period and clock (overtime periods are 5 minutes).
        var per = e.status.period || 1, clk = (e.status.clock || 0) / 60;
        var gone = per <= 4 ? (per - 1) * 12 + (12 - clk) : 48 + (per - 5) * 5 + (5 - clk);
        var left = state === 'post' ? 0 : (per <= 4 ? 48 - gone : 5 - (5 - clk) % 5);
        var a = c.filter(function(x){ return x.homeAway === 'away'; })[0], h = c.filter(function(x){ return x.homeAway === 'home'; })[0];
        var game = lvFix(a.team.abbreviation) + ' ' + a.score + ' @ ' + lvFix(h.team.abbreviation) + ' ' + h.score + ' · ' + e.status.type.shortDetail;
        ((o.s.boxscore || {}).players || []).forEach(function(t){
          var team = lvFix(t.team.abbreviation), st0 = (t.statistics || [])[0]; if (!st0) return; var keys = st0.keys || [];
          (st0.athletes || []).forEach(function(at){
            if (!at.stats || !at.stats.length) return;
            var g = function(k){ return at.stats[keys.indexOf(k)]; }, mins = parseInt(g('minutes'), 10) || 0;
            if (!mins) return;
            var s = {pts:+g('points')||0, reb:+g('rebounds')||0, ast:+g('assists')||0, stl:+g('steals')||0, blk:+g('blocks')||0, to:+g('turnovers')||0,
                     t3:parseInt(g('threePointFieldGoalsMade-threePointFieldGoalsAttempted'), 10) || 0};
            var name = at.athlete.displayName, p = pj[lvNorm(name) + '|' + team], v = lvDk(s);
            var exp = p ? (state === 'post' ? p.dk : p.dk * Math.min(1, mins / Math.max(p.min, 1))) : null;
            // On Track For = DK so far + his DK rate x the minutes he is likely to still play.
            // Early on that is what is left of his projected minutes; as the game goes on it shifts to his
            // actual share of the game so far times the game minutes left, so it settles down late.
            var pace = null;
            if (p){
              if (state === 'post') pace = v;
              else {
                var w = Math.max(0, Math.min(1, gone / 48)), r1 = Math.max(0, p.min - mins), r2 = (gone > 0 ? Math.min(1, mins / gone) : 0) * left;
                var more = Math.min(left, (1 - w) * r1 + w * r2);
                // His rate is a blend of his real pace and our projected pace: our projection carries
                // the early minutes, his real pace takes over as he plays (half at 15 minutes).
                // Hidden under 5 minutes, and never more than twice his projection unless he has
                // already scored that much, so a hot first stint cannot show 140 (11/20 Naz Reid).
                var wr = mins / (mins + 15), rate = wr * (v / mins) + (1 - wr) * (p.min > 0 ? p.dk / p.min : v / mins);
                pace = mins < 5 ? null : Math.min(v + rate * more, Math.max(2 * p.dk, v));
              }
            }
            rows.push({fin:state === 'post', gid:e.id, slate:p && p.slate, pos:p && p.pos, name:name, team:team, sal:p && p.salary, game:game, mins:mins, s:s, dk:v, proj:p && p.dk, own:p && p.own, diff:exp == null ? null : v - exp, pace:pace});
          });
        });
      });
      LV_ROWS = rows; lvRender();
    }).catch(function(){ if (!$('r4p-lvtbl').innerHTML) $('r4p-lvtbl').innerHTML = '<p class="sub">Live scores could not load. Trying again in 30 seconds.</p>'; });
  }
  function liveStart(on){
    LV_ON = on; clearInterval(LV_T); LV_T = null;
    if (on){ liveLoad(); LV_T = setInterval(liveLoad, 30000); }
  }
  liveSetup();

  // ---- Paywall screens: the box on a locked tab, the account line in the header, Google sign-in.
  var LOCKI = '<svg viewBox="0 0 16 16" width="12" height="12"><path fill="currentColor" d="M5 7V5a3 3 0 0 1 6 0v2h.5A1.5 1.5 0 0 1 13 8.5v5A1.5 1.5 0 0 1 11.5 15h-7A1.5 1.5 0 0 1 3 13.5v-5A1.5 1.5 0 0 1 4.5 7zm1.5 0h3V5a1.5 1.5 0 0 0-3 0z"/></svg>';
  function pwBox(title){
    var who = AUTH && AUTH.email && !PAID ? '<p class="pw-who">You are signed in as <b>' + esc(AUTH.email) + '</b>, which is not on the subscriber list yet. If you just paid, it will work as soon as your account is added. <button type="button" class="pw-link" data-pw="out">Sign out</button></p>' : '';
    return '<div class="panel pw-box"><h2>' + LOCKI + ' ' + esc(title) + ' is for subscribers</h2>' +
      '<p class="pw-price"><b>$49 for a full year</b> \u00b7 12 months from the day you pay.</p>' +
      '<p>Subscribers get every tab: projections with our Own% and a written why for every player, the optimizer and mass entry built from our sim, Stars &amp; Scrubs, the full Quick Hits, Injuries with who benefits, Players, Rotations, Lineups and Season. Quick Hits headlines, Last Night and Live stay free.</p>' +
      '<ol class="pw-steps"><li>Pay $49 via PayPal <a href="https://paypal.me/PearceDietrich" target="_blank" rel="noopener">paypal.me/PearceDietrich</a>, Venmo race4theprize, or Cash App $PearceDietrich.</li>' +
      '<li>Email <a href="mailto:race4theprize06@gmail.com?subject=nbadfs.com%20subscription">race4theprize06@gmail.com</a> the Google account you want added (must be a Google/Gmail account). I add you manually, so please allow some time.</li>' +
      '<li>Sign in here with that Google account.</li></ol>' + who +
      '<div class="pw-signin"></div></div>';
  }
  function pwRender(v){
    var el = $('v-lock');
    if (!el){
      el = document.createElement('section'); el.className = 'view'; el.id = 'v-lock'; el.hidden = true;
      $('r4p-app').appendChild(el);
    }
    el.innerHTML = pwBox(PAID_TABS[v] || 'This page');
    gsiButtons();
  }
  function pwHeader(){
    var hr = document.querySelector('.top .hd-r');
    if (!hr) return;
    var el = $('r4p-acct');
    if (!el){ el = document.createElement('div'); el.id = 'r4p-acct'; el.className = 'hd-acct'; hr.insertBefore(el, hr.firstChild); }
    if (PAID) el.innerHTML = '<span>Subscriber \u00b7 ' + esc(AUTH.email || '') + '</span> <button type="button" class="pw-link" data-pw="out">Sign out</button>';
    else if (AUTH && AUTH.email) el.innerHTML = '<span>' + esc(AUTH.email) + ' \u00b7 not subscribed</span> <button type="button" class="pw-link" data-pw="out">Sign out</button>';
    else el.innerHTML = '<button type="button" class="pw-link" data-pw="in">Subscriber sign in</button>';
    var tb = document.querySelectorAll('#r4p-tabs .tab');
    for (var i = 0; i < tb.length; i++){
      var v = tb[i].getAttribute('data-v');
      if (!PAID && PAID_TABS[v] && !tb[i].querySelector('.pw-lock')) tb[i].insertAdjacentHTML('beforeend', ' <span class="pw-lock" aria-hidden="true">' + LOCKI + '</span>');
    }
  }
  var GSI = null;
  function gsiLoad(){
    if (GSI) return GSI;
    GSI = new Promise(function(ok, bad){
      if (window.google && google.accounts && google.accounts.id) return ok();
      var sc = document.createElement('script'); sc.src = 'https://accounts.google.com/gsi/client'; sc.async = true;
      sc.onload = function(){ ok(); }; sc.onerror = function(){ GSI = null; bad(); };
      document.head.appendChild(sc);
    }).then(function(){
      google.accounts.id.initialize({client_id:GCLIENT, callback:gsiDone, auto_select:false, cancel_on_tap_outside:true});
    });
    return GSI;
  }
  function gsiButtons(){
    var slots = document.querySelectorAll('.pw-signin');
    if (!slots.length || PAID) return;
    if (!GCLIENT || GCLIENT.charAt(0) === '%'){ for (var i = 0; i < slots.length; i++) slots[i].innerHTML = '<p class="bs-n">Sign-in opens soon.</p>'; return; }
    gsiLoad().then(function(){
      for (var i = 0; i < slots.length; i++){
        slots[i].innerHTML = '';
        google.accounts.id.renderButton(slots[i], {type:'standard', theme:'outline', size:'large', text:'signin_with', shape:'pill'});
      }
    }).catch(function(){ for (var i = 0; i < slots.length; i++) slots[i].innerHTML = '<p class="bs-n">Google sign-in could not load. Please refresh the page.</p>'; });
  }
  function gsiDone(resp){
    var slots = document.querySelectorAll('.pw-signin');
    for (var i = 0; i < slots.length; i++) slots[i].insertAdjacentHTML('beforeend', '<p class="bs-n pw-wait">Checking your account\u2026</p>');
    gateCall({a:'login', cred:resp.credential}).then(function(r){
      if (r && r.ok){ r.at = Date.now(); authSave(r); location.reload(); return; }
      authSave(r && r.email ? {email:r.email, why:r.why} : null);
      pwHeader();
      var on = document.querySelector('#r4p-tabs .tab.on');
      if (on && PAID_TABS[on.getAttribute('data-v')]) pwRender(on.getAttribute('data-v'));
      else alertBox(r && r.why === 'not a subscriber' ? (r.email + ' is not on the subscriber list yet.') : 'Sign-in did not work. Please try again.');
    }).catch(function(){ alertBox('Sign-in did not work. Please try again.'); });
  }
  function alertBox(msg){
    var w = document.querySelectorAll('.pw-wait'); for (var i = 0; i < w.length; i++) w[i].textContent = msg;
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest ? e.target.closest('[data-pw]') : null;
    if (!b) return;
    if (b.getAttribute('data-pw') === 'out'){
      authSave(null);
      try { if (window.google && google.accounts && google.accounts.id) google.accounts.id.disableAutoSelect(); } catch (err) {}
      location.reload();
    } else show('proj');
  });

  function show(v){
    var tabs = document.querySelectorAll('#r4p-tabs .tab');
    for (var i = 0; i < tabs.length; i++) tabs[i].classList.toggle('on', tabs[i].getAttribute('data-v') === v);
    var locked = !PAID && PAID_TABS[v];
    if (locked) pwRender(v);
    var views = document.querySelectorAll('#r4p-app .view');
    for (var j = 0; j < views.length; j++) views[j].hidden = views[j].id !== (locked ? 'v-lock' : 'v-' + v);
    if (v === 'games') gFit();
    if (v === 'results') nightsLoad();
    liveStart(v === 'live');
    try { window.scrollTo(0, 0); } catch (e) {}
  }

  pwHeader();
  if (AUTH && AUTH.s && !(AUTH.at > Date.now() - 20 * 3600 * 1000)) authRefresh().then(pwHeader);
  document.addEventListener('click', function(e){ var g = e.target.closest ? e.target.closest('[data-go]') : null; if (g) show(g.getAttribute('data-go')); });
  var tabs = document.querySelectorAll('#r4p-tabs .tab');
  for (var k = 0; k < tabs.length; k++) tabs[k].addEventListener('click', function(){ show(this.getAttribute('data-v')); });


  fetchFirst(gUrls('index.json'), false).then(function(d){
    GIDX = d;
    try { if (NT) nightsPick(); } catch (e) {}
    var teamsSeen = {};
    d.forEach(function(x){
      var o = document.createElement('option'); o.value = x.date; o.textContent = gDate(x.date) + ' (' + x.games.length + ')'; $('r4p-gdate').appendChild(o);
      x.games.forEach(function(g){ teamsSeen[g.away] = 1; teamsSeen[g.home] = 1; });
    });
    Object.keys(teamsSeen).sort().forEach(function(c){ var o = document.createElement('option'); o.value = c; o.textContent = c + ' \u2013 ' + (NAMES[c] || c); $('r4p-gteam').appendChild(o); });
    if (d.length) $('r4p-gdate').value = d[0].date;
    var n = d.reduce(function(a, x){ return a + x.games.length; }, 0);
    $('r4p-gsub').textContent = 'We watch ball. We know ball. Who was on the court, when, and what he did with it \u00b7 ' + n + ' games so far, newest first.';
    gList();
  }).catch(function(){ $('r4p-gsub').textContent = 'Game timelines are not posted yet. Please check back soon.'; });
  fetchFirst(wyUrls('index.json'), false).then(function(d){
    WYI = d;
    var ts = Object.keys(d.teams || {}).sort();
    $('r4p-wyteam').innerHTML = ts.map(function(c){ return '<option value="' + c + '">' + c + ' \u2013 ' + esc(NAMES[c] || c) + '</option>'; }).join('');
    $('r4p-wysub').textContent = 'Pick a team, then take one or more players off the court to see how every teammate scores without them, over every game this season. Games a player missed count as off the court. Numbers are DraftKings points per minute from the play-by-play, without double-double bonuses. Rows with fewer than 10 minutes on either side are marked small sample.';
    wyTeam();
  }).catch(function(){ $('r4p-wysub').textContent = 'These splits are not posted yet. Please check back soon.'; });
  $('r4p-wyteam').addEventListener('change', wyTeam);
  $('r4p-gdate').addEventListener('change', function(){ GSEL = null; gList(); });
  $('r4p-gteam').addEventListener('change', function(){ GSEL = null; gList(); });
  $('r4p-obuild').addEventListener('click', optBuild);
  $('r4p-oslate').addEventListener('change', function(){ OSLATE = this.value; OLOCK = {}; OEXCL = {}; OLINES = []; optLines(); optPool(); oMsg(''); });
  $('r4p-plate').addEventListener('click', function(){ PLATE = !PLATE; projGames(); proj(); });
  document.addEventListener('click', function(e){
    var t = e.target.closest ? e.target.closest('[data-pg],[data-pgclr],[data-og],[data-ogclr]') : null;
    if (!t) return;
    e.preventDefault();
    if (t.hasAttribute('data-pgclr')) PGSEL = {};
    else if (t.hasAttribute('data-pg')){ var k = t.getAttribute('data-pg'); if (PGSEL[k]) delete PGSEL[k]; else PGSEL[k] = 1; }
    if (t.hasAttribute('data-pg') || t.hasAttribute('data-pgclr')){ projGames(); proj(); return; }
    if (t.hasAttribute('data-ogclr')) OGSEL = {};
    else {
      var o = t.getAttribute('data-og');
      if (OGSEL[o]) delete OGSEL[o];
      else if (Object.keys(OGSEL).length + 1 >= oGames().length){ oMsg('Keep at least one game in.'); return; }
      else OGSEL[o] = 1;
    }
    OLINES = []; optLines(); optPool();
  });
  $('r4p-oss').addEventListener('click', optStars);
  $('r4p-oclear').addEventListener('click', function(){ OLOCK = {}; OEXCL = {}; optPool(); oMsg('Cleared all locks and players taken out.'); });
  $('r4p-ocsv').addEventListener('click', optCsv);
  $('r4p-on').addEventListener('change', function(){ optPool(); });
  document.addEventListener('change', function(e){
    var t = e.target;
    if (!t || !t.getAttribute) return;
    var nmin = t.getAttribute('data-emin'), nmax = t.getAttribute('data-emax'), who = nmin || nmax;
    if (!who) return;
    var k = nkey(who), v = String(t.value).replace(/[^0-9]/g, ''), x = OEXP[k] || {};
    v = v === '' ? null : Math.max(0, Math.min(100, +v));
    if (nmin) x.min = v || 0; else x.max = v;
    if (x.min && x.max != null && x.min > x.max) x.max = x.min;
    if (!x.min && x.max == null) delete OEXP[k]; else OEXP[k] = x;
    t.value = v == null ? '' : v;
  });
  $('r4p-ofile').addEventListener('change', function(){
    var f = this.files && this.files[0], el = $('r4p-ofilemsg');
    if (!f) return;
    var rd = new FileReader();
    rd.onload = function(){
      massLoad().then(function(M){
        var e = M.readEntries(rd.result);
        if (e.error){ OENT = null; el.textContent = e.error; return; }
        if (!e.entries.length){ OENT = null; el.textContent = 'That file has no entries in it. Enter your contests on DraftKings first, then download the file again.'; return; }
        OENT = e;
        var contests = {};
        e.entries.forEach(function(r){ contests[e.rows[r][2]] = 1; });
        var nc = Object.keys(contests).length, sel = $('r4p-on'), ne = e.entries.length;
        if (!Array.prototype.some.call(sel.options, function(o){ return +o.value === ne; })){
          var o = document.createElement('option'); o.value = ne; o.textContent = ne + ' lineups'; o.setAttribute('data-ent', '1'); sel.appendChild(o);
        }
        if (ne >= 50) sel.value = ne;
        el.textContent = 'Loaded ' + ne + (ne === 1 ? ' entry' : ' entries') + ' in ' + nc + (nc === 1 ? ' contest' : ' contests') + '. Build ' + (ne >= 50 ? ne + ' lineups' : 'your lineups') + ', then use Download for DraftKings to get the filled file.';
        optPool();
      }).catch(function(){ el.textContent = 'The entries reader could not load right now. Please refresh the page in a minute.'; });
    };
    rd.readAsText(f);
    this.value = '';
  });
  $('r4p-oq').addEventListener('input', optPool);
  ['r4p-sq','r4p-steam','r4p-spos'].forEach(function(id){ $(id).addEventListener(id === 'r4p-sq' ? 'input' : 'change', research); });
  fetchFirst(GLSOURCES, false).then(function(d){ GL = d || {}; GLIDX = null; proj(); research(); optPool(); if (db) quick(); }).catch(function(){});
  fetchFirst(RSOURCES, false).then(function(d){
    SEA = d;
    if (db) quick();
    var dd = d.through ? new Date(d.through + 'T12:00:00') : null;
    var thru = dd && !isNaN(dd) ? dd.toLocaleDateString('en-US', {month:'short', day:'numeric'}) : '';
    $('r4p-rsub').textContent = 'We watch ball. We know ball. Season stats through ' + thru + ' \u00b7 ' + d.nights + (d.nights === 1 ? ' night' : ' nights') + ' of games \u00b7 ' + d.players.length + ' players.';
    research();
  }).catch(function(){ $('r4p-rsub').textContent = 'Season stats are not posted yet. Please check back soon.'; });
  ['r4p-pq','r4p-pgame','r4p-ppos'].forEach(function(id){ $(id).addEventListener(id === 'r4p-pq' ? 'input' : 'change', proj); });
  $('r4p-ndate').addEventListener('change', function(){ $('r4p-ngame').value = ''; nightsPick(); });
  ['r4p-nq','r4p-ngame','r4p-npos'].forEach(function(id){ $(id).addEventListener(id === 'r4p-nq' ? 'input' : 'change', nights); });
  $('r4p-psort').addEventListener('change', function(){ var v = this.value; if (v){ PSORT = {key:v, dir:-1}; proj(); } });
  fetchFirst(SSOURCES, false).then(function(d){ SS = d; starsRender(); proj(); optPool(); }).catch(function(){
    $('r4p-ssub').textContent = 'Tonight\u2019s stars and scrubs are not posted yet. Please check back soon.';
  });
  fetchFirst(CSOURCES, false).then(function(d){
    CTX = {};
    if (isCur(d.date)) Object.keys(d.notes || {}).forEach(function(n){ CTX[nkey(n)] = d.notes[n]; });
    proj();
  }).catch(function(){});
  fetchFirst(PSOURCES, false).then(function(d){ projInit(d); starsRender(); research(); optPool(); }).catch(function(){
    $('r4p-psub').textContent = 'Tonight\u2019s projections are not posted yet. Please check back closer to the first game.';
  });

  fetchFirst(SOURCES, false).then(function(d){
    if (d.free) ['players','teams','injuries','moves','sources','log','rankings','picks'].forEach(function(k){ d[k] = d[k] || []; });
    db = d;
    d.sources.forEach(function(s){ srcById[s.id] = s; });
    logInit();
    try { starsRender(); } catch (e) {}
    setSub();
    teamOptions($('r4p-team')); teamOptions($('r4p-pteam')); teamOptions($('r4p-steam'));
    syncToggles(); quick(); teams(); players(); injuries(); moves(); proj(); research(); optPool();
    $('r4p-team').addEventListener('change', teams);
    $('r4p-pteam').addEventListener('change', players);
    $('r4p-q').addEventListener('input', players);
    $('r4p-mq').addEventListener('input', moves);
  }).catch(function(){
    $('v-quick').innerHTML = '<p class="sub">The data could not load right now. Please refresh the page in a minute.</p>';
    $('r4p-sub').textContent = 'Data unavailable';
  });
})();
