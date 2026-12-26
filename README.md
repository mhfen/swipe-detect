# swipe-detect
[![npm](https://img.shields.io/npm/v/swipe-detect.svg)](https://www.npmjs.com/package/swipe-detect)
[![test](https://github.com/mhfen/swipe-detect/actions/workflows/test.yml/badge.svg)](https://github.com/mhfen/swipe-detect/actions/workflows/test.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

A touchevent swipe detection utility for JavaScript applications.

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
| `callback` | | Called with the swipe direction |
| `threshold` | `150` | Minimum distance in px |
| `allowedTime` | `300` | Maximum swipe duration in ms |

Zero dependencies. Ships as an ES module with TypeScript types.

## Contributing

Create an Issue if there is not already one created. Open up a Pull Request against `master` with your fix branch.

### Run Tests (Node 20+)

```bash
$ npm test
```
