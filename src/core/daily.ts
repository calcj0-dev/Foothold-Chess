// 今日の盤（P9・D7）：日本時間の0時に切り替わり、世界中で同じ日に同じ盤。合格した盤を日付の順に出し、最後まで行ったら最初に戻る
import config from '../data/config.json' with { type: 'json' };
import boards5 from '../data/boards5.json' with { type: 'json' };
import boards7 from '../data/boards7.json' with { type: 'json' };
import type { Kind, Size } from './rules.ts';

const DAY = 86400e3;
const JST = 9 * 3600e3;
export type Daily = { tiles: readonly Kind[]; no: number; date: string };

export const boardPool: Record<Size, readonly (readonly Kind[])[]> = {
  5: boards5.boards.map((b) => b.tiles as Kind[]),
  7: boards7.boards.map((b) => b.tiles as Kind[]),
};
/** 日本時間で epoch（No.1 の日）から何日たったか */
export const dayIndex = (now: number): number => Math.floor((now + JST) / DAY) - Math.floor(Date.parse(`${config.daily.epoch}T00:00:00Z`) / DAY);

export function dailyBoard(n: Size, now: number = Date.now()): Daily {
  const i = Math.max(0, dayIndex(now)); // 時計がずれていて epoch より前なら、No.1 の盤
  const pool = boardPool[n];
  const d = new Date(now + JST);
  return { tiles: pool[i % pool.length]!, no: i + 1, date: `${d.getUTCMonth() + 1}/${d.getUTCDate()}` };
}
