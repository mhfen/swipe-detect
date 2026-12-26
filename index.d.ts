export type SwipeDirection = 'left' | 'right' | 'up' | 'down';

export interface SwipeDetect {
  readonly target: EventTarget;
  callback: (direction: SwipeDirection) => void;
  threshold: number;
  allowedTime: number;
  enable(): void;
  disable(): void;
}

export default function swipeDetect(
  target: EventTarget,
  callback: (direction: SwipeDirection) => void,
  threshold?: number,
  allowedTime?: number,
): SwipeDetect;
