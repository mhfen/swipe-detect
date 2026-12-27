# swipe-detect
[![npm version](https://badgen.net/npm/v/swipe-detect)](https://www.npmjs.com/package/swipe-detect)
[![test](https://github.com/mhfen/swipe-detect/actions/workflows/test.yml/badge.svg)](https://github.com/mhfen/swipe-detect/actions/workflows/test.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

Detect swipes on a carousel, card, or drawer with touch, mouse, or pen input. Zero dependencies. Ships as an ES module with TypeScript types.

[**Try it live**](https://fender.me/swipe-detect/examples/) · [Example code](https://github.com/mhfen/swipe-detect/tree/master/examples) · [API reference](#api-reference)

## Install

```bash
npm install swipe-detect
```

Or use `yarn add swipe-detect`.

## Quick start

Drag the slide left to advance or right to go back. The buttons sit outside the drag area. The `touch-action` setting keeps vertical scrolling and pinch zoom available.

```html
<div id="carousel">
  <div class="slide" style="touch-action: pan-y pinch-zoom; overflow: hidden; user-select: none">
    <p aria-live="polite">Slide 1 of 3</p>
  </div>
  <button>Previous</button>
  <button>Next</button>
</div>
```

```javascript
import swipeDetect from 'swipe-detect';

const carousel = document.querySelector('#carousel');
const surface = carousel.querySelector('.slide');
const label = carousel.querySelector('p');
const [prev, next] = carousel.querySelectorAll('button');
let slide = 1;

function move(step) {
  label.style.transform = '';
  slide = Math.max(1, Math.min(3, slide + step));
  label.textContent = `Slide ${slide} of 3`;
}

prev.onclick = () => move(-1);
next.onclick = () => move(1);
swipeDetect(surface, direction => move(direction === 'left' ? 1 : -1), {
  input: 'pointer',
  directions: ['left', 'right'],
  threshold: 40,
  allowedTime: 2000,
  onMove: ({ dx }) => {
    label.style.transform = `translateX(${dx}px)`;
  },
  onCancel: () => {
    label.style.transform = '';
  },
});
```

For a two-finger trackpad swipe without pressing down, add the [wheel event helper](https://github.com/mhfen/swipe-detect/blob/master/examples/trackpad.js) from the live demo. Import `listenForTrackpad` from `./trackpad.js` and call `listenForTrackpad(surface, move)`.

## Swipe to dismiss

A card can follow the drag and snap back when the gesture falls short. With these settings, a 40 px flick in 50 ms qualifies even though the normal threshold is 150 px.

```html
<div id="card" style="touch-action: pan-y pinch-zoom">Changes saved</div>
```

```javascript
import swipeDetect from 'swipe-detect';

const card = document.querySelector('#card');
swipeDetect(card, () => card.remove(), {
  input: 'pointer',
  directions: ['left', 'right'],
  flick: { minDistance: 40, minVelocity: 0.8 },
  onMove: ({ dx }) => {
    card.style.transform = `translateX(${dx}px)`;
  },
  onCancel: () => {
    card.style.transform = '';
  },
});
```

The [full example](https://github.com/mhfen/swipe-detect/blob/master/examples/dismiss.js) includes buttons to dismiss and restore the card.

## React

Use a ref to attach the detector after mount. Return a cleanup function from `useEffect` to remove the listeners on unmount.

```jsx
import { useEffect, useRef, useState } from 'react';
import swipeDetect from 'swipe-detect';

export function SwipeCounter() {
  const panel = useRef(null);
  const [count, setCount] = useState(0);

  useEffect(() => {
    const swiper = swipeDetect(panel.current, () => setCount(n => n + 1), {
      input: 'pointer',
      directions: ['left', 'right'],
    });
    return () => swiper.disable();
  }, []);

  return (
    <div ref={panel} style={{ touchAction: 'pan-y pinch-zoom' }}>
      Swipes: {count}
    </div>
  );
}
```

See the [React carousel](https://github.com/mhfen/swipe-detect/blob/master/examples/SwipeCarousel.jsx) for swipe and button navigation together.

## API reference

`swipeDetect(target, callback, options?)` starts listening immediately. The callback receives a direction (`left`, `right`, `up`, or `down`) and [gesture details](#gesture-details).

```javascript
const swiper = swipeDetect(element, (direction, { velocity }) => {
  console.log(direction, velocity);
});

// Call these when you need to pause or resume listening.
swiper.disable();
swiper.enable();
```

You can also pass the distance and time limits as positional arguments with `swipeDetect(target, callback, threshold, allowedTime)`.

### Options

| Option | Default | Description |
| --- | --- | --- |
| `input` | `'touch'` | Use `'pointer'` for mouse, pen, and touch input. Pointer capture lets a swipe finish outside the element. |
| `threshold` | `150` | Minimum movement along the dominant axis in px |
| `allowedTime` | `300` | Maximum duration in ms |
| `directions` | All four | Accepted directions. An empty array ignores every swipe. |
| `maxAngle` | `45` | Maximum deviation from the dominant axis in degrees, from 0 to 45 |
| `flick` | Disabled | Accept shorter gestures that meet both `minDistance` in px along the dominant axis and `minVelocity` in px/ms |
| `shouldStart` | Allow all | Return `false` from a `touchstart` or `pointerdown` predicate to skip the gesture before capture |
| `onMove` | — | Receives `{ dx, dy, duration }` during a drag |
| `onCancel` | — | Called once when a tracked gesture is rejected, interrupted, or disabled |

Limits are inclusive. Exact diagonals are always ignored. Time, direction, and angle filters also apply to flicks.

To start swipes only from a handle, use `shouldStart`.

```javascript
swipeDetect(card, dismiss, {
  shouldStart: event => event.target instanceof Node && handle.contains(event.target),
});
```

### Gesture details

| Field | Description |
| --- | --- |
| `dx`, `dy` | Signed displacement in px. Positive values move right and down. |
| `duration` | Elapsed time in ms |
| `distance` | Straight-line distance between start and end in px |
| `velocity` | Average speed in px/ms. Zero when the duration is zero. |
| `startX`, `startY` | Starting page coordinates in px |
| `endX`, `endY` | Ending page coordinates in px |
| `pointerType` | `'touch'` for touch events. Pointer events report the browser’s input type, such as `'mouse'`, `'pen'`, or `'touch'`. |

## Contributing

Open an issue for the change, then submit a pull request against `master`. Run `npm test` with Node 20 or later.

To run the examples from a checkout, serve the repository root and open [http://localhost:8000/examples/](http://localhost:8000/examples/).

```bash
python3 -m http.server 8000
```
