# Handoff for a new chat (updated 12/11 morning)

Read pipeline/README.md first; it has setup, the daily steps and the Why/Storyline/Trending/Last Night steps.

## Where things stand
- Last transcript x583 (12/18 bundle; x582 skipped as a duplicate segment of x583), last cfg157, last K165. x584 = 12/18 Besbris (cfg158, K166). x585 = 12/18 Splash (cfg159, K167). x586-x593 = 12/19 bundle (cfg160, K168; x593 had no notes). x594 = 12/19 Besbris (cfg161, K169). x595-x598 = 12/20 bundle (cfg162, K170). x599-x607 = 12/21 bundle (cfg163, K171). x608 = 12/21 Splash (cfg164, K172). x609-x619 = 12/22 bundle (cfg165, K173). x620 = 12/22 Stokastic cheat sheet screenshot (own only, STK-1222). x621 = 12/22 Besbris (cfg166, K174). x622 = 12/22 Splash (cfg167, K175). x623-x629 = 12/23 bundle (cfg168, K176). x630 = 12/23 Stokastic (cfg169, K177). x631 = 12/23 Splash (cfg170, K178). x632-x638 = 12/24 bundle (cfg171, K179). x639 = 12/24 Besbris update (DiVincenzo debut, hand-written, no cfg). x640 = 12/24 6:40 PM Besbris (Caruso available, hand-written). x641-x642 = 12/25 bundle (cfg172, K180). x643-x645 = 12/25 Christmas shows (cfg173, K181). x646-x650 = 12/26 bundle (cfg174, K182). x651 = 12/26 evening update (K183). x652-x657 = 12/27 bundle (cfg175, K184). x658 = 12/27 evening update (K185). x659-x666 = 12/28 bundle (cfg176, K186). x667 = 12/28 midday update (K187). x668 = 12/28 Splash (cfg177, K188). x669 = 12/28 evening update (K189). x670-x681 = 12/29 bundle (cfg178, K190). x682 = 12/29 midday update (K191). x683 = 12/29 afternoon update (K192). x684 = 12/29 Splash (cfg179, K193). x685-x695 = 12/30 bundle (cfg180, K194). x696 = 12/30 Splash (cfg181, K195). x697 = 12/30 afternoon update (no new facts). x698 = 12/30 evening update (K196). x699-x710 = 12/31 bundle (cfg182, K197). x711 = 12/31 midday update (K198). x712 = 12/31 Splash (cfg183, K199). x713-x717 = 1/1 bundle (cfg184, K200; no Besbris recap). x718 = 1/1 overnight Besbris posts (K201, hand-written). x719 = 1/1 Stokastic (cfg185, K202, own STK-0101). x720 = 1/1 evening Besbris posts (K203, hand-written). x721-x722 = 1/2 bundle part 1 (cfg186, K204). x723-x728 = 1/2 bundle part 2 (cfg187, K205). Next: x729, cfg188, K206.
- All of 12/11 is processed (fresh bundle parts 1 and 2). Tonight is a one-game slate: SAS at BOS (NBA Cup Final). Whys, storylines, trending and Last Night (12/10) are written and live.
- Next files from Grok: Besbris updates, Stokastic/Splash for 12/11 (maybe none for a one-game Cup Final), then the 12/12 fresh bundle.

## Setup in a fresh container
- `pip install --break-system-packages highspy`, `mkdir -p transcripts/extra /tmp/claude-0/log`, `cp pipeline/prompt_tpl.txt /tmp/claude-0/log/prompt_tpl.txt`.
- Commit as nascardataguy2 (see README) and push with the pull-rebase line.

## Standing facts already in prompt_tpl
- Jalen Green to NOP and Dejounte Murray to PHX (12/2). MPJ and Terance Mann to NOP, Trey Murphy III and Jordan Poole to BKN (after 12/10 games).
- Kings: Mike Woodson interim (12/3). Wizards: Adam Caporn interim.
- Ty Jerome out at least 3 more weeks (12/10). Cade Cunningham out at least 2 more weeks (12/10).

