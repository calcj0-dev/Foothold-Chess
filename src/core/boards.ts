// 盤を選ぶ：合格した盤（5×5・7×7）から1局ごとにランダムに1枚。直前に遊んだ盤は出さない
import boards5 from '../data/boards5.json' with { type: 'json' };
import boards7 from '../data/boards7.json' with { type: 'json' };
import type { Kind, Size } from './rules.ts';

/** no：盤の番号（1から。盤のデータの並び順） */
export type Board = { tiles: readonly Kind[]; no: number };

export const boardPool: Record<Size, readonly (readonly Kind[])[]> = {
  5: boards5.boards.map((b) => b.tiles as Kind[]),
  7: boards7.boards.map((b) => b.tiles as Kind[]),
};

/** last：直前に遊んだ盤の番号（なければ 0） */
export function randomBoard(n: Size, last = 0, rnd: () => number = Math.random): Board {
  const pool = boardPool[n];
  const skip = Number.isInteger(last) && last >= 1 && last <= pool.length && pool.length > 1;
  let i = Math.floor(rnd() * (pool.length - (skip ? 1 : 0)));
  if (skip && i >= last - 1) i++; // 直前の盤をとばす
  return { tiles: pool[i]!, no: i + 1 };
}
