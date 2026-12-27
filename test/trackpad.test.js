import { test } from 'node:test';
import assert from 'node:assert/strict';
import { listenForTrackpad } from '../examples/trackpad.js';

function wheel(target, deltaX, deltaY = 0, ctrlKey = false) {
  const event = new Event('wheel', { cancelable: true });
  Object.assign(event, { deltaX, deltaY, ctrlKey });
  target.dispatchEvent(event);
  return event.defaultPrevented;
}

test('one horizontal gesture advances one slide, including momentum', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const target = new EventTarget();
  const steps = [];
  const stop = listenForTrackpad(target, step => steps.push(step));

  assert.equal(wheel(target, 15), true);
  assert.deepEqual(steps, []);
  wheel(target, 25);
  wheel(target, 60);
  assert.deepEqual(steps, [1]);

  t.mock.timers.tick(200);
  wheel(target, -40);
  assert.deepEqual(steps, [1, -1]);
  stop();
  assert.equal(wheel(target, 50), false);
  assert.deepEqual(steps, [1, -1]);
});

test('vertical scroll and pinch zoom pass through the carousel', () => {
  const target = new EventTarget();
  const stop = listenForTrackpad(target, () => assert.fail('unexpected slide change'));
  assert.equal(wheel(target, 50, 90), false);
  assert.equal(wheel(target, 50, 0, true), false);
  stop();
});
