import React, { useEffect, useRef, useState } from 'react';
import swipeDetect from 'swipe-detect';
import { listenForTrackpad } from './trackpad.js';

export default function SwipeCarousel() {
  const carousel = useRef(null);
  const [slide, setSlide] = useState(1);
  const [offset, setOffset] = useState(0);

  function move(step) {
    setOffset(0);
    setSlide(current => Math.max(1, Math.min(3, current + step)));
  }

  useEffect(() => {
    const swiper = swipeDetect(carousel.current, direction => {
      move(direction === 'left' ? 1 : -1);
    }, {
      input: 'pointer',
      directions: ['left', 'right'],
      threshold: 40,
      allowedTime: 2000,
      onMove: ({ dx }) => setOffset(dx),
      onCancel: () => setOffset(0),
    });
    const stopTrackpad = listenForTrackpad(carousel.current, move);
    return () => {
      stopTrackpad();
      swiper.disable();
    };
  }, []);

  return (
    <div>
      <div ref={carousel} style={{ touchAction: 'pan-y pinch-zoom', overflow: 'hidden', userSelect: 'none' }}>
        <p aria-live="polite" style={{ transform: `translateX(${offset}px)` }}>Slide {slide} of 3</p>
      </div>
      <button onClick={() => move(-1)}>Previous</button>
      <button onClick={() => move(1)}>Next</button>
    </div>
  );
}
