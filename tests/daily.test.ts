// 今日の盤（P9・D7）
import { describe, expect, it } from 'vitest';
import { boardPool, dailyBoard } from '../src/core/daily';
import { SIZES, validTiles } from '../src/core/rules';

const at = (s: string) => Date.parse(s);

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
});

describe('日付', () => {
  it('日本時間の0時に切り替わる（端末の時間帯に関係なく同じ）', () => {
    expect(dailyBoard(5, at('2026-12-26T23:59:59+09:00'))).toEqual({ tiles: boardPool[5][0], no: 1, date: '12/26' });
    expect(dailyBoard(5, at('2026-12-27T00:00:00+09:00'))).toEqual({ tiles: boardPool[5][1], no: 2, date: '12/27' });
    expect(dailyBoard(7, at('2026-12-26T15:00:00Z')).tiles).toBe(boardPool[7][1]);
  });
  it('年をまたいでも続き、最後まで行ったら最初の盤に戻る（No. はそのまま増える）', () => {
    expect(dailyBoard(5, at('2027-01-01T12:00:00+09:00'))).toMatchObject({ no: 7, date: '1/1' });
    const later = at('2026-12-26T12:00:00+09:00') + boardPool[7].length * 86400e3;
    expect(dailyBoard(7, later)).toMatchObject({ tiles: boardPool[7][0], no: boardPool[7].length + 1 });
  });
  it('時計が始まりの日より前でも、No.1 の盤', () => expect(dailyBoard(5, at('2020-01-01T00:00:00Z'))).toMatchObject({ tiles: boardPool[5][0], no: 1 }));
});
