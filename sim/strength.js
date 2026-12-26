// 強さと考える時間の確認：合格した盤で CPU どうしの自動対戦。使い方：node strength.js [局数] [盤 5|7]
const R = require('./core.js'); const N = +process.argv[2] || 50, BN = +process.argv[3] || 5;
const boards = require('../src/data/boards' + BN + '.json').boards;
const J = { easy: 'やさしい', normal: 'ふつう', strong: 'つよい' };
const out = []; let worst = 0; const depths = {};
for (const [a, b] of [['normal', 'easy'], ['strong', 'easy'], ['strong', 'normal']]) {
  let wa = 0, wb = 0, d = 0, plies = 0;
  for (let i = 0; i < N; i++) {
    const st = R.newGame(500 + i, boards[i % boards.length].tiles, i % 2); const lv = [a, b];
    while (!st.over) { const seat = st.turn === st.seatSide ? 0 : 1; const t = Date.now(); const m = R.cpuMove(st, lv[seat]); const ms = Date.now() - t;
      if (lv[seat] === 'strong') { worst = Math.max(worst, ms); const k = st.lastSearch ? st.lastSearch.depth : 'k'; depths[k] = (depths[k] || 0) + 1; st.lastSearch = null; }
      R.move(st, m); }
    plies += st.ply; if (st.winner === null) d++; else if (st.winner === st.seatSide) wa++; else wb++;
  }
  out.push({ a: J[a], b: J[b], wa, wb, d, avgPly: +(plies / N).toFixed(1) });
}
console.log(JSON.stringify({ N, board: BN, out, worstStrongMoveMs: worst, depthReached: depths }));
