const { test } = require('node:test');
const assert = require('node:assert/strict');
const mine = require('../.test-build/games/mines');
const dice = require('../.test-build/games/dice');
const cards = require('../.test-build/games/cards');

const config = { rows: 5, cols: 5, mines: 1 };
const first = () => {
  const game = mine.newGame(config);
  mine.reveal(game, 0, () => 0.999);
  return game;
};

test('neighbors do not wrap across row edges', () => {
  assert.deepEqual(mine.neighbors(config, 0), [1, 5, 6]);
  assert.deepEqual(mine.neighbors(config, 4), [3, 8, 9]);
  assert.equal(mine.neighbors(config, 12).length, 8);
});
test('protected first cell, exact count, flood and correctly calculated corners', () => {
  const game = mine.newGame({ rows: 9, cols: 9, mines: 10 });
  mine.reveal(game, 0, () => 0.91);
  assert.equal(game.cells[0].adjacent, 0);
  assert.equal(game.cells.filter(c => c.mine).length, 10);
  assert.ok(game.cells.filter(c => c.open).length > 1);
  game.cells.forEach((cell, i) => assert.equal(cell.adjacent, mine.neighbors(game.config, i).filter(j => game.cells[j].mine).length));
});
test('maximum density falls back to protecting the selected cell', () => {
  const game = mine.newGame({ rows: 5, cols: 5, mines: 24 });
  mine.reveal(game, 0);
  assert.equal(game.cells[0].mine, false);
  assert.equal(game.status, 'won');
});
test('flags block revealing, repeated reveals are inert and chording needs the exact flag count', () => {
  const game = mine.newGame({ rows: 5, cols: 5, mines: 24 });
  assert.equal(mine.flag(game, 1), true);
  assert.equal(mine.reveal(game, 1), false);
  assert.equal(mine.reveal(game, 0), true);
  assert.equal(mine.reveal(game, 0), false);
  assert.equal(mine.chord(game, 0), false);
});
test('correctly marked number chords to victory and wrong flags can cause a loss', () => {
  function board() {
    const game = mine.newGame({ rows: 5, cols: 5, mines: 2 });
    game.cells[23].mine = true;
    game.cells[24].mine = true;
    game.cells.forEach((cell, i) => {
      cell.open = i !== 19 && !cell.mine;
      cell.adjacent = mine.neighbors(game.config, i).filter(j => game.cells[j].mine).length;
    });
    game.status = 'playing';
    return game;
  }
  const good = board();
  assert.equal(good.status, 'playing');
  mine.flag(good, 23);
  assert.equal(mine.chord(good, 18), false);
  mine.flag(good, 24);
  assert.equal(mine.chord(good, 17), false);
  assert.equal(mine.chord(good, 18), true);
  assert.equal(good.status, 'won');

  const bad = board();
  mine.flag(bad, 19);
  mine.flag(bad, 23);
  mine.chord(bad, 18);
  assert.equal(bad.status, 'lost');
  assert.equal(bad.cells[24].open, true);
});
test('stored board round trips and damaged state is rejected', () => {
  const game = first();
  game.elapsed = 12345;
  assert.deepEqual(mine.restoreGame(JSON.parse(JSON.stringify(game))), game);
  assert.equal(mine.restoreGame({ ...game, cells: [] }), null);
  assert.equal(mine.restoreGame({ ...game, elapsed: -1 }), null);
});
test('custom board bounds and board kind', () => {
  assert.equal(mine.validConfig({ rows: 4, cols: 30, mines: 12 }), false);
  assert.equal(mine.validConfig({ rows: 24, cols: 30, mines: 719 }), true);
  assert.equal(mine.validConfig({ rows: 24, cols: 31, mines: 720 }), false);
});
test('all six die faces have the correct number of pips and counts are bounded', () => {
  assert.deepEqual(dice.pipLayouts.map(pips => pips.length), [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(dice.rollDice(5, () => 0), [1, 1, 1, 1, 1]);
  assert.deepEqual(dice.rollDice(6, () => 0.99999), [6, 6, 6, 6, 6, 6]);
  assert.throws(() => dice.rollDice(7), RangeError);
});
test('revealing and covering never changes rolled values', () => {
  const roll = dice.newRoll(5, true, () => 0.51);
  const revealed = dice.toggleCup(roll);
  assert.equal(revealed.covered, false);
  assert.equal(dice.toggleCup(revealed).covered, true);
  assert.equal(revealed.values, roll.values);
  assert.equal(revealed.orientations, roll.orientations);
  assert.equal(dice.toggleCup(null), null);
});

test('all 24 dice orientations have six unique faces and the result is the top face', () => {
  const orientations = [];
  for (let index = 0; index < 24; index++) {
    const roll = dice.newRoll(1, false, () => (index + 0.5) / 24);
    const pose = roll.orientations[0];
    assert.deepEqual(Object.values(pose).sort((a,b) => a-b), [1,2,3,4,5,6]);
    assert.equal(pose.top + pose.bottom, 7);
    assert.equal(pose.front + pose.back, 7);
    assert.equal(pose.right + pose.left, 7);
    assert.equal(roll.values[0], pose.top);
    orientations.push(pose);
  }
  assert.equal(new Set(orientations.map(pose => JSON.stringify(pose))).size, 24);
  for (let value = 1; value <= 6; value++) {
    assert.equal(orientations.filter(pose => pose.top === value).length, 4);
  }
});
test('accelerometer first sample primes baseline, triggers for a jolt, then cools down', () => {
  const detector = new dice.ShakeDetector();
  assert.equal(detector.sample(0, 0, 1, 1000), false);
  assert.equal(detector.sample(2, 1, 1, 1100), true);
  assert.equal(detector.sample(0, 0, 1, 1200), false);
  assert.equal(detector.sample(2, 1, 1, 2300), true);
});
test('draws every unique card once, records skips, restores and ends at 52', () => {
  const session = cards.newSession(() => 0.345);
  assert.equal(new Set(session.deck).size, 52);
  assert.equal(cards.draw(session), session.deck[0]);
  assert.equal(cards.skipTask(session), true);
  assert.equal(cards.skipTask(session), false);
  assert.deepEqual(cards.restoreSession(JSON.parse(JSON.stringify(session))), session);
  const drawn = [session.deck[0]];
  for (let i = 1; i < 52; i++) drawn.push(cards.draw(session));
  assert.equal(new Set(drawn).size, 52);
  assert.equal(cards.draw(session), null);
  assert.equal(cards.decodeCard(51).rank, 'K');
  assert.equal(cards.restoreSession({ ...session, deck: Array(52).fill(1) }), null);
});
test('each rank has valid defaults and custom rules are bounded', () => {
  assert.equal(cards.ranks.length, 13);
  assert.equal(Object.values(cards.defaultRules).length, 13);
  assert.ok(Object.values(cards.defaultRules).every(cards.validRule));
  assert.equal(cards.validRule({ title: '  ', description: '有内容' }), false);
});

test('the default party rules match the table rules for all thirteen ranks', () => {
  assert.deepEqual(cards.ranks.map(rank => cards.defaultRules[rank].title),
    ['遮眼指人', '小姐牌', '逛三园', '免死金牌', '照相机', '摸鼻子', '逢七拍手',
      '厕所牌', '自罚', '神经病', '左边喝', '右边喝', '传令牌']);
  assert.match(cards.defaultRules.A.description, /被指到的人喝/);
  assert.match(cards.defaultRules['2'].description, /下一位抽到 2/);
  assert.match(cards.defaultRules['7'].description, /反方向/);
  assert.match(cards.defaultRules.K.description, /下一个抽到 K/);
});

test('old saved rule books keep edits while picking up the new defaults', () => {
  const oldEight = { title: '轮空牌', description: '可以留到想休息时用，跳过一个任务。任何时候也都可以直接跳过。' };
  const customTwo = { title: '自订搭档', description: '大家现场指定搭档。' };
  const saved = { '2': customTwo, '8': oldEight };
  assert.deepEqual(cards.ruleOverrides(saved, true), { '2': customTwo });
  assert.deepEqual(cards.ruleOverrides(saved), saved);
});

test('cards with the same rank can be saved and used independently', () => {
  const session = cards.newSession();
  session.deck = [7, 20, ...session.deck.filter(id => id !== 7 && id !== 20)];
  assert.equal(cards.retainCurrent(session), false);
  assert.equal(cards.draw(session), 7);
  assert.equal(cards.retainCurrent(session), true);
  assert.equal(cards.retainCurrent(session), false);
  assert.equal(cards.draw(session), 20);
  assert.equal(cards.retainCurrent(session), true);
  assert.equal(cards.markRetainedUsed(session, 7), true);
  assert.equal(cards.markRetainedUsed(session, 7), false);
  assert.equal(cards.markRetainedUsed(session, 51), false);
  assert.equal(cards.skipTask(session), true);
  assert.deepEqual(session.retained, { 7: 'used', 20: 'pending' });
  assert.deepEqual(session.skipped, [20]);
  assert.deepEqual(cards.restoreSession(JSON.parse(JSON.stringify(session))), session);
  assert.equal(cards.restoreSession({ ...session, retained: { 51: 'pending' } }), null);
});

test('a saved game from before retained cards preserves its deck, draw position and skips', () => {
  const session = cards.newSession();
  const first = cards.draw(session);
  cards.skipTask(session);
  const { retained, ...legacy } = session;
  const restored = cards.restoreSession(legacy);
  assert.deepEqual(restored.retained, {});
  assert.deepEqual(restored.deck, legacy.deck);
  assert.deepEqual(restored.skipped, [first]);
  assert.equal(restored.cursor, 1);
});
