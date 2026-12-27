// ルールのテスト。姉妹作のテストケース（IDEA-078）を「マスの絵で動く」形に読みかえ、引き継ぎ文書 6章で必須とされたものを入れた
import { describe, expect, it } from 'vitest';
import { cpuMove, material } from '../src/core/cpu';
import { boardPool } from '../src/core/boards';
import { mulberry32 } from '../src/core/rng';
import { canCaptureKing, initialBoard, KINDS, legal, maxPly, move, newGame, SIZES, squareAt, squareOf, stateFrom, targets, threatKinds, type Cell, type Kind, type Side, type Size, type State } from '../src/core/rules';

const [S1, D1, S2, KN] = [0, 1, 2, 3] as const;
const sq = (s: string, n: Size = 5) => squareOf(s, n);
/** pieces：駒の場所、on：マスの絵（書かないマスは base） */
function pos(pieces: Record<string, Cell>, on: Record<string, Kind> = {}, o: { turn?: Side; n?: Size; ply?: number; base?: Kind } = {}): State {
  const { turn = 0, n = 5, ply = 5, base = S1 } = o;
  const board = Array<Cell>(n * n).fill(0);
  for (const [k, p] of Object.entries(pieces)) board[sq(k, n)] = p;
  const tiles = Array<Kind>(n * n).fill(base);
  for (const [k, y] of Object.entries(on)) tiles[sq(k, n)] = y;
  return stateFrom({ board, tiles, turn, ply, seatSide: 0, rnd: mulberry32(1) });
}
const names = (s: string, n: Size = 5) => new Set(s.split(' ').filter(Boolean).map((x) => sq(x, n)));
const to = (st: State, a: string) => new Set(legal(st).filter((m) => m[0] === sq(a, st.n)).map((m) => m[1]));
const go = (st: State, a: string, b: string) => move(st, [sq(a, st.n), sq(b, st.n), st.tiles[sq(a, st.n)]!]);
const end = (st: State) => [st.over, st.winner, st.reason];

describe('はじめ', () => {
  it('並びと手番', () => {
    const st = newGame(1, boardPool[5][0]!, 0);
    expect(st.board).toEqual(pos({ c1: 2, b1: 1, d1: 1, a2: 1, e2: 1, c5: 4, b5: 3, d5: 3, a4: 3, e4: 3 }).board);
    expect(st.turn).toBe(0);
  });
  it('7×7 の並び：王は真ん中の筋、点対称', () => {
    const p: Record<string, Cell> = { d1: 2, d7: 4 };
    for (const s of 'b1 c1 e1 f1 a2 g2'.split(' ')) p[s] = 1;
    for (const s of 'f7 e7 c7 b7 g6 a6'.split(' ')) p[s] = 3;
    expect(initialBoard(7)).toEqual(pos(p, {}, { n: 7 }).board);
  });
  it('先手・後手はランダム（D9）', () => {
    const c = Array.from({ length: 1000 }, (_, i) => newGame(i + 1, boardPool[5][0]!).seatSide as number).reduce((a, b) => a + b, 0);
    expect(c).toBe(496); // 参照実装と同じ
  });
  it('先手の最初の一手に制限はなく、どの駒も足もとの絵で動く', () => {
    const st = newGame(1, boardPool[5][0]!, 0);
    expect(new Set(legal(st).map((m) => m[2])).size).toBeGreaterThan(1);
    expect(legal(st).every((m) => m[2] === st.tiles[m[0]])).toBe(true);
  });
});

describe('4種類の動き×盤の端', () => {
  it.each([
    [S1, 'c3', 'c4 c2 b3 d3'], [D1, 'c3', 'b4 d4 b2 d2'], [S2, 'c3', 'c5 c1 a3 e3'], [KN, 'c3', 'b5 d5 a4 e4 a2 e2 b1 d1'],
    [S1, 'a3', 'a4 a2 b3'], [D1, 'a3', 'b4 b2'], [S2, 'a3', 'a5 a1 c3'], [KN, 'a3', 'b5 c4 c2 b1'],
    [S1, 'a1', 'a2 b1'], [D1, 'a1', 'b2'], [S2, 'a1', 'a3 c1'], [KN, 'a1', 'b3 c2'],
  ] as const)('動き%s・%s', (y, from, want) => expect(to(pos({ [from]: 1, e1: 2, e5: 4 }, { [from]: y }), from)).toEqual(new Set([...names(want)].filter((s) => s !== sq('e1')))));
  it('自分の駒のマスには行けない', () => expect(to(pos({ c3: 1, c4: 1, a1: 2, e5: 4 }), 'c3')).toEqual(names('c2 b3 d3')));
  it('どの動きも逆向きに戻れる（王に届くかを逆からたどる前提）', () => {
    for (const n of SIZES) for (const y of KINDS) targets(n)[y]!.forEach((ts, f) => ts.forEach((t) => expect(targets(n)[y]![t]).toContain(f)));
  });
});

