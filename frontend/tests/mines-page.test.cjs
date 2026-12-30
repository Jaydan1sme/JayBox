const { test } = require('node:test');
const assert = require('node:assert/strict');
const { newGame, neighbors } = require('../.test-build/games/mines');

function mount(storage) {
  let definition;
  global.wx = {
    getStorageSync: key => structuredClone(storage.get(key)),
    setStorageSync: (key, value) => storage.set(key, structuredClone(value))
  };
  global.Behavior = behavior => behavior;
  global.Page = page => { definition = page; };
  for (const path of ['services/local', 'pages/minesweeper/index']) {
    delete require.cache[require.resolve('../.test-build/' + path)];
  }
  require('../.test-build/pages/minesweeper/index');
  const page = {
    ...definition, data: structuredClone(definition.data),
    setData(changes) { Object.assign(this.data, changes); }
  };
  page.onLoad();
  page.onShow();
  return page;
}

test('long press counts once and a flagged first tap cannot start the clock', () => {
  const page = mount(new Map());
  const e = { currentTarget: { dataset: { id: 0 } } };
  page.touchStart();
  page.holdTile(e);
  page.tapTile(e);
  assert.equal(page.data.remaining, 9);
  assert.equal(page.data.status, 'ready');
  page.touchStart();
  page.tapTile(e);
  assert.equal(page.data.status, 'ready');
  assert.equal(page.startedAt, null);
  page.onUnload();
});

test('background and cold restore freeze elapsed time until explicit resume', t => {
  const storage = new Map();
  let now = 5000;
  t.mock.method(Date, 'now', () => now);
  // This seed puts many mines near the first opening, leaving other safe tiles hidden.
  t.mock.method(Math, 'random', () => .2);
  const page = mount(storage);
  t.after(() => page.onUnload());
  page.act(0, false);
  assert.equal(page.game.status, 'playing');
  now += 2500;
  page.onHide();
  assert.equal(page.data.paused, true);
  assert.equal(page.game.elapsed, 2500);
  page.onUnload();
  now += 86400000;
  const restored = mount(storage);
  t.after(() => restored.onUnload());
  assert.equal(restored.data.paused, true);
  assert.equal(restored.data.clock, '00:02');
  assert.deepEqual(restored.game.cells, page.game.cells);
  restored.resume();
  now += 1500;
  restored.openSetup();
  assert.equal(restored.game.elapsed, 4000);
  now += 3000;
  restored.closeSetup();
  now += 1000;
  restored.pause();
  assert.equal(restored.game.elapsed, 5000);
});

test('correctly finishing a custom board persists a per-configuration best', t => {
  const storage = new Map();
  const page = mount(storage);
  t.after(() => page.onUnload());
  const config = { rows: 5, cols: 5, mines: 1 };
  const game = newGame(config);
  game.cells[24].mine = true;
  game.cells.forEach((cell, i) => {
    cell.open = i < 23;
    cell.adjacent = neighbors(config, i).includes(24) ? 1 : 0;
  });
  game.status = 'playing';
  game.elapsed = 12000;
  page.loadBoard(game);
  t.mock.method(Date, 'now', () => 1000);
  page.resume();
  page.act(23, false);
  assert.equal(page.data.status, 'won');
  assert.equal(page.data.remaining, 0);
  assert.equal(page.data.newRecord, true);
  const restored = mount(storage);
  assert.equal(restored.data.best, '00:12');
  assert.equal(restored.data.status, 'won');
  restored.openSetup();
  restored.setData({ choice: 3, formRows: '4', formCols: '5', formMines: '5' });
  restored.startBoard();
  assert.equal(restored.data.setup, true);
  assert.ok(restored.data.formError);
  restored.setData({ formRows: '5' });
  restored.startBoard();
  assert.equal(restored.data.best, '—');
  assert.equal(restored.data.status, 'ready');
  restored.onUnload();
});
