export type SwipeDirection = 'left' | 'right' | 'up' | 'down';

export interface SwipeOptions {
  input?: 'touch' | 'pointer';
  shouldStart?: (event: TouchEvent | PointerEvent) => boolean;
  threshold?: number;
  allowedTime?: number;
  directions?: readonly SwipeDirection[];
  maxAngle?: number;
  flick?: { minDistance: number; minVelocity: number };
  onMove?: (move: SwipeMove) => void;
  onCancel?: () => void;
}

export interface SwipeMove {
  dx: number;
  dy: number;
  duration: number;
}

export interface SwipeDetails {
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  pointerType: string;
  dx: number;
  dy: number;
  duration: number;
  distance: number;
  velocity: number;
}

export type SwipeCallback = (direction: SwipeDirection, details: SwipeDetails) => void;

export interface SwipeDetect {
  readonly target: EventTarget;
  callback: SwipeCallback;
  threshold: number;
  allowedTime: number;
  directions?: readonly SwipeDirection[];
  maxAngle: number;
  enable(): void;
  disable(): void;
}

export default function swipeDetect(
  target: EventTarget,
  callback: SwipeCallback,
  options: SwipeOptions,
): SwipeDetect;

export default function swipeDetect(
  target: EventTarget,
  callback: SwipeCallback,
  threshold?: number,
  allowedTime?: number,
): SwipeDetect;