describe('とびこえ', () => {
  it('直進2は相手の駒も自分の駒もとびこす', () => {
    for (const p of [1, 3] as const) expect(to(pos({ c1: 1, c2: p, a1: 2, e5: 4 }, { c1: S2 }), 'c1')).toContain(sq('c3'));
  });
  it('桂馬はまわりが埋まっていてもとびこす', () => {
    expect(to(pos({ b1: 1, b2: 3, c2: 3, a2: 1, a1: 2, c1: 3, e5: 4 }, { b1: KN }), 'b1')).toEqual(names('a3 c3 d2'));
  });
  it('とびこした駒は取られず、行き先の駒だけ取る', () => {
    const st = pos({ c1: 1, c2: 3, c3: 3, a1: 2, e5: 4 }, { c1: S2 });
    go(st, 'c1', 'c3');
    expect([st.board[sq('c2')], st.board[sq('c3')]]).toEqual([3, 1]);
  });
});

describe('足もとの絵', () => {
  it('動いた先のマスの絵で、次の動きが変わる', () => {
    const st = pos({ b2: 1, a1: 2, e5: 4, e1: 3 }, { b2: S1, b3: KN });
    expect(to(st, 'b2')).toEqual(names('b1 b3 a2 c2'));
    go(st, 'b2', 'b3');
    go(st, 'e1', 'd1');
    expect(to(st, 'b3')).toEqual(names('a5 c5 d4 d2 c1')) // a1 は自分の王;
  });
  it('王もマスの絵で動く', () => {
    for (const [y, want] of [[S1, 'c2 b1 d1'], [D1, 'b2 d2'], [S2, 'c3 a1 e1'], [KN, 'b3 d3 a2 e2']] as const) expect(to(pos({ c1: 2, e5: 4 }, { c1: y }), 'c1')).toEqual(names(want));
  });
  it('足もとの絵とちがう動きはできない', () => {
    const st = pos({ c3: 1, a1: 2, e5: 4 }, { c3: S1 });
    expect(() => move(st, [sq('c3'), sq('d4'), D1])).toThrow();
    expect(() => move(st, [sq('c3'), sq('c4'), D1])).toThrow();
  });
  it('盤の絵は対局中は変わらない', () => {
    const tiles = boardPool[5][3]!;
    const before = [...tiles];
    const st = newGame(3, tiles);
    while (!st.over) move(st, cpuMove(st, 'easy').move);
    expect(st.tiles).toEqual(before);
  });
});

describe('取る・奥の段', () => {
  it('駒を取る・王を取れば勝ち', () => {
    const a = pos({ c3: 1, c4: 3, a1: 2, e5: 4, a5: 3 });
    go(a, 'c3', 'c4');
    expect([a.board.filter((p) => p === 3).length, a.over]).toEqual([1, false]);
    const b = pos({ c3: 1, c4: 4, a1: 2, a5: 3 });
    go(b, 'c3', 'c4');
    expect(end(b)).toEqual([true, 0, 'king']);
  });
  it('奥の段に着いた王を、相手が取れなければすぐ勝ち', () => {
    const st = pos({ c4: 2, a1: 1, e2: 4, e1: 3 });
    go(st, 'c4', 'c5');
    expect(end(st)).toEqual([true, 0, 'reach']);
  });
  it('取られれば負け、取れるのに取らなければ勝ち', () => {
    const make = () => {
      const st = pos({ c4: 2, a1: 1, e5: 4, d4: 3 }, { d4: D1 });
      go(st, 'c4', 'c5');
      expect([st.over, st.pendingReach]).toEqual([false, 0]);
      return st;
    };
    const a = make();
    go(a, 'd4', 'c5');
    expect(end(a)).toEqual([true, 1, 'king']);
    const b = make();
    go(b, 'd4', 'e3');
    expect(end(b)).toEqual([true, 0, 'reach']);
  });
  it('となりにいても、足もとの絵で届かなければ取れない → 王の側の勝ち', () => {
    const st = pos({ c4: 2, a1: 1, e3: 4, d4: 3 }, { d4: S1 });
    go(st, 'c4', 'c5');
    expect(end(st)).toEqual([true, 0, 'reach']);
  });
  it('後手の奥は1段、7×7 の先手の奥は7段', () => {
    const a = pos({ c2: 4, a5: 3, e3: 2, e5: 1 }, {}, { turn: 1 });
    go(a, 'c2', 'c1');
    expect(end(a)).toEqual([true, 1, 'reach']);
    const b = pos({ d6: 2, a1: 1, g3: 4, g2: 3 }, {}, { n: 7 });
    go(b, 'd6', 'd7');
    expect(end(b)).toEqual([true, 0, 'reach']);
  });
});