## Rules Pearce gave (12/10) that every word on the site must follow
- "We watch ball. We know ball." Not a sim or spreadsheet site. Every Why, Storyline, Trending reason and Last Night line is written by a helper from the season's notes (style, role, coach usage), never stat reads.
- Long-term outs (3+ straight games) are never a storyline.
- Never name Tory Langley on the site, and do not credit his points ("one DFS show" is also out); state them plainly. scripts/scrub.py is a safety net in build.py.
- Never mention SportsLine. Own% must never look stupid.
- Notes sort by the day the show said them (source date), not the game they describe.
- After helpers write, check for repeated three-word openers across the whole slate and fix by hand; check every new claim against the box score (`pipeline/check_claims.py LASTNIGHT` flags out/sat claims about players who played; 12/11 it caught Markkanen called out on 12/10 after he returned).
- Fallback automatic text shows before the morning bundle is processed. Pearce was told; making sections wait for hand-written text is a NEW change that needs his "go".

## Name aliases added in scripts/projections.py ALIAS
nahshon hyland -> bones hyland, benedict mathurin -> bennedict mathurin, carlton carrington -> bub carrington.

## One-game nights (12/11)
- scripts/ownership.py: when the sim cannot run (one game, no classic slate), Own% uses the shows' stated field numbers from data/show_own.json and leaves everyone else blank, instead of 0.0% for all.

## Optimizer mass entry (built 12/11)
- site/mass.js (loaded by app.js like lp.js): 50/100/150 lineups, "any player up to X%", per-player Min%/Max% in the pool, variety, and filling a DraftKings entries file (Lineups > Edit Entries > Download) with DraftKings' own "Name (ID)" text.
- scripts/lineup_sim.py runs in the hourly job after ownership.py (skips when projections are unchanged): 2,000 sims from each player's real game-to-game DK ratios (league blend for small samples), blowout risk by spread (regulars -8%, measured 12/11), field of 3,000 (450 optimizer-style, rest by Own%). Writes data/sim_lineups.json with top1/win/cash per lineup; the site picks 150 by top 1% rate inside the user's limits and fills any shortfall from projections.
- Measured 12/11 from this season's box scores: DK swing about 31% of average; teammate and opponent correlation about 0.02 (no stacking bonus); blowouts (20+) are about 20% of games.

## Tabs (12/11)
- Games tab is now "Rotations", Research is "Season", Teams is "Lineups", and Rankings was removed (the Season tab covers the same numbers). Tab ids (data-v) are unchanged.
- Lineups: scripts/depth.py writes teams.json "depth" = {PG,SG,SF,PF,C: [{player, min, start}]}: starters fill the five rows by DraftKings position (from proj_history), bench in his first DK position by minutes, each player once. The site draws it like ESPN's depth chart, average minutes in parentheses.
- 12/12: pipeline/trend_inputs.py now builds "teammates_out_in_those_games" from the box scores (regulars averaging 15+ minutes who did not play), and keeps role facts only when the named player really sat.
- 12/12: early (box-score) projections now carry shot attempts, so Usg% shows before the daily baseline posts (it was blank for everyone every morning). Optimizer tab sits right after Projections.

**Usg% never blank (12/12).** If tonight's projected box can't give a Usg% (an early added player with no shots, say), projections.py shows his season usage from data/proj_history/box (same formula, season totals). It updates through the day as the projected box fills in. Next steps back: last season's USG% (data/stats/bbref-2025-26-advanced.csv), then tonight's projected box if he has any shots. Only a player with none of those (an NBA debut with no projected shots) could show "–".

**Optimizer games (12/12).** Every game starts in. Clicking a game tile takes it out (faded, "Out"); clicking again puts it back; "Use all games" resets. At least one game must stay in. Sim lineups with a player from a game taken out are skipped.

