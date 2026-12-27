// 自動対戦：sim/strength.js（参照実装の JS 版）と同じ種・順番・盤で、同じ数字になるか
import { expect, it } from 'vitest';
import { playCpuGame, type Level } from '../../src/core/cpu';
import { boardPool } from '../../src/core/boards';
import type { Side, Size } from '../../src/core/rules';

export function battle(a: Level, b: Level, n: Size, games: number): [a: number, b: number, draw: number] {
  const got: [number, number, number] = [0, 0, 0];
  for (let i = 0; i < games; i++) {
    const pool = boardPool[n];
    // 考える時間は 1分にのばす（時間で区切られると、毎回同じ数字にならないため）
    const st = playCpuGame([a, b], 500 + i, pool[i % pool.length]!, (i % 2) as Side, 60000);
    got[st.winner === null ? 2 : st.winner === st.seatSide ? 0 : 1]++;
  }
  return got;
}
export const exact = (a: Level, b: Level, n: Size, games: number, want: [number, number, number]) =>
  it(`${n}×${n} ${games}局 ${a} 対 ${b}`, { timeout: 120000 }, () => expect(battle(a, b, n, games)).toEqual(want));