describe('引き分け・動かせる手がない', () => {
  it('同じ局面（盤と手番）3回で引き分け', () => {
    const st = pos({ a1: 2, b1: 1, e5: 4, d5: 3 });
    const seq = [['b1', 'b2'], ['d5', 'd4'], ['b2', 'b1'], ['d4', 'd5']] as const;
    let n = 0;
    while (!st.over && n < 20) {
      const [a, b] = seq[n++ % 4]!;
      go(st, a, b);
    }
    expect([n, ...end(st)]).toEqual([8, true, null, 'repeat']);
  });
  it.each([[5, 200], [7, 300]] as const)('%s×%s：手数の上限で引き分け', (n, max) => {
    expect(maxPly(n)).toBe(max);
    const st = pos({ a1: 2, b1: 1, e5: 4, d5: 3 }, {}, { n, ply: max - 1 });
    go(st, 'b1', 'b2');
    expect(end(st)).toEqual([true, null, 'maxply']);
  });
  it('自分の駒どうしでふさがり、動かせる手がなければ負け', () => {
    // 後手は斜め1のマス（市松の片方）を全部うめているので、どの駒の行き先も自分の駒
    const dark = 'a5 c5 e5 b4 d4 a3 c3 e3 b2 d2 a1 c1 e1'.split(' ');
    const pieces = Object.fromEntries(dark.map((s) => [s, s === 'a5' ? 4 : 3])) as Record<string, Cell>;
    const st = pos({ ...pieces, b1: 2 }, Object.fromEntries(dark.map((s) => [s, D1])));
    go(st, 'b1', 'b2'); // 王が b2 を取ると、となりの駒が取り返せるので続く
    expect(st.over).toBe(false);
    const stuck = pos({ ...pieces, b1: 2 }, Object.fromEntries(dark.map((s) => [s, D1])), { turn: 1 });
    expect(end(stuck)).toEqual([true, 0, 'nomove']);
  });
});

describe('王の印・CPU', () => {
  it('王に届く動きは、相手の駒の足もとの絵で決まる', () => {
    const p = { c1: 2, c3: 3, a5: 4, e5: 1 } as const;
    const yes = pos(p, { c3: S2 });
    expect(threatKinds(yes.board, yes.tiles, 0)).toEqual([S2]);
    expect(canCaptureKing(yes.board, yes.tiles, 1)).toBe(true);
    const no = pos(p, { c3: S1 });
    expect(threatKinds(no.board, no.tiles, 0)).toEqual([]);
    expect(canCaptureKing(no.board, no.tiles, 1)).toBe(false);
  });
  it('どの強さでも王を取れれば取る', () => {
    for (const lv of ['easy', 'normal', 'strong'] as const) for (let s = 1; s < 5; s++) expect(cpuMove({ ...pos({ c3: 1, c4: 4, a1: 2, a5: 3 }), rnd: mulberry32(s) }, lv).move).toEqual([sq('c3'), sq('c4'), S1]);
  });
  it('ふつうは、王をねらう駒を取って守る', () => {
    for (let s = 1; s < 6; s++) expect(cpuMove({ ...pos({ a1: 2, b1: 1, b2: 3, e5: 4 }, { b2: D1 }), rnd: mulberry32(s) }, 'normal').move[1]).toBe(sq('b2'));
  });
  it('形勢は 7×7 だけ王の進み具合も見る（D5）', () => {
    expect(material(initialBoard(7), 0)).toBe(0);
    expect(material(pos({ a3: 2, g7: 4 }, {}, { n: 7 }).board, 0)).toBe(20);
    expect(material(pos({ a3: 2, e5: 4 }).board, 0)).toBe(0);
  });
  it('自分の側が下（後手なら180度回る）', () => {
    expect([squareAt(0, 5, 0), squareAt(24, 5, 0), squareAt(0, 5, 1), squareAt(24, 5, 1)]).toEqual([sq('a5'), sq('e1'), sq('e1'), sq('a5')]);
  });
});
