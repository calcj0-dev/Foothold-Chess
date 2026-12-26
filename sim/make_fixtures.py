"""TS のテスト用の答えを作る（合格した盤で CPU 対局 230 局を、並列で）。使い方：python sim/make_fixtures.py → tests/fixtures/crosscheck-230.json"""
import json, os, random
from multiprocessing import Pool
from rules import *
here = os.path.dirname(os.path.abspath(__file__)); data = os.path.join(here, '..', 'src', 'data')
BOARDS = {n: json.load(open(os.path.join(data, f'boards{n}.json'), encoding='utf-8'))['boards'] for n in (5, 7)}

def play(c):
    st = play_cpu_game(c['lv'], c['seed'], BOARDS[c['n']][c['b']]['tiles'])
    return {**c, 'lv': ['strong6' if x == 'strong' else x for x in c['lv']], 'log': [list(x) for x in st['log']], 'winner': st['winner'], 'reason': st['reason'], 'seat': st['seat_side']}

if __name__ == '__main__':
    rr = random.Random(84); cases = []
    for g in range(230):
        n = 7 if g >= 200 else 5
        lv = [rr.choice(['easy', 'normal']), rr.choice(['easy', 'normal'])]
        if g < 6: lv = [rr.choice(['easy', 'normal']), 'strong']
        cases.append({'n': n, 'b': rr.randrange(len(BOARDS[n])), 'lv': lv, 'seed': rr.randrange(1, 10**9)})
    with Pool(max(2, (os.cpu_count() or 4) // 2)) as pool: out = pool.map(play, cases, chunksize=1)
    with open(os.path.join(here, '..', 'tests', 'fixtures', 'crosscheck-230.json'), 'w', encoding='utf-8') as f: json.dump(out, f, separators=(',', ':'))
    print(f'{len(out)} games')
