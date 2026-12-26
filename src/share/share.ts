// シェアの文（D10）：「足もと将棋 今日の盤 12/26・5×5：」＋結果。盤の絵の並びは文に載せない
import type { Level } from '../core/cpu';
import type { State } from '../core/rules';
import { config, pageUrl, type Locale } from '../data';
import { getLocale, kindName, sideName, t, type MsgKey } from '../i18n';

export type Mode = Level | 'two';
export type Outcome = Pick<State, 'winner' | 'reason' | 'ply' | 'n' | 'seatSide' | 'log'>;

/** date：遊んだ盤の日付（12/26） */
export function shareText(st: Outcome, mode: Mode, date: string, loc: Locale = getLocale()): string {
  const by = st.reason === 'reach' ? 'Reach' : st.reason === 'nomove' ? 'NoMove' : 'King';
  const two = mode === 'two';
  const key: MsgKey =
    st.winner === null ? (st.reason === 'maxply' ? (two ? 'shareTwoDrawMax' : 'shareDrawMax') : two ? 'shareTwoDraw' : 'shareDraw')
    : two ? `shareTwo${by}`
    : st.winner === st.seatSide ? `shareWin${by}` : `shareLose${by}`;
  const side = two ? (st.winner ?? 0) : st.seatSide;
  const last = st.log.at(-1);
  const head = t('shareHead', { date, size: `${st.n}×${st.n}` }, loc);
  const text = t(key, { lv: t(mode, {}, loc), n: st.ply, move: last ? kindName(last[2], loc) : '', side: sideName(side, loc) }, loc);
  return [head + text, config.share.hashtag[loc]].filter(Boolean).join(' ');
}
/** 終わり方の一言。lost：見ている人が負けた */
export function endText(st: Pick<State, 'reason' | 'ply'>, lost = false): string {
  switch (st.reason) {
    case 'repeat': return t('drawRepeat');
    case 'maxply': return t('drawMax', { n: st.ply });
    case 'reach': return t(lost ? 'lostReach' : 'winReach');
    case 'nomove': return t(lost ? 'lostNoMove' : 'winNoMove');
    default: return t(lost ? 'lostKing' : 'winKing');
  }
}

export const xIntentUrl = (text: string, loc: Locale = getLocale()): string =>
  `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(pageUrl(loc))}`;

const file = (blob: Blob) => new File([blob], 'foothold-chess.png', { type: 'image/png' });
export function canShareImage(blob: Blob): boolean {
  try {
    return navigator.canShare?.({ files: [file(blob)] }) ?? false;
  } catch {
    return false;
  }
}
export async function shareWithImage(text: string, blob: Blob): Promise<void> {
  try {
    await navigator.share({ files: [file(blob)], text: `${text} ${pageUrl(getLocale())}` });
  } catch {
    // 閉じただけのときも来る。何もしない
  }
}
