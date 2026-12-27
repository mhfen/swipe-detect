import swipeDetect from 'swipe-detect';
import { listenForTrackpad } from './trackpad.js';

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
listenForTrackpad(surface, move);
