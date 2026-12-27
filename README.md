# swipe-detect
[![npm version](https://badgen.net/npm/v/swipe-detect)](https://www.npmjs.com/package/swipe-detect)
[![test](https://github.com/mhfen/swipe-detect/actions/workflows/test.yml/badge.svg)](https://github.com/mhfen/swipe-detect/actions/workflows/test.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

A swipe detection utility for JavaScript applications with touch and pointer support. Zero dependencies. Ships as an ES module with TypeScript types.

## Install

```bash
$ npm install --save swipe-detect
```
or
```bash
$ yarn add swipe-detect
```

## Usage

```javascript
import swipeDetect from 'swipe-detect';

const swiper = swipeDetect(element, (direction) => {
  console.log(direction); // 'left' | 'right' | 'up' | 'down'
}, 150, 300);

swiper.disable(); // remove listeners, e.g. on unmount
swiper.enable();  // re-attach
```

| Argument | Default | Description |
| --- | --- | --- |
| `target` | | Element to listen on |
| `callback` | | Called with the swipe direction and gesture details |
| `threshold` | `150` | Minimum distance in px |
| `allowedTime` | `300` | Maximum swipe duration in ms |

You can also pass an options object as the third argument. For example, a carousel can accept horizontal swipes within 20° of the horizontal axis.

```javascript
const swiper = swipeDetect(element, (direction) => {
  console.log(direction);
}, {
  threshold: 80,
  allowedTime: 400,
  directions: ['left', 'right'],
  maxAngle: 20,
});
```

| Option | Default | Description |
| --- | --- | --- |
| `input` | `'touch'` | Use `'pointer'` for mouse, pen, and touch input |
| `shouldStart` | Allow all | Return `false` from a start-event predicate to skip the gesture |
| `threshold` | `150` | Minimum movement along the dominant axis in px |
| `allowedTime` | `300` | Maximum duration in ms |
| `directions` | All four | Accepted directions. An empty array ignores every swipe. |
| `maxAngle` | `45` | Maximum deviation from the dominant axis in degrees, from 0 to 45 |
| `flick` | Disabled | Accept shorter gestures that meet both `minDistance` and `minVelocity` |

The limits are inclusive. Exact diagonals are always ignored.

Use `shouldStart` to limit swipes to a handle. It receives the original `touchstart` or `pointerdown` event before pointer capture.

```javascript
swipeDetect(card, dismiss, {
  shouldStart: (event) => event.target instanceof Node && handle.contains(event.target),
});
```

For shorter flicks, set `flick` alongside the normal threshold. This example accepts a 90 px swipe in 60 ms.

```javascript
swipeDetect(element, onSwipe, {
  flick: { minDistance: 90, minVelocity: 1.5 },
});
```

Both limits are inclusive. `minDistance` measures movement along the dominant axis in px. `minVelocity` measures average straight-line speed in px/ms. The time, direction, and angle filters apply to all swipes.

### Live feedback

Use `onMove` to follow a drag. It receives signed `dx` and `dy` in px from the starting point and elapsed `duration` in ms. The swipe callback runs on a successful release. Otherwise, `onCancel` runs once when the gesture is rejected, interrupted, or disabled.

```javascript
swipeDetect(card, dismiss, {
  directions: ['left', 'right'],
  onMove: ({ dx }) => {
    card.style.transform = `translateX(${dx}px)`;
  },
  onCancel: () => {
    card.style.transform = '';
  },
});
```

### Gesture details

The callback receives the direction first and a `SwipeDetails` object second.

```javascript
swipeDetect(element, (direction, { velocity }) => {
  console.log(direction, velocity);
});
```

| Field | Description |
| --- | --- |
| `dx`, `dy` | Signed displacement in px. Positive values move right and down. |
| `duration` | Elapsed time in ms |
| `distance` | Straight-line distance between start and end in px |
| `velocity` | Average speed in px/ms. Zero when the duration is zero. |
| `startX`, `startY` | Starting page coordinates in px |
| `endX`, `endY` | Ending page coordinates in px |
| `pointerType` | `'touch'` for touch events. Pointer events report the browser’s input type, such as `'mouse'`, `'pen'`, or `'touch'`. |

### Pointer Events

Set `input: 'pointer'` to listen for primary pointer gestures. On elements that support pointer capture, a swipe can end outside the element. The browser releases capture when the pointer goes up or is canceled.

```javascript
swipeDetect(carousel, (direction) => {
  console.log(direction);
}, { input: 'pointer', directions: ['left', 'right'] });
```

Allow vertical page scrolling and pinch zoom on a horizontal carousel.

```css
.carousel {
  touch-action: pan-y pinch-zoom;
}
```

## Contributing

Create an Issue if there is not already one created. Open up a Pull Request against `master` with your fix branch.

### Run Tests (Node 20+)

```bash
$ npm test
```
