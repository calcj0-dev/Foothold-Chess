import { describe, expect, it } from 'vitest';
import type { Kind, Reason, Side } from '../src/core/rules';
import { config, dataErrors, messages, portalUrl, seo, validateData } from '../src/data';
import { initLocale } from '../src/i18n';
import { endText, shareText, type Outcome } from '../src/share/share';
import { pieceSvg, tileSvg } from '../src/ui/art';

const end = (winner: Side | null, reason: Reason, o: Partial<Outcome> = {}): Outcome => ({ winner, reason, ply: 18, n: 5, seatSide: 1, log: [[0, 1, 3 as Kind, 0]], ...o });

describe('data', () => {
  it('中身に問題がない', () => expect(dataErrors()).toEqual([]));
  it('こわれた data を見つける', () => {
    expect(validateData({ ...config, tiles: config.tiles.slice(1) }, messages, seo)).toEqual(['config.tiles が4つの絵でない']);
    expect(validateData({ ...config, boards: { ...config.boards, 5: { ...config.boards[5], layout: ['c1', 'c1', 'd1', 'a2', 'e2'] } } }, messages, seo)).toEqual(['config.boards.5 の並びがおかしい']);
    expect(validateData({ ...config, daily: { epoch: '' } }, messages, seo)).toEqual(['config.daily.epoch がおかしい']);
    expect(validateData(config, messages, seo, { 5: [Array<number>(25).fill(0)], 7: [] })).toEqual(['boards5.json の盤がおかしい', 'boards7.json の盤がおかしい']);
    expect(validateData(config, { ja: messages.ja, en: { ...messages.en, start: '' } }, seo)).toContain('i18n.en.start が空');
    const { start: _, ...rest } = messages.en;
    expect(validateData(config, { ja: messages.ja, en: rest }, seo)).toContain('i18n.en に start が無い');
  });
  it('まとめサイトのリンク', () => expect(portalUrl('title')).toBe('https://app-lab-rust.vercel.app/?utm_source=foothold-chess&utm_medium=referral&utm_campaign=title'));
  it('日英で差しこむ印がそろっている', () => {
    const marks = (s: string) => [...s.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort();
    for (const k of Object.keys(messages.ja) as (keyof typeof messages.ja)[]) expect(marks(messages.en[k]), k).toEqual(marks(messages.ja[k]));
  });
});

describe('シェアの文（D10）', () => {
  const H5 = '足もと将棋 今日の盤 12/26・5×5：';
  const H7 = '足もと将棋 今日の盤 12/26・7×7：';
  it.each([
    ['strong', end(1, 'king'), `${H5}「つよい」CPU に18手で勝った！ 決め手は桂馬のマスから王取り（後手） #足もと将棋`],
    ['easy', end(0, 'reach', { seatSide: 0 }), `${H5}「やさしい」CPU に18手で勝った！ 王が奥の段まで逃げきった（先手） #足もと将棋`],
    ['easy', end(1, 'nomove'), `${H5}「やさしい」CPU に18手で勝った！ 相手の動かせる手をなくした（後手） #足もと将棋`],
    ['normal', end(0, 'king'), `${H5}「ふつう」CPU に18手で負けた…最後は桂馬のマスから王を取られた #足もと将棋`],
    ['normal', end(0, 'reach'), `${H5}「ふつう」CPU に18手で負けた…王に奥の段まで逃げきられた #足もと将棋`],
    ['normal', end(0, 'nomove'), `${H5}「ふつう」CPU に18手で負けた…動かせる手がなくなった #足もと将棋`],
    ['normal', end(null, 'repeat'), `${H5}「ふつう」CPU と18手、同じ形が3回で引き分け #足もと将棋`],
    ['normal', end(null, 'maxply', { n: 7, ply: 300 }), `${H7}「ふつう」CPU と300手まで戦って引き分け #足もと将棋`],
    ['two', end(1, 'king', { n: 7 }), `${H7}2人対戦、18手で後手の勝ち（桂馬のマスから王取り） #足もと将棋`],
    ['two', end(null, 'repeat'), `${H5}2人対戦、18手、同じ形が3回で引き分け #足もと将棋`],
    ['two', end(null, 'maxply', { ply: 200 }), `${H5}2人対戦、200手まで戦って引き分け #足もと将棋`],
  ] as const)('%s', (mode, st, want) => expect(shareText(st, mode, '12/26', 'ja')).toBe(want));
  it('英語はハッシュタグなし', () => expect(shareText(end(1, 'king'), 'strong', '12/26', 'en')).toBe("Foothold Chess, today's board 12/26 5×5: beat the Strong CPU in 18 moves – king taken from a Knight square (Second)"));
  it('終わり方の一言：勝った側と負けた側で変わり、終わり方ごとに違う', () => {
    initLocale('ja');
    expect(endText({ reason: 'maxply', ply: 300 })).toBe('300手まで進んで引き分け');
    expect(new Set((['king', 'reach', 'nomove'] as const).flatMap((reason) => [endText({ reason, ply: 9 }), endText({ reason, ply: 9 }, true)])).size).toBe(6);
  });
});

describe('絵', () => {
  it('4種類の駒と、4種類のマスの絵・バッジがすべて違う', () => {
    expect(new Set(([1, 2, 3, 4] as const).map((p) => pieceSvg(p, true))).size).toBe(4);
    expect(new Set(([0, 1, 2, 3] as const).map((y) => tileSvg(y))).size).toBe(4);
    expect(new Set(([0, 1, 2, 3] as const).map((y) => pieceSvg(1, true, y))).size).toBe(4);
  });
  it('マスの点の数＝行ける向きの数（4・4・4・8）と真ん中の点', () => expect(([0, 1, 2, 3] as const).map((y) => tileSvg(y).match(/<circle/g)!.length)).toEqual([5, 5, 5, 9]));
});
