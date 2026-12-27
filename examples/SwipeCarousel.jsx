import React, { useEffect, useRef, useState } from 'react';
import swipeDetect from 'swipe-detect';

export default function SwipeCarousel() {
  const carousel = useRef(null);
  const [slide, setSlide] = useState(1);

  function move(step) {
    setSlide(current => Math.max(1, Math.min(3, current + step)));
  }

  useEffect(() => {
    const swiper = swipeDetect(carousel.current, direction => {
      move(direction === 'left' ? 1 : -1);
    }, {
      input: 'pointer',
      directions: ['left', 'right'],
      threshold: 60,
    });
    return () => swiper.disable();
  }, []);

  return (
    <div ref={carousel} style={{ touchAction: 'pan-y pinch-zoom' }}>
      <p aria-live="polite">Slide {slide} of 3</p>
      <button onClick={() => move(-1)}>Previous</button>
      <button onClick={() => move(1)}>Next</button>
    </div>
  );
}
