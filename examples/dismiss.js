import swipeDetect from 'swipe-detect';

const card = document.querySelector('#card');
const restore = document.querySelector('#restore');

function dismiss() {
  card.hidden = true;
  card.style.transform = '';
  restore.hidden = false;
  restore.focus();
}

card.querySelector('button').onclick = dismiss;
restore.onclick = () => {
  restore.hidden = true;
  card.hidden = false;
  card.querySelector('button').focus();
};

swipeDetect(card, dismiss, {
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
