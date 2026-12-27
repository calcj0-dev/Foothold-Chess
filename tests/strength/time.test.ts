// 「つよい」の1手は 1.5 秒で区切る（D5）
import { expect, it } from 'vitest';
import { cpuMove } from '../../src/core/cpu';
import { boardPool } from '../../src/core/boards';
import { move, newGame } from '../../src/core/rules';

it.each([5, 7] as const)('%s×%s：つよいの1手が 1.5 秒ほどで終わる', { timeout: 30000 }, (n) => {
  const st = newGame(3, boardPool[n][0]!, 0);
  for (let i = 0; i < 8 && !st.over; i++) {
    const t = Date.now();
    const r = cpuMove(st, 'strong');
    expect(Date.now() - t).toBeLessThan(1700);
    move(st, r.move);
  }
});
it('時間が来たら、読み終えた深さの手を返す', () => {
  const r = cpuMove(newGame(3, boardPool[7][0]!, 0), 'strong', 5);
  expect(r.depth).toBeLessThan(6);
  expect(r.move).toHaveLength(3);
});
