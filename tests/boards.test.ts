// 盤のデータ（P9）と、1局ごとのランダムな選び方
import { describe, expect, it } from 'vitest';
import { boardPool, randomBoard } from '../src/core/boards';
import { mulberry32 } from '../src/core/rng';
import { SIZES, validTiles } from '../src/core/rules';
import { seo } from '../src/data';

describe('盤のデータ', () => {
  it.each(SIZES)('%s×%s：どれも180度回すと同じ・4種類が同じ数・重なりなし', (n) => {
    expect(boardPool[n].length).toBeGreaterThanOrEqual(150);
    expect(boardPool[n].every((t) => t.length === n * n && validTiles(t))).toBe(true);
    expect(new Set(boardPool[n].map((t) => t.join(''))).size).toBe(boardPool[n].length);
  });
  it('きまりに合わない盤を見つける', () => {
    const t = [...boardPool[5][0]!];
    expect(validTiles(t)).toBe(true);
    expect(validTiles(t.map((x, i) => (i === 0 ? (x + 1) % 4 : x)))).toBe(false); // 対称でない
    expect(validTiles(Array<number>(25).fill(0))).toBe(false); // 対称でも、数がそろっていない
    expect(validTiles(t.slice(1))).toBe(false);
  });
  it.each(['ja', 'en'] as const)('よくある質問（%s）の盤の枚数がデータと合っている', (l) => {
    const a = seo.pages[l].faq.map((f) => f.a).join(' ');
    for (const n of SIZES) expect(a).toContain(String(boardPool[n].length));
  });
});

describe('ランダムな盤', () => {
  it.each(SIZES)('%s×%s：番号と盤が合い、どの盤も出る', (n) => {
    const rnd = mulberry32(1);
    const seen = new Set<number>();
    for (let i = 0; i < 20000; i++) {
      const b = randomBoard(n, 0, rnd);
      if (b.tiles !== boardPool[n][b.no - 1]) throw new Error(`No.${b.no}`);
      seen.add(b.no);
    }
    expect(seen.size).toBe(boardPool[n].length);
  });
  it.each(SIZES)('%s×%s：直前の盤は出ず、残りはかたよりなく1回ずつ選べる', (n) => {
    const size = boardPool[n].length;
    for (const last of [1, 2, size - 1, size]) {
      const nos = Array.from({ length: size - 1 }, (_, i) => randomBoard(n, last, () => (i + 0.5) / (size - 1)).no);
      expect(new Set(nos).size).toBe(size - 1);
      expect(nos).not.toContain(last);
    }
  });
  it('直前の番号がおかしくても盤が出る', () => {
    for (const last of [-1, 0, 1.5, 9999, NaN, 'x' as unknown as number, null as unknown as number])
      for (const r of [0, 0.999999]) expect(randomBoard(5, last, () => r).tiles).toHaveLength(25);
  });
});
