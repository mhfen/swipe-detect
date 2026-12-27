const LISTENER_OPTIONS = { passive: true };

class SwipeDetect {
  constructor(target, callback, {
    threshold = 150, allowedTime = 300, directions, maxAngle = 45, input = 'touch', shouldStart,
    flick, onMove, onCancel,
  }) {
    if (!(maxAngle >= 0 && maxAngle <= 45)) {
      throw new RangeError('maxAngle must be between 0 and 45 degrees');
    }
    if (flick && ![flick.minDistance, flick.minVelocity].every(value => Number.isFinite(value) && value > 0)) {
      throw new RangeError('flick requires positive, finite minDistance and minVelocity');
    }

    this.target = target;
    this.callback = callback;
    this.shouldStart = shouldStart;
    this.threshold = threshold;
    this.allowedTime = allowedTime;
    this.directions = directions;
    this.maxAngle = maxAngle;
    this.flick = flick;
    this.onMove = onMove;
    this.onCancel = onCancel;
    this.start = null;
    this.listeners = input === 'pointer'
      ? [
        ['pointerdown', this.startPointer],
        ['pointerup', this.endPointer],
        ['pointercancel', this.cancelPointer],
        ['lostpointercapture', this.cancelPointer],
      ]
      : [
        ['touchstart', this.recordTouchStartValues],
        ['touchend', this.detectSwipeDirection],
        ['touchcancel', this.cancelTouch],
      ];
    if (onMove) {
      this.listeners.push([input === 'pointer' ? 'pointermove' : 'touchmove', this.reportMove]);
    }

    this.enable();
  }

  enable() {
    this.enabled = true;
    for (const [type, listener] of this.listeners) {
      this.target.addEventListener(type, listener, LISTENER_OPTIONS);
    }
  }

  disable() {
    this.enabled = false;
    for (const [type, listener] of this.listeners) {
      this.target.removeEventListener(type, listener, LISTENER_OPTIONS);
    }
    this.reset();
  }

  reset = () => {
    if (!this.start) return;
    const { pointerId, captureTarget } = this.start;
    this.start = null;
    if (captureTarget?.hasPointerCapture?.(pointerId)) {
      captureTarget.releasePointerCapture(pointerId);
    }
    this.onCancel?.();
  };

  reportMove = (e) => {
    const start = this.start;
    if (!start) return;
    const point = getTrackedPoint(e, start);
    if (!point) return;

    this.onMove({
      dx: point.pageX - start.x,
      dy: point.pageY - start.y,
      duration: getDuration(start, e),
    });
  };

  startPointer = (e) => {
    if (this.start || !e.isPrimary || e.button !== 0) {
      this.reset();
      return;
    }

    if (this.shouldStart && !this.shouldStart(e)) return;
    if (!this.enabled) return;

    const { pointerId, pageX, pageY } = e;
    const captureTarget = e.target?.setPointerCapture ? e.target : this.target;
    captureTarget.setPointerCapture?.(pointerId);
    this.start = { pointerId, captureTarget, x: pageX, y: pageY, timeStamp: e.timeStamp, time: Date.now() };
  };

  endPointer = (e) => {
    if (this.start?.pointerId === e.pointerId) this.detectSwipeDirection(e);
  };

  cancelPointer = (e) => {
    if (this.start?.pointerId === e.pointerId) this.reset();
  };

  cancelTouch = (e) => {
    if (this.start && getTrackedPoint(e, this.start)) this.reset();
  };

  recordTouchStartValues = (e) => {
    if (this.start || e.changedTouches.length !== 1 || e.touches?.length > 1) {
      this.reset();
      return;
    }

    if (this.shouldStart && !this.shouldStart(e)) return;
    if (!this.enabled) return;

    const { identifier, pageX, pageY } = e.changedTouches[0];
    this.start = { identifier, x: pageX, y: pageY, timeStamp: e.timeStamp, time: Date.now() };
  };

