const { test } = require('node:test');
const assert = require('node:assert/strict');

const stored = new Map();
const listeners = new Set();
global.wx = {
  getStorageSync: key => stored.get(key),
  setStorageSync: (key, value) => stored.set(key, structuredClone(value)),
  onAccelerometerChange: fn => listeners.add(fn),
  offAccelerometerChange: fn => listeners.delete(fn),
  startAccelerometer() {},
  stopAccelerometer() {},
  vibrateShort() {},
  showToast() {},
  showModal: options => options.success({ confirm: true })
};
global.Behavior = value => value;
function pageFactory(name) {
  let options;
  global.Page = value => { options = value; };
  require('../.test-build/pages/' + name + '/index');
  return () => {
    const page = {
      ...options, data: structuredClone(options.data),
      setData(update) { Object.assign(this.data, update); }
    };
    page.onLoad();
    return page;
  };
}

const makeDice = pageFactory('dice');
const makeCards = pageFactory('party-cards');
const tap = dataset => ({ currentTarget: { dataset } });

test('dice defaults to ocean only when there is no valid saved palette', () => {
  const key = 'jaybox:v1:dice-settings';
  assert.equal(makeDice().data.prefs.palette, 'ocean');
  try {
    stored.set(key, { count: 4, cup: false, shake: true });
    assert.deepEqual(makeDice().data.prefs, { count: 4, cup: false, shake: true, palette: 'ocean' });
    stored.set(key, { palette: 'unknown' });
    assert.equal(makeDice().data.prefs.palette, 'ocean');
    for (const palette of ['graphite', 'forest', 'ocean', 'umber']) {
      stored.set(key, { palette });
      assert.equal(makeDice().data.prefs.palette, palette);
    }
  } finally {
    stored.delete(key);
  }
});

test('dice settings, rolling lock, covered result and sensor lifecycle', () => {
  const page = makeDice();
  page.onShow();
  assert.equal(page.data.prefs.count, 5);
  assert.equal(page.data.prefs.cup, true);
  page.chooseCount(tap({ count: 6 }));
  page.chooseMode(tap({ mode: 'cup' }));
  page.toggleSetting({ ...tap({ key: 'shake' }), detail: { value: true } });
  assert.equal(listeners.size, 1);
  page.roll();
  const first = page.current;
  page.roll();
  assert.equal(page.current, first);
  page.onHide();
  assert.equal(listeners.size, 0);
  page.onShow();
  assert.equal(listeners.size, 1);
  assert.equal(page.data.covered, true);
  assert.equal(page.data.reveal, 0);
  const touch = (y) => ({ touches: [{ identifier: 1, clientX: 40, clientY: y }] });
  const drag = (from, to) => {
    page.startLift(touch(from));
    page.moveLift(touch(to));
    page.endLift();
  };
  drag(170, 50);
  const numbers = page.data.faces.map(face => face.number);
  assert.deepEqual(numbers, first.values);
  drag(50, 170);
  drag(170, 50);
  assert.deepEqual(page.data.faces.map(face => face.number), numbers);
  assert.equal('sum' in page.data, false);
  assert.equal('totals' in page.data, false);
  page.onUnload();
  assert.equal(listeners.size, 0);
  const reopened = makeDice();
  assert.deepEqual(reopened.data.prefs, { count: 6, cup: true, shake: true, palette: 'ocean' });
});

test('an explicit public mode still persists after the default switches to the cup', () => {
  const page = makeDice();
  page.chooseMode(tap({ mode: 'public' }));
  assert.equal(makeDice().data.prefs.cup, false);
  page.chooseMode(tap({ mode: 'cup' }));
});

test('the dice stage uses the target width unless full cup travel needs more height', () => {
  const page = makeDice();
  page.sizeStage(360, 570);
  assert.equal(page.data.stageUnit * page.data.cupWidth, 270);
  page.sizeStage(360, 420);
  assert.ok(page.data.stageUnit * page.data.cupWidth < 270);
  assert.ok(page.data.stageUnit * page.data.cupHeight + page.travel <= 420);
});

test('dice background persists, skips invalid choices, and keeps existing settings', () => {
  const page = makeDice();
  page.choosePalette(tap({ palette: 'graphite' }));
  page.choosePalette(tap({ palette: 'unknown' }));
  assert.deepEqual(makeDice().data.prefs, {
    count: 6, cup: true, shake: true, palette: 'graphite'
  });
});

