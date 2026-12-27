import swipeDetect from 'swipe-detect';

const carousel = document.querySelector('#carousel');
const label = carousel.querySelector('p');
const [prev, next] = carousel.querySelectorAll('button');
let slide = 1;

function move(step) {
  slide = Math.max(1, Math.min(3, slide + step));
  label.textContent = `Slide ${slide} of 3`;
}

prev.onclick = () => move(-1);
next.onclick = () => move(1);
swipeDetect(carousel, direction => move(direction === 'left' ? 1 : -1), {
  input: 'pointer',
  directions: ['left', 'right'],
  threshold: 60,
});
