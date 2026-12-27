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

function timedEvent(type, timeStamp) {
  const event = new Event(type);
  Object.defineProperty(event, 'timeStamp', { value: timeStamp });
  return event;
}

function touch(type, pageX, pageY, identifier = 0, timeStamp = now) {
  const event = timedEvent(type, timeStamp);
  event.changedTouches = [{ pageX, pageY, identifier }];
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

test('options preserve defaults and accept near-diagonal swipes', () => {
  const { swiper, swipes, swipe } = setup({});
  assert.equal(swiper.threshold, 150);
  assert.equal(swiper.allowedTime, 300);
  swipe([0, 0], [151, 150]);
  swipe([0, 0], [150, 150]);
  assert.deepEqual(swipes, ['right']);
});

test('options apply distance, time, and direction filters together', () => {
  const { swipes, swipe } = setup({ threshold: 80, allowedTime: 400, directions: ['left', 'right'] });
  swipe([80, 0], [0, 0], 400);
  swipe([0, 0], [80, 0], 400);
  swipe([0, 0], [79, 0]);
  swipe([0, 0], [80, 0], 401);
  swipe([0, 0], [0, 200]);
  assert.deepEqual(swipes, ['left', 'right']);
});

test('an empty direction list rejects every swipe', () => {
  const { swipes, swipe } = setup({ directions: [] });
  swipe([0, 0], [200, 0]);
  assert.deepEqual(swipes, []);
});

test('maxAngle includes its boundary on both axes', () => {
  const { swipes, swipe } = setup({ maxAngle: 30 });
  const boundary = 100 * Math.sqrt(3);
  swipe([0, 0], [boundary, 100]);
  swipe([0, 0], [100, -boundary]);
  swipe([0, 0], [boundary, 101]);
  swipe([0, 0], [101, -boundary]);
  assert.deepEqual(swipes, ['right', 'up']);
});

test('zero degrees requires movement along one axis', () => {
  const { swipes, swipe } = setup({ maxAngle: 0 });
  swipe([0, 0], [200, 1]);
  swipe([0, 0], [0, 200]);
  assert.deepEqual(swipes, ['down']);
});

test('rejects angles outside the supported range', () => {
  for (const maxAngle of [-1, 46, NaN]) {
    assert.throws(() => setup({ maxAngle }), RangeError);
  }
});

test('reports signed displacement, duration, distance, and average speed', () => {
  const { swiper, swipe } = setup();
  let result;
  swiper.callback = (direction, details) => {
    result = { direction, details };
  };
  swipe([300, 100], [0, 500], 200);
  assert.deepEqual(result, {
    direction: 'down',
    details: {
      dx: -300, dy: 400, duration: 200, distance: 500, velocity: 2.5,
      startX: 300, startY: 100, endX: 0, endY: 500, pointerType: 'touch',
    },
  });
});

test('touch timing uses event timestamps even when delivery is delayed', () => {
  const moves = [];
  const { target, swiper } = setup({ onMove: ({ duration }) => moves.push(duration) });
  const swipes = [];
  swiper.callback = (direction, { duration, velocity }) => swipes.push({ direction, duration, velocity });
  const dispatch = (type, pageX, timeStamp) => {
    target.dispatchEvent(touch(type, pageX, 0, 0, timeStamp));
  };

  dispatch('touchstart', 0, 100);
  now = 500;
  dispatch('touchmove', 100, 150);
  now = 600;
  dispatch('touchend', 200, 200);
  dispatch('touchstart', 0, 500);
  now = 610;
  dispatch('touchend', 200, 1100);
  assert.deepEqual(moves, [50]);
  assert.deepEqual(swipes, [{ direction: 'right', duration: 100, velocity: 2 }]);
});

test('unusable timestamps fall back to elapsed handler time', () => {
  const { target, swiper } = setup();
  const durations = [];
  swiper.callback = (direction, { duration }) => durations.push(duration);
  for (const [start, end] of [[null, 1000], [1000, NaN], [1000, 900], [-1, 10]]) {
    target.dispatchEvent(touch('touchstart', 0, 0, 0, start));
    now += 60;
    target.dispatchEvent(touch('touchend', 200, 0, 0, end));
  }
  assert.deepEqual(durations, [60, 60, 60, 60]);
});

test('reports zero velocity when both touches have the same timestamp', () => {
  const { swiper, swipe } = setup();
  let velocity;
  swiper.callback = (direction, details) => {
    velocity = details.velocity;
  };
  swipe([0, 0], [200, 0], 0);
  assert.equal(velocity, 0);
});

test('shouldStart can reject a touch and allow the next one', () => {
  const starts = [];
  const { swipe, swipes } = setup({
    shouldStart(event) {
      starts.push(event.type);
      return event.changedTouches[0].pageX < 20;
    },
  });
  swipe([50, 0], [250, 0]);
  swipe([10, 0], [210, 0]);
  assert.deepEqual(starts, ['touchstart', 'touchstart']);
  assert.deepEqual(swipes, ['right']);
});

test('ignores swipe under threshold', () => {
  const { swipes, swipe } = setup(150);
  swipe([150, 150], [50, 150]);
  assert.deepEqual(swipes, []);
});

test('short flicks require both distance and speed at inclusive boundaries', () => {
  const { swipes, swipe } = setup({ flick: { minDistance: 90, minVelocity: 1.5 } });
  swipe([0, 0], [90, 0], 60);
  swipe([0, 0], [89, 0], 20);
  swipe([0, 0], [90, 0], 61);
  swipe([0, 0], [90, 0], 0);
  swipe([0, 0], [0, 150], 300);
  assert.deepEqual(swipes, ['right', 'down']);
});

test('flicks respect the time, direction, and angle filters', () => {
  const { swipes, swipe } = setup({
    flick: { minDistance: 60, minVelocity: 1 },
    allowedTime: 80,
    directions: ['right'],
    maxAngle: 20,
  });
  swipe([0, 0], [90, 0], 81);
  swipe([0, 0], [-90, 0], 60);
  swipe([0, 0], [90, 60], 60);
  swipe([0, 0], [90, 0], 60);
  assert.deepEqual(swipes, ['right']);
});

test('flick limits must be positive and finite', () => {
  for (const value of [0, -1, NaN, Infinity]) {
    assert.throws(() => setup({ flick: { minDistance: value, minVelocity: 1 } }), RangeError);
    assert.throws(() => setup({ flick: { minDistance: 40, minVelocity: value } }), RangeError);
  }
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

for (const firstToLift of [1, 2]) {
  test(`cancels a two-finger gesture when finger ${firstToLift} lifts first`, () => {
    const { target, swipes, swipe } = setup();
    target.dispatchEvent(touch('touchstart', 0, 0, 1));
    target.dispatchEvent(touch('touchstart', 300, 0, 2));
    const end = (id) => target.dispatchEvent(touch('touchend', id === 1 ? 0 : 500, 0, id));
    end(firstToLift);
    end(3 - firstToLift);
    assert.deepEqual(swipes, []);

    swipe([0, 0], [200, 0]);
    assert.deepEqual(swipes, ['right']);
  });
}

test('two stationary fingers cannot produce a swipe', () => {
  const { target, swipes } = setup();
  target.dispatchEvent(touch('touchstart', 0, 0, 1));
  target.dispatchEvent(touch('touchstart', 300, 0, 2));
  target.dispatchEvent(touch('touchend', 0, 0, 1));
  target.dispatchEvent(touch('touchend', 300, 0, 2));
  assert.deepEqual(swipes, []);
});

test('ignores simultaneous touches and touches already active elsewhere', () => {
  const { target, swipes } = setup();
  const start = touch('touchstart', 0, 0, 1);
  const other = { pageX: 300, pageY: 0, identifier: 2 };
  start.changedTouches.push(other);
  target.dispatchEvent(start);
  target.dispatchEvent(touch('touchend', 200, 0, 1));

  start.touches = start.changedTouches;
  start.changedTouches = [other];
  target.dispatchEvent(start);
  target.dispatchEvent(touch('touchend', 0, 0, 2));
  assert.deepEqual(swipes, []);
});

test('ignores an unrelated touchend and waits for the matching finger', () => {
  const { target, swipes } = setup();
  target.dispatchEvent(touch('touchstart', 0, 0, 1));
  target.dispatchEvent(touch('touchend', 0, 200, 2));
  target.dispatchEvent(touch('touchend', 200, 0, 1));
  assert.deepEqual(swipes, ['right']);
});

for (const trackedIndex of [0, 1]) {
  test(`tracks touch at changedTouches[${trackedIndex}] through move, end, and cancel`, () => {
    const events = [];
    const { target, swipes, swipe } = setup({
      onMove: ({ dx }) => events.push(dx),
      onCancel: () => events.push('cancel'),
    });
    const dispatch = (type, pageX) => {
      const event = timedEvent(type, now);
      const touches = [{ identifier: 2, pageX: 100, pageY: 0 }];
      touches.splice(trackedIndex, 0, { identifier: 1, pageX, pageY: 0 });
      event.changedTouches = { ...touches, length: touches.length };
      target.dispatchEvent(event);
    };

    target.dispatchEvent(touch('touchstart', 0, 0, 1));
    dispatch('touchmove', 60);
    dispatch('touchend', 200);
    target.dispatchEvent(touch('touchstart', 0, 0, 1));
    dispatch('touchcancel', 100);
    target.dispatchEvent(touch('touchend', 200, 0, 1));
    swipe([200, 0], [0, 0]);
    assert.deepEqual(events, [60, 'cancel']);
    assert.deepEqual(swipes, ['right', 'left']);
  });
}

test('empty and unrelated touch lists leave the pending gesture intact', () => {
  const moves = [];
  const { target, swipes } = setup({ onMove: ({ dx }) => moves.push(dx) });
  target.dispatchEvent(touch('touchstart', 0, 0, 1));
  for (const type of ['touchmove', 'touchcancel', 'touchend']) {
    const event = new Event(type);
    event.changedTouches = [];
    target.dispatchEvent(event);
    target.dispatchEvent(touch(type, 300, 0, 2));
  }
  target.dispatchEvent(touch('touchend', 200, 0, 1));
  assert.deepEqual(moves, []);
  assert.deepEqual(swipes, ['right']);
});

test('touchcancel discards the pending swipe', () => {
  const { target, swipes } = setup();
  target.dispatchEvent(touch('touchstart', 200, 200));
  target.dispatchEvent(touch('touchcancel', 200, 200));
  target.dispatchEvent(touch('touchend', 0, 200));
  assert.deepEqual(swipes, []);
});

function pointer(type, pageX, pageY, overrides = {}) {
  return Object.assign(timedEvent(type, now), {
    pageX, pageY, pointerId: 1, isPrimary: true, button: 0, ...overrides,
  });
}

for (const pointerType of ['mouse', 'pen', 'touch']) {
  test(`reports page coordinates and input type for a ${pointerType} swipe`, () => {
    const { target, swiper } = setup({ input: 'pointer' });
    let details;
    swiper.callback = (direction, result) => {
      details = result;
    };
    target.dispatchEvent(pointer('pointerdown', 12, 34, { pointerType }));
    target.dispatchEvent(pointer('pointerup', 212, 56, { pointerType }));
    const { startX, startY, endX, endY } = details;
    assert.deepEqual({ startX, startY, endX, endY }, { startX: 12, startY: 34, endX: 212, endY: 56 });
    assert.equal(details.pointerType, pointerType);
  });

  test(`detects a ${pointerType} swipe only in pointer mode`, () => {
    const { target, swipes, swipe } = setup({ input: 'pointer', directions: ['right'] });
    const touchOnly = setup();
    for (const element of [target, touchOnly.target]) {
      element.dispatchEvent(pointer('pointerdown', 0, 0, { pointerType }));
      element.dispatchEvent(pointer('pointerup', 200, 0, { pointerType }));
    }
    swipe([0, 0], [200, 0]);
    assert.deepEqual(swipes, ['right']);
    assert.deepEqual(touchOnly.swipes, []);
  });
}

test('shouldStart filters pointers before capture', () => {
  const { target, swipes } = setup({
    input: 'pointer',
    shouldStart: (event) => event.pointerType === 'pen',
  });
  const captures = [];
  target.setPointerCapture = (id) => captures.push(id);
  target.dispatchEvent(pointer('pointerdown', 0, 0, { pointerType: 'mouse' }));
  target.dispatchEvent(pointer('pointerup', 200, 0));
  target.dispatchEvent(pointer('pointerdown', 0, 0, { pointerType: 'pen', pointerId: 2 }));
  target.dispatchEvent(pointer('pointerup', 200, 0, { pointerId: 2 }));
  assert.deepEqual(captures, [2]);
  assert.deepEqual(swipes, ['right']);
});

test('pointer flicks use event time for speed and the inclusive duration limit', () => {
  const { target, swipes } = setup({
    input: 'pointer',
    allowedTime: 60,
    flick: { minDistance: 90, minVelocity: 1.5 },
  });
  const start = pointer('pointerdown', 0, 0);
  now = 60;
  const end = pointer('pointerup', 90, 0);
  now = 500;
  target.dispatchEvent(start);
  now = 800;
  target.dispatchEvent(end);
  target.dispatchEvent(pointer('pointerdown', 0, 0));
  now = 861;
  const tooLate = pointer('pointerup', -90, 0);
  now = 810;
  target.dispatchEvent(tooLate);
  assert.deepEqual(swipes, ['right']);
});

test('ignores secondary buttons and non-primary pointers', () => {
  const { target, swipes } = setup({ input: 'pointer' });
  for (const overrides of [{ button: 2 }, { isPrimary: false }]) {
    target.dispatchEvent(pointer('pointerdown', 0, 0, overrides));
    target.dispatchEvent(pointer('pointerup', 200, 0, overrides));
  }
  assert.deepEqual(swipes, []);
});

test('only the tracked pointer can complete or cancel the swipe', () => {
  const { target, swipes } = setup({ input: 'pointer' });
  target.dispatchEvent(pointer('pointerdown', 0, 0));
  target.dispatchEvent(pointer('pointerup', 0, 200, { pointerId: 2 }));
  target.dispatchEvent(pointer('pointercancel', 0, 0, { pointerId: 2 }));
  target.dispatchEvent(pointer('pointerup', 200, 0));
  assert.deepEqual(swipes, ['right']);
});

for (const type of ['pointercancel', 'lostpointercapture']) {
  test(`${type} discards the pending swipe`, () => {
    const { target, swipes } = setup({ input: 'pointer' });
    target.dispatchEvent(pointer('pointerdown', 0, 0));
    target.dispatchEvent(pointer(type, 0, 0));
    target.dispatchEvent(pointer('pointerup', 200, 0));
    assert.deepEqual(swipes, []);
  });
}

test('a second pointer cancels the gesture', () => {
  const { target, swipes } = setup({ input: 'pointer' });
  target.dispatchEvent(pointer('pointerdown', 0, 0));
  target.dispatchEvent(pointer('pointerdown', 200, 0, { pointerId: 2, isPrimary: false }));
  target.dispatchEvent(pointer('pointerup', 200, 0));
  assert.deepEqual(swipes, []);
});

test('captures on the original child and releases capture there on disable', () => {
  const { target, swiper } = setup({ input: 'pointer' });
  const captured = new Set();
  const child = {
    setPointerCapture: (id) => captured.add(id),
    hasPointerCapture: (id) => captured.has(id),
    releasePointerCapture: (id) => captured.delete(id),
  };
  const parentCaptures = [];
  target.setPointerCapture = (id) => parentCaptures.push(id);
  const down = pointer('pointerdown', 0, 0, { pointerId: 7 });
  Object.defineProperty(down, 'target', { value: child });
  target.dispatchEvent(down);
  assert.deepEqual(parentCaptures, []);
  assert.ok(captured.has(7));
  swiper.disable();
  assert.equal(captured.size, 0);
});

test('captures the pointer and releases it on disable', () => {
  const { target, swiper, swipes } = setup({ input: 'pointer' });
  const captured = new Set();
  target.setPointerCapture = (id) => captured.add(id);
  target.hasPointerCapture = (id) => captured.has(id);
  target.releasePointerCapture = (id) => captured.delete(id);

  target.dispatchEvent(pointer('pointerdown', 0, 0));
  assert.ok(captured.has(1));
  swiper.disable();
  assert.equal(captured.size, 0);
  target.dispatchEvent(pointer('pointerdown', 0, 0));
  assert.equal(captured.size, 0);
  swiper.enable();
  target.dispatchEvent(pointer('pointerup', 200, 0));
  assert.deepEqual(swipes, []);
});

test('reports live touch displacement and confirms the swipe on release', () => {
  const events = [];
  const { target, swiper } = setup({
    onMove: (move) => events.push(move),
    onCancel: () => events.push('cancel'),
  });
  swiper.callback = (direction) => events.push(direction);
  target.dispatchEvent(touch('touchstart', 200, 100, 1));
  now += 20;
  target.dispatchEvent(touch('touchmove', 150, 105, 2));
  target.dispatchEvent(touch('touchcancel', 150, 105, 2));
  target.dispatchEvent(touch('touchmove', 120, 105, 1));
  now += 30;
  target.dispatchEvent(touch('touchmove', 50, 110, 1));
  target.dispatchEvent(touch('touchend', 0, 110, 1));
  target.dispatchEvent(touch('touchmove', 0, 110, 1));
  assert.deepEqual(events, [
    { dx: -80, dy: 5, duration: 20 },
    { dx: -150, dy: 10, duration: 50 },
    'left',
  ]);
});

test('cancels each rejected gesture once and skips filtered starts', () => {
  const events = [];
  const { swipe, swipes } = setup({
    directions: ['right'],
    shouldStart: (event) => event.changedTouches[0].pageY === 0,
    onCancel: () => events.push('cancel'),
  });
  swipe([0, 10], [200, 10]);
  swipe([0, 0], [10, 0]);
  swipe([0, 0], [200, 0], 301);
  swipe([0, 0], [0, 200]);
  swipe([0, 0], [200, 0]);
  assert.deepEqual(events, ['cancel', 'cancel', 'cancel']);
  assert.deepEqual(swipes, ['right']);
});

test('touch cancellation and a second finger each notify once', () => {
  const events = [];
  const { target, swipes } = setup({ onCancel: () => events.push('cancel') });
  target.dispatchEvent(touch('touchstart', 0, 0, 1));
  target.dispatchEvent(touch('touchcancel', 0, 0, 1));
  target.dispatchEvent(touch('touchend', 200, 0, 1));
  target.dispatchEvent(touch('touchstart', 0, 0, 1));
  target.dispatchEvent(touch('touchstart', 50, 0, 2));
  target.dispatchEvent(touch('touchend', 200, 0, 1));
  assert.deepEqual(events, ['cancel', 'cancel']);
  assert.deepEqual(swipes, []);
});

for (const input of ['touch', 'pointer']) {
  test(`disable inside shouldStart stops ${input} tracking before capture`, () => {
    const captures = [];
    const cancellations = [];
    let disableOnStart = true;
    const { target, swiper, swipes } = setup({
      input,
      shouldStart() {
        if (disableOnStart) swiper.disable();
        return true;
      },
      onCancel: () => cancellations.push('cancel'),
    });
    target.setPointerCapture = (id) => captures.push(id);
    const down = () => input === 'touch' ? touch('touchstart', 0, 0) : pointer('pointerdown', 0, 0);
    const up = () => input === 'touch' ? touch('touchend', 200, 0) : pointer('pointerup', 200, 0);

    target.dispatchEvent(down());
    assert.deepEqual(captures, []);
    swiper.enable();
    target.dispatchEvent(up());
    assert.deepEqual(swipes, []);

    disableOnStart = false;
    target.dispatchEvent(down());
    target.dispatchEvent(up());
    assert.deepEqual(swipes, ['right']);
    assert.deepEqual(cancellations, []);
  });
}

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

test('pointer feedback ignores unrelated input and stops on capture loss or disable', () => {
  const events = [];
  const { target, swiper, swipes } = setup({
    input: 'pointer',
    onMove: (move) => events.push(move),
    onCancel: () => events.push('cancel'),
  });
  target.dispatchEvent(pointer('pointerdown', 10, 20));
  now += 30;
  target.dispatchEvent(pointer('pointermove', 200, 10, { pointerId: 2 }));
  target.dispatchEvent(pointer('pointercancel', 200, 10, { pointerId: 2 }));
  target.dispatchEvent(pointer('pointermove', 60, 10));
  target.dispatchEvent(pointer('lostpointercapture', 60, 10));
  target.dispatchEvent(pointer('pointerup', 200, 0));
  target.dispatchEvent(pointer('pointerdown', 0, 0));
  swiper.disable();
  swiper.disable();
  target.dispatchEvent(pointer('pointermove', 200, 0));
  assert.deepEqual(events, [{ dx: 50, dy: -10, duration: 30 }, 'cancel', 'cancel']);
  assert.deepEqual(swipes, []);
});

test('enable twice does not double-fire', () => {
  const { swiper, swipes, swipe } = setup();
  swiper.enable();
  swipe([200, 200], [0, 200]);
  assert.deepEqual(swipes, ['left']);
});