test('card page resumes drawn cards, skipped turns, rules and an exhausted deck', () => {
  const page = makeCards();
  const deck = [...page.session.deck];
  page.drawCard();
  page.drawCard();
  assert.equal(page.data.drawn, 1);
  page.onHide();
  page.skip();
  page.openRules();
  page.typeTitle({ detail: { value: '新任务' } });
  page.saveRule();
  const reopened = makeCards();
  assert.deepEqual(reopened.session.deck, deck);
  assert.equal(reopened.data.current.rule.title, '新任务');
  assert.equal(reopened.data.history[0].skipped, true);
  for (let i = 1; i < 52; i++) {
    reopened.drawCard();
    reopened.onHide();
  }
  reopened.drawCard();
  assert.equal(reopened.data.left, 0);
  assert.equal(new Set(reopened.data.history.map(card => card.id)).size, 52);
  const finished = makeCards();
  assert.equal(finished.data.drawn, 52);
  finished.newDeck();
  assert.equal(finished.data.history.length, 0);
  assert.equal(finished.data.left, 52);
  const rank = page.data.current.rank;
  finished.editRank(rank);
  assert.equal(finished.data.draftTitle, '新任务');
  finished.resetRules();
  assert.notEqual(finished.data.draftTitle, '新任务');
});

test('retained cards stay available after the last draw and show as used in history', () => {
  const page = makeCards();
  page.drawCard();
  page.onHide();
  const id = page.data.current.id;
  page.retain();
  assert.equal(page.data.current.retainedStatus, 'pending');
  for (let n = 1; n < 52; n++) {
    page.drawCard();
    page.onHide();
  }
  const reopened = makeCards();
  assert.equal(reopened.data.left, 0);
  reopened.openRetained();
  assert.equal(reopened.data.sheet, 'retained');
  assert.deepEqual(reopened.data.retainedCards.map(card => card.id), [id]);
  reopened.useRetained(tap({ id }));
  assert.deepEqual(reopened.data.retainedCards, []);
  assert.equal(reopened.data.history.find(card => card.id === id).retainedStatus, 'used');
  const finished = makeCards();
  assert.equal(finished.data.history.find(card => card.id === id).retainedStatus, 'used');
  finished.newDeck();
  assert.equal(finished.data.left, 52);
  assert.deepEqual(finished.data.retainedCards, []);
  assert.deepEqual(finished.session.retained, {});
});

test('the cup follows both drag directions while the dice keep their slots and faces', () => {
  const page = makeDice();
  const touch = (x, y) => ({ touches: [{ identifier: 7, clientX: x, clientY: y }] });
  page.onShow();
  page.chooseMode(tap({ mode: 'cup' }));
  page.roll();
  const values = page.current.values;
  page.onHide();
  page.onShow();
  const faces = page.data.faces.map(({slot, number}) => [slot, number]);
  page.startLift(touch(40, 160));
  page.moveLift(touch(40, 135));
  assert.equal(page.data.lift, 25);
  assert.ok(page.data.reveal > 0 && page.data.reveal < 100);
  assert.deepEqual(page.data.faces.map(({slot, number}) => [slot, number]), faces);
  page.endLift();
  assert.equal(page.data.lift, 0);
  assert.equal(page.data.covered, true);
  page.startLift(touch(40, 160));
  page.moveLift(touch(41, 84));
  page.cancelLift();
  assert.equal(page.data.covered, true);
  page.startLift(touch(40, 160));
  page.moveLift(touch(41, 84));
  page.endLift();
  assert.equal(page.data.covered, false);
  assert.deepEqual(page.data.faces.map(face => face.number), values);
  assert.equal(page.current.values, values);
  const fullLift = page.data.lift;
  page.startLift(touch(41, 80));
  page.moveLift(touch(40, 145));
  assert.equal(page.data.lift, fullLift - 65);
  assert.ok(page.data.reveal > 0 && page.data.reveal < 100);
  assert.deepEqual(page.data.faces.map(({slot, number}) => [slot, number]), faces);
  page.endLift();
  assert.equal(page.data.covered, true);
  assert.equal(page.data.reveal, 0);
  assert.equal(page.current.values, values);
  page.onUnload();
});

test('dice plays a dedicated roll effect only when sound is enabled', () => {
  const plays = [];
  global.wx.createInnerAudioContext = () => ({
    play() { plays.push(this.src); }, stop() {}, destroy() {}
  });
  const page = makeDice();
  page.onShow();
  page.changeSound({ detail: { value: true } });
  page.roll();
  page.roll();
  assert.deepEqual(plays, ['/assets/dice-roll.wav']);
  page.onHide();
  page.onShow();
  page.changeSound({ detail: { value: false } });
  page.roll();
  assert.deepEqual(plays, ['/assets/dice-roll.wav']);
  page.onUnload();
  delete global.wx.createInnerAudioContext;
});
