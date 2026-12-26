// 絵（すべて自作の SVG のコード。AI 画像なし。P3・P5・D1・D2）：マスの絵・将棋の駒とバッジ・盤
// 駒の文字は、どの端末でも同じ形になるようフォントを使わず線で描く
import config from '../data/config.json' with { type: 'json' };
import { OFFS, sideOf, squareAt, type Cell, type Kind, type Side, type Size } from '../core/rules.ts';

const GLYPH = {
  king: 'M27 31H73 M30 53H70 M22 78H78 M50 31V78', // 王
  jewel: 'M27 31H73 M30 53H70 M22 78H78 M50 31V78 M62 61L69 69', // 玉
  soldier: 'M64 24Q50 30 34 32 M35 31V63 M35 46H72 M58 46V63 M18 63H82 M40 70Q34 80 23 86 M60 70Q67 80 78 86', // 兵
};
const SHAPE = 'M50 7 L80 20 L89 93 L11 93 L20 20Z';

/** その動きで行けるマスの形を点で（D1）。step：1マス分の間隔 */
const dots = (y: Kind, cx: number, cy: number, step: number, r: number): string =>
  OFFS[y]!.map(([dr, dc]) => `<circle cx="${cx + dc * step}" cy="${cy - dr * step}" r="${r}" fill="${config.tiles[y]!.color}"/>`).join('');

/** マスの絵の中身（100×100）：動きの色の薄い地に、行き先の点。矢印は使わない（P5②）。big：説明用で点を大きく */
export function tileBody(y: Kind, big = false): string {
  const t = config.tiles[y]!;
  return (
    `<rect x="1.5" y="1.5" width="97" height="97" rx="8" fill="${t.bg}" stroke="${t.color}" stroke-width="3"/>` +
    `<circle cx="50" cy="50" r="6" fill="${t.color}" opacity=".3"/>` +
    dots(y, 50, 50, y === 2 ? 19 : 17, big ? 8 : 7.5)
  );
}
export const tileSvg = (y: Kind, big = false): string => `<svg class="tile" viewBox="0 0 100 100" aria-hidden="true">${tileBody(y, big)}</svg>`;

/** 駒の中身（100×100）。up：とがった方が上 */
export function pieceBody(p: Cell, up: boolean): string {
  const side = sideOf(p) as Side;
  const king = p === 2 || p === 4;
  const edge = config.sides[side]!.color;
  const glyph = king ? (side === 0 ? GLYPH.king : GLYPH.jewel) : GLYPH.soldier;
  const s = king ? 0.94 : 0.82;
  return (
    `<g transform="rotate(${up ? 0 : 180} 50 50) translate(50 52) scale(${s}) translate(-50 -52)">` +
    `<path d="${SHAPE}" fill="#5a3712" opacity=".35" transform="translate(${up ? '1 4' : '-1 -4'})"/>` +
    `<path d="${SHAPE}" fill="#efcd92" stroke="#84541f" stroke-width="2.5" stroke-linejoin="round"/>` +
    `<path d="M50 11 L77 22.5 L78 30 L50 18 L22 30 L23 22.5Z" fill="#fff3d3" opacity=".75"/>` +
    `<path d="M12.6 82 H87.4 L88.6 92 H11.4Z" fill="${edge}"/>` +
    `<path d="${glyph}" transform="translate(50 50) scale(.66 .72) translate(-50 -56)" fill="none" stroke="#2b1a0c" stroke-width="${king ? 9 : 7.5}" stroke-linecap="round" stroke-linejoin="round"/></g>`
  );
}
/** 足もとのバッジ（D2）：駒の右上に、立っているマスの絵の小さな丸 */
export const badgeBody = (y: Kind): string =>
  `<circle cx="80" cy="20" r="18.5" fill="#fff" stroke="${config.tiles[y]!.color}" stroke-width="3.5"/>${dots(y, 80, 20, y === 2 ? 5.6 : y === 3 ? 5.8 : 7, 3)}`;
/** 駒。y：立っているマスの絵（バッジを付ける） */
export const pieceSvg = (p: Cell, up: boolean, y?: Kind): string => `<svg class="piece" viewBox="0 0 100 100" aria-hidden="true">${pieceBody(p, up)}${y === undefined ? '' : badgeBody(y)}</svg>`;

/** 盤の絵 500×500（タイトル・シェア画像・og.png）。last：最後に動いた先 */
export function boardSvg(b: readonly Cell[], tiles: readonly Kind[], n: Size, seat: Side, last = -1, px = 0): string {
  const cz = 476 / n;
  const gap = n === 7 ? 3 : 6;
  const cells = b.map((_, i) => {
    const s = squareAt(i, n, seat);
    const p = b[s]!;
    const w = cz - gap;
    const at = `translate(${12 + (i % n) * cz + gap / 2} ${12 + Math.floor(i / n) * cz + gap / 2}) scale(${w / 100})`;
    const mark = s === last ? '<rect x="1" y="1" width="98" height="98" rx="8" fill="none" stroke="#6b4a00" stroke-width="7"/><rect x="4" y="4" width="92" height="92" rx="6" fill="none" stroke="#f5c400" stroke-width="7"/>' : '';
    return `<g transform="${at}">${tileBody(tiles[s]!)}${mark}${p ? pieceBody(p, sideOf(p) === seat) + badgeBody(tiles[s]!) : ''}</g>`;
  });
  const size = px ? ` xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}"` : '';
  return `<svg class="board-art"${size} viewBox="0 0 500 500" aria-hidden="true"><rect width="500" height="500" rx="24" fill="#a8713a"/><rect x="5" y="5" width="490" height="490" rx="20" fill="#c08b50"/>${cells.join('')}</svg>`;
}