  detectSwipeDirection = (e) => {
    const start = this.start;
    if (!start) return;

    const point = getTrackedPoint(e, start);
    if (!point) return;
    this.start = null;

    const duration = getDuration(start, e);
    if (duration > this.allowedTime) return this.onCancel?.();

    const { pageX, pageY } = point;
    const dx = pageX - start.x;
    const dy = pageY - start.y;
    const direction = getDirection(dx, dy, this, duration);
    if (!direction) return this.onCancel?.();

    const distance = Math.hypot(dx, dy);
    const velocity = duration > 0 ? distance / duration : 0;
    this.callback(direction, {
      dx, dy, duration, distance, velocity,
      startX: start.x, startY: start.y, endX: pageX, endY: pageY,
      pointerType: e.changedTouches ? 'touch' : e.pointerType,
    });
  };
}

function getTrackedPoint(event, start) {
  if (event.changedTouches) {
    return Array.prototype.find.call(event.changedTouches, touch => touch.identifier === start.identifier);
  }
  if (event.pointerId === start.pointerId) return event;
}

function getDirection(dx, dy, { threshold, directions, maxAngle, flick }, duration) {
  const absX = Math.abs(dx);
  const absY = Math.abs(dy);
  const distance = Math.max(absX, absY);
  if (absX === absY) return null;
  if (distance < threshold) {
    if (!flick || distance < flick.minDistance || duration <= 0) return null;
    if (Math.hypot(dx, dy) / duration < flick.minVelocity) return null;
  }

  if (maxAngle < 45) {
    const angle = Math.atan2(Math.min(absX, absY), distance) * 180 / Math.PI;
    if (angle > maxAngle) return null;
  }

  const direction = absX > absY
    ? (dx < 0 ? 'left' : 'right')
    : (dy < 0 ? 'up' : 'down');
  if (directions && !directions.includes(direction)) return null;
  return direction;
}

function getDuration(start, event) {
  if (Number.isFinite(start.timeStamp) && start.timeStamp >= 0 &&
      Number.isFinite(event.timeStamp) && event.timeStamp >= start.timeStamp) {
    return event.timeStamp - start.timeStamp;
  }
  return Math.max(0, Date.now() - start.time);
}

/**
 * @typedef {object} SwipeOptions
 * @property {'touch'|'pointer'} [input='touch'] Event family to listen for
 * @property {(event: TouchEvent|PointerEvent) => boolean} [shouldStart] Whether to track the gesture
 * @property {number} [threshold=150] Minimum distance in px
 * @property {number} [allowedTime=300] Maximum duration in ms
 * @property {string[]} [directions] Accepted swipe directions
 * @property {number} [maxAngle=45] Maximum angle from the dominant axis in degrees
 * @property {{minDistance: number, minVelocity: number}} [flick] Short swipe limits in px and px/ms
 * @property {(move: {dx: number, dy: number, duration: number}) => void} [onMove] Live displacement and elapsed time
 * @property {() => void} [onCancel] Called when a tracked gesture ends without a swipe
 */

/**
 * @typedef {object} SwipeDetails
 * @property {number} startX Starting page X coordinate in px
 * @property {number} startY Starting page Y coordinate in px
 * @property {number} endX Ending page X coordinate in px
 * @property {number} endY Ending page Y coordinate in px
 * @property {string} pointerType Input device type
 * @property {number} dx Horizontal displacement in px
 * @property {number} dy Vertical displacement in px
 * @property {number} duration Elapsed time in ms
 * @property {number} distance Straight-line distance in px
 * @property {number} velocity Average speed in px/ms
 */

/**
 * Listens for swipes on `target`.
 *
 * @param {EventTarget} target Element to listen on
 * @param {(direction: 'left'|'right'|'up'|'down', details: SwipeDetails) => void} callback Receives the direction and measurements
 * @param {number|SwipeOptions} [threshold=150] Minimum distance in px or options
 * @param {number} [allowedTime=300] Maximum duration in ms for a swipe
 * @returns {SwipeDetect} Call `.disable()` to remove listeners
 */
export default function swipeDetect(target, callback, threshold = 150, allowedTime = 300) {
  const options = typeof threshold === 'object' ? threshold : { threshold, allowedTime };
  return new SwipeDetect(target, callback, options);
}
