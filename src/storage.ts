// 端末への保存：音・相手・盤の大きさ・直前に遊んだ盤の番号だけ（言語はページで決まる）。使えない環境でも止まらない
import type { Size } from './core/rules';

const PREFIX = 'foothold-chess.';
export type StorageKey = 'sound' | 'opp' | 'size' | 'last5' | 'last7';

export function load<T>(key: StorageKey, fallback: T): T {
  try {
    const v = localStorage.getItem(PREFIX + key);
    return v === null ? fallback : (JSON.parse(v) as T);
  } catch {
    return fallback;
  }
}
export function save(key: StorageKey, value: unknown): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // 保存できなくても遊べる
  }
}

// 直前に遊んだ盤の番号。保存できない環境でも、ページを開いているあいだは覚えておく
const last: Partial<Record<Size, number>> = {};
export const lastBoard = (n: Size): number => last[n] ?? load<number>(`last${n}`, 0);
export function rememberBoard(n: Size, no: number): void {
  last[n] = no;
  save(`last${n}`, no);
}
