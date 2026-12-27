const LISTENER_OPTIONS = { passive: true };

class SwipeDetect {
  constructor(target, callback, threshold, allowedTime) {
    this.target = target;
    this.callback = callback;
    this.threshold = threshold;
    this.allowedTime = allowedTime;
    this.start = null;

    this.enable();
  }

  enable() {
    this.target.addEventListener('touchstart', this.recordTouchStartValues, LISTENER_OPTIONS);
    this.target.addEventListener('touchend', this.detectSwipeDirection, LISTENER_OPTIONS);
    this.target.addEventListener('touchcancel', this.reset, LISTENER_OPTIONS);
  }

  disable() {
    this.target.removeEventListener('touchstart', this.recordTouchStartValues, LISTENER_OPTIONS);
    this.target.removeEventListener('touchend', this.detectSwipeDirection, LISTENER_OPTIONS);
    this.target.removeEventListener('touchcancel', this.reset, LISTENER_OPTIONS);
    this.reset();
  }

  reset = () => {
    this.start = null;
  };

  recordTouchStartValues = (e) => {
    if (this.start || e.changedTouches.length !== 1 || e.touches?.length > 1) {
      this.reset();
      return;
    }

    const { identifier, pageX, pageY } = e.changedTouches[0];
    this.start = { identifier, x: pageX, y: pageY, time: Date.now() };
  };

  detectSwipeDirection = (e) => {
    const start = this.start;
    if (!start) return;

    const touch = e.changedTouches[0];
    if (!touch || touch.identifier !== start.identifier) return;

    this.start = null;
    if (Date.now() - start.time > this.allowedTime) return;

    const { pageX, pageY } = touch;
    const direction = getDirection(pageX - start.x, pageY - start.y, this.threshold);
    if (direction) this.callback(direction);
  };
}

function getDirection(dx, dy, threshold) {
  const absX = Math.abs(dx);
  const absY = Math.abs(dy);

  if (absX > absY && absX >= threshold) return dx < 0 ? 'left' : 'right';
  if (absY > absX && absY >= threshold) return dy < 0 ? 'up' : 'down';
  return null;
}

/**
 * Listens for swipes on `target` and calls `callback` with
 * 'left' | 'right' | 'up' | 'down'.
 *
 * @param {EventTarget} target Element to listen on
 * @param {(direction: string) => void} callback Receives the swipe direction
 * @param {number} [threshold=150] Minimum distance in px for a swipe
 * @param {number} [allowedTime=300] Maximum duration in ms for a swipe
 * @returns {SwipeDetect} Call `.disable()` to remove listeners
 */
export default function swipeDetect(target, callback, threshold = 150, allowedTime = 300) {
  return new SwipeDetect(target, callback, threshold, allowedTime);
}
