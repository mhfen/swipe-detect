export type SwipeDirection = 'left' | 'right' | 'up' | 'down';

export interface SwipeOptions {
  threshold?: number;
  allowedTime?: number;
  directions?: readonly SwipeDirection[];
  maxAngle?: number;
}

export interface SwipeDetect {
  readonly target: EventTarget;
  callback: (direction: SwipeDirection) => void;
  threshold: number;
  allowedTime: number;
  directions?: readonly SwipeDirection[];
  maxAngle: number;
  enable(): void;
  disable(): void;
}

export default function swipeDetect(
  target: EventTarget,
  callback: (direction: SwipeDirection) => void,
  options: SwipeOptions,
): SwipeDetect;

export default function swipeDetect(
  target: EventTarget,
  callback: (direction: SwipeDirection) => void,
  threshold?: number,
  allowedTime?: number,
): SwipeDetect;
