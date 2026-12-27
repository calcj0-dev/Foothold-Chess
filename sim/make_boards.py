"""ashimoto gen の出力（1行1枚）を、アプリが読む src/data/boards5.json・boards7.json にまとめる。
使い方：
  ./ashimoto gen 5 400 9 0 60 5 84 > boards5.jsonl
  ./ashimoto gen 7 370 9 10 40 5 84 > boards7.jsonl
  python3 make_boards.py boards5.jsonl boards7.jsonl
遊ぶ盤は、この中から1局ごとにランダムに選ぶ（src/core/boards.ts）。画面の「盤 No.」は並び順の番号なので、足すときは後ろに足す"""
import json, os, sys
here = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, here)
from rules import valid_tiles
out = os.path.join(os.path.dirname(here), 'src', 'data')
for path in sys.argv[1:]:
    rows = [json.loads(l) for l in open(path, encoding='utf-8') if l.strip()]
    n = rows[0]['n']; seen = set(); boards = []
    for r in rows:
        t = tuple(r['tiles'])
        if t in seen or not valid_tiles(r['tiles']): continue
        seen.add(t); boards.append({'id': len(boards), 'tiles': r['tiles'], 'senteRate': r['senteRate']})
    doc = {'note': f'{n}×{n} の合格した盤（9手以内の必勝なし・CPU 同士5手読み {rows[0]["games"]}局で先手の勝率 40〜60%）。絵 0=直進1 1=斜め1 2=直進2 3=桂馬、マス番号＝段×{n}＋筋（段0＝先手の手前）',
           'n': n, 'gamesPerBoard': rows[0]['games'], 'count': len(boards), 'boards': boards}
    json.dump(doc, open(os.path.join(out, f'boards{n}.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(f'boards{n}.json：{len(boards)} 枚')
