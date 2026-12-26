import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import swipeDetect from '../index.js';

const realNow = Date.now;
let now;

beforeEach(() => {
  now = 0;
  Date.now = () => now;
});

afterEach(() => {
  Date.now = realNow;
});

function touch(type, pageX, pageY) {
  const event = new Event(type);
  event.changedTouches = [{ pageX, pageY }];
  return event;
}

function setup(...args) {
  const target = new EventTarget();
  const swipes = [];
  const swiper = swipeDetect(target, (dir) => swipes.push(dir), ...args);
  const swipe = (from, to, duration = 100) => {
    target.dispatchEvent(touch('touchstart', ...from));
    now += duration;
    target.dispatchEvent(touch('touchend', ...to));
  };
  return { target, swiper, swipes, swipe };
}

test('stores arguments and applies defaults', () => {
  const { swiper } = setup();
  assert.equal(swiper.threshold, 150);
  assert.equal(swiper.allowedTime, 300);
});

for (const [direction, to] of [
  ['left', [0, 200]],
  ['right', [400, 200]],
  ['up', [200, 0]],
  ['down', [200, 400]],
]) {
  test(`detects ${direction} swipe`, () => {
    const { swipes, swipe } = setup();
    swipe([200, 200], to);
    assert.deepEqual(swipes, [direction]);
  });
}

test('ignores swipe under threshold', () => {
  const { swipes, swipe } = setup(150);
  swipe([150, 150], [50, 150]);
  assert.deepEqual(swipes, []);
});

test('threshold is inclusive', () => {
  const { swipes, swipe } = setup(150);
  swipe([200, 200], [50, 200]);
  swipe([200, 200], [51, 200]);
  assert.deepEqual(swipes, ['left']);
});

test('allowedTime is inclusive', () => {
  const { swipes, swipe } = setup(150, 300);
  swipe([200, 200], [0, 200], 300);
  assert.deepEqual(swipes, ['left']);
});

test('ignores exact diagonal', () => {
  const { swipes, swipe } = setup();
  swipe([0, 0], [200, 200]);
  assert.deepEqual(swipes, []);
});

test('ignores swipe slower than allowedTime', () => {
  const { swipes, swipe } = setup(150, 300);
  swipe([200, 200], [0, 200], 301);
  assert.deepEqual(swipes, []);
});

test('respects custom allowedTime', () => {
  const { swipes, swipe } = setup(150, 1000);
  swipe([200, 200], [0, 200], 900);
  assert.deepEqual(swipes, ['left']);
});

test('ignores touchend without touchstart', () => {
  const { target, swipes } = setup();
  target.dispatchEvent(touch('touchend', 0, 200));
  assert.deepEqual(swipes, []);
});

test('touchcancel discards the pending swipe', () => {
  const { target, swipes } = setup();
  target.dispatchEvent(touch('touchstart', 200, 200));
  target.dispatchEvent(touch('touchcancel', 200, 200));
  target.dispatchEvent(touch('touchend', 0, 200));
  assert.deepEqual(swipes, []);
});

test('disable removes listeners and enable restores them', () => {
  const { swiper, swipes, swipe } = setup();

  swiper.disable();
  swipe([200, 200], [0, 200]);
  assert.deepEqual(swipes, []);

  swiper.enable();
  swipe([200, 200], [0, 200]);
  assert.deepEqual(swipes, ['left']);
});

test('disable discards a touch in progress', () => {
  const { target, swiper, swipes } = setup();
  target.dispatchEvent(touch('touchstart', 200, 200));
  swiper.disable();
  swiper.enable();
  target.dispatchEvent(touch('touchend', 0, 200));
  assert.deepEqual(swipes, []);
});

test('enable twice does not double-fire', () => {
  const { swiper, swipes, swipe } = setup();
  swiper.enable();
  swipe([200, 200], [0, 200]);
  assert.deepEqual(swipes, ['left']);
});