**12/13 fixes.** scripts/timelines.py rebuilds a night's Rotations file when last night's box scores have a team the file is missing (12/12 ATL at POR ended after the file was built and was never added). site/mass.js never builds past the count asked for (sim 97 + projection steps of 3 made 151). pipeline/trend_inputs.py role facts now carry "gains" (without it, "out: Traore, what: started 34 minutes" read as if Traore started).
- 12/13 was the first real split night: early slate BOS-BKN and TOR-OKC (DK labels it the non-main slate; data calls it "late", the site shows "Early"). Sim, slate picker and 150-lineup build all worked on it.
- 12/14: pipeline/night_inputs.py "teammates_out_that_night" now keeps only players the box score shows did not play (a helper filed Sabonis's 12/13 foul trouble as an out; he played 19 minutes).

## 12/14 paywall
- Paid data is committed only as `.enc` (scripts/vault.py, AES-GCM, monthly key from MASTER). Free: data/free/ (free_build.py), data/nights.json, data/shorts.*. See README step 0.
- Gate: Apps Script "nbadfs gate" (nascardataguy2), web app URL in /root/.nbadfs/gate_url and in site/app.js GATE. Subscriber Sheet "nbadfs subscribers", tab Subscribers. Pearce adds buyers by hand; I never edit that Sheet unless he says to.
- Site: app.js srcOf() picks .enc for subscribers, free files otherwise; locked tabs show pwBox(). Free = Quick Hits (2 storylines + headlines), Last Night, Live.
- ai.txt is no longer published (full database dump). index.html at github.io redirects to nbadfs.com.

## 12/16 fixes
- scripts/player_db.py: an official status from an older injury report is dropped once the player is off today's report (Tatum and George still read "Out: Rest" from the night before).
- scripts/projections.py: every player is published under our database name (players.json), because the 4 PM feed spelled names DraftKings' way ("Trey Murphy", "Kel'El Ware", "Nah'Shon Hyland") and they lost their notes, Whys and Own%.
- 12/17: data/proj_adjust.json entries with a "team" apply only to that team (scripts/projections.py). Gordon and Nnaji are out for DEN through 12/31 after the 12/16 trade to LAC; Hachimura, Derrick Jones Jr. and Kris Dunn join DEN once DraftKings lists them there.

**12/20 Who Benefits fixes (scripts/brief.py, site/app.js).** split_gain now drops games where a bigger current teammate (20+ min, at least as many as the out player) also sat, so the gain goes to the right player (Sarr had +18.2 "without Tre Johnson" from 2 games Davis also missed). It needs 3+ games with and without him. Questionable players with no missed games get no position guess anymore; the table says "No games without him yet to measure." The Out fallback from projections lists only teammates our projections name, a role fact names, or who sub in for him 15%+ of the time. Wording: "29 min without him, 26 with him", "same minutes (33), more production without him", "started 3 of 3 without him", "sources expect", "season avg".

**12/22 calibration (scripts/calibrate.py -> data/calib.json, applied in projections.py).** Run `python3 scripts/calibrate.py` in every morning pipeline before projections.py. It fits a DK multiplier per projected-minutes tier (4-minute tiers, kept 0.90-1.10) from the last 35 days of our lock-time projections vs. box scores. Tested on the FantasyCruncher season file (fit Nov, test Dec): average miss 7.46 -> 7.39. Biggest fix: we over-project players we have at 36+ minutes. FantasyCruncher's own projection averaged a 6.83 miss in Dec (ours 7.46), so a daily FC pull blended in would be the next big gain. The FC season CSVs live only in Drive (NBA 2026-27/fantasycruncher), never in this public repo.

## 12/23: every DraftKings player is on the site
- scripts/projections.py now walks the full DraftKings classic list, not just the DFF/SportsLine lists. A DK player missing from both outside lists is either ruled out (official report, proj_adjust, his listed status while his team has not filed, a rotation player who missed his team's last 2+ games while the team has not filed, or "Has not played this season") or projected from our box scores (per-minute rates from his last 10 games played, minutes over his team's last 5 games with DNPs as 0). Those "dkonly" players are kept out of every team-minutes step, so the regulars' minutes are exactly what they were; anyone the 240-minute step cuts to 0 gets the same box-score minutes and is still published. A player at 0 minutes is published at 0.
- pipeline/why_inputs.py now gives every player with a salary a Why (it used to skip under 8 minutes).
- scripts/coverage.py runs last in every GitHub run: it fails the run if any DK player is missing or the out list disagrees with the official report. Run it by hand after every bundle too.
- 12/23 later: (1) projections.py renames players from the outside lists to our database name (same team, last name, first initial, one match) so their box scores, notes and Whys link (Cameron Thomas -> Cam Thomas, EJ -> Elijah Harkless); coverage.py flags any pool player whose games sit under another spelling. (2) DK-only players get BENCH_SHARE = 0.5 of their team's-last-5 minutes (tested on 526 real games 12/10-12/22: miss 2.8 -> 2.45). Their minutes stay outside the 240 split: taking them from the regulars made the regulars' minutes miss worse (5.16 -> 5.69, last 30 days). (3) site/app.js shows any Own% under 2 as "<2%". The Own% model itself underestimates the most-owned players (Tatum 52% real vs 27% ours, 12/5); refitting the weights did not help (held-out 14.1 vs 13.9), so the fix has to be in the lineup sim. Open item.

## 12/24: stale out tags and early-mode bench minutes (scripts/projections.py)
- Before a team files its report, a leftover "out" tag rules a player out only if he missed his team's last 2+ games. One missed game makes him questionable at full minutes (LeBron James sat 12/23 to rest for Christmas and was shown out for 12/25). With no report filed at all, every slate team counts as not filed.
- Early (box-score) mode, over 240: every player is "added", so the added-first cut used to zero real bench players (Sam Hauser 0.7 after 13 and 16 minutes). Now each bench player's 3-game average is cut first toward his average over his team's last 5 games (DNPs as 0, except a missed stretch he has since come back from for 2+ games), then the team is scaled evenly. Checked against the FantasyCruncher 12/25 file (kept outside the repo): minutes miss vs FC 3.15 -> 2.42.
- Published notes no longer name the DFF source.
- 12/24: a season debut (no games this season) is projected from data/proj_adjust.json "rates" (last season per game with "mpg") plus "min"; source in "rates_src". First use: Donte DiVincenzo 12/25, 18 minutes (our estimate, no limit announced), 2025-26 rates from StatMuse.
- 12/24: added Christmas-only runs (every 15 min 9:00-11:55 AM ET on 12/25) to projections.yml for the noon lock. Remove them after 12/25.
- 12/24: proj_adjust "in": true clears a leftover out tag for a player reported available before his team files (Caruso 12/25, with "min").

## Who benefits (rebuilt 12/25, scripts/brief.py gains())
- One rule for Quick Hits, Injuries and What Changed. Tested on every fresh out this season (4,202 teammate-nights).
- OUT: teammate projected 3+ DK above his last 5 AND tied to the out player (gained in 3+ real games without him, or 0.05+ DK/min more with him off the court, play-by-play, garbage time removed). 65-66% of picks beat their normal game, about +4 DK.
- QUESTIONABLE ("if he sits"): 3+ real games without him and +3 DK vs last 5; with no such games, only for a 35+ DK star via on/off. Otherwise a stated reason, never a guess.
- Out 3+ straight games or under 15 min a game: no list, stated reason. Coverage fails on any blank without a reason.
- "Undervalued": projected value (DK per $1K, with the gain) in the top 15% of the slate.
- Tested and rejected: season-long with/without comparisons (noise), adding the boost on top of projections (already in them), who-subs-in counts.
- projections.py 2b: weight by the player's own games without them, and only dates after each out player joined the team (Gobert 12/25).
- projections.py inout_adjust() (12/25): the in/out system is the last word on minutes. Each player moves 25% toward his fair number (last 5 games WITH tonight's fresh outs + his measured gain without them: own games, shrunk, or on/off court share). Team minutes unchanged; DK follows minutes. Tested on every lock snapshot: Dec DK miss 7.66 -> 7.58, Oct-Nov 8.14 -> 8.13; minutes 5.17 -> 5.08. Everything after it (Own%, Stars, sims, brief, build) reads its output.
- 12/27: projections.py early mode fix: a team with no outside baseline rows gets full box-score minutes (not the bench half share). story_inputs.py skips role facts whose team is not the player's team.

**12/29 proj_adjust fix.** A hand-set "out" in data/proj_adjust.json now stops counting once the box scores show the player played on or after its "from" date (projections.py, lastplay check). Embiid's 12/24 "out until 12/29" had kept him off the 12/29 slate after he played 12/27.

**12/30 trade fix.** projections.py now files an out player under the team DraftKings lists him on when the injury report still has his old team (Draymond Green and Moses Moody after the Anthony Davis trade). Coverage had flagged both as missing.
**1/2 NIGHTLY REVIEW (Pearce 1/1: "check how you do every night and refine your process").** Every morning, after results.py (the workflow also runs it): `python3 scripts/nightly_review.py` writes data/review/DATE.json (misses by group: bench/rotation/starter, short-handed, next up at a position where a 15+ min teammate sat; the 20 biggest misses with a likely reason) and appends data/review/summary.json. READ IT every morning, report the biggest pattern to Pearce in the morning bullets, and fix the pattern that repeats, testing on past nights before it goes live. First finding (12/20-1/1): "next up" players are under-projected most nights (minutes bias +0.2 to +4.1).
- 1/2 Own% from our numbers, tested (52 real slates, fit before 12/15, test 12/15-1/1, top-five miss): DFF only 13.45, 75% DFF/25% ours 13.85, 50/50 16.1, ours only 22.5. The field follows public numbers, so ours predict it worse. Whys no longer quote Own% (it changes hourly and the text went stale); the templates forbid it.
- 1/2 Own% fix: (1) actual_own.py was broken since 12/15 (Fantasy Team Advice page changed), so no real ownership came in and the weekly refit learned nothing; now reads the table rows (data-sort-own), 16 slates backfilled. (2) ownership.py limit() squeeze moved from KNEE/TOP 25/38 to 35/40 (40 cap kept): real top-five miss 15.9 -> 13.3 on the 17 slates 12/15-1/1. A higher cap (50) tested 11.9 but needs Pearce OK.
- 1/2 trade + over-240 fix: a just-traded player (Anthony Davis to GSW) was 0 min because he had no games with his new team; now uses his own recent games. Teams over 240 now trim the bench first, then starters.
- 1/1 240 fix: projections.py now fills each team to 240 minutes after every cap step, weighted toward players with room under 36 (the bench). Dallas had been at 162.
- 12/31 slate fix: when an early DK slate locks and leaves the lobby, the night slate came back tagged "main" and merged with the locked games. projections.py now keeps teams that were "late" earlier in the day as "late".

## 1/2 OUT MINUTES GO TO THE REAL REPLACEMENT
- projections.py spread_out_minutes: a sitting player's minutes go by room left under 38 min, 1.5x to his own G/F/C position (box-score position). Starters near 34 get little; the backup and bench get most.
- Backtest on 437 box-score games with a fresh out (10/20-1/1): team minutes miss 5.46 -> 5.03 (Oct-Nov 5.57 -> 5.15, Dec-Jan 5.36 -> 4.94). Script: /tmp/minexp/bt.py (rebuild from this note if gone).
