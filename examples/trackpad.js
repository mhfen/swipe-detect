// A horizontal trackpad gesture can emit many wheel events, including momentum.
export function listenForTrackpad(element, move) {
  let distance = 0;
  let timer;

  function onWheel(event) {
    const { deltaX, deltaY, ctrlKey } = event;
    if (ctrlKey || Math.abs(deltaX) <= Math.abs(deltaY)) return;

    event.preventDefault();
    clearTimeout(timer);
    timer = setTimeout(() => {
      distance = 0;
    }, 200);

    if (Math.abs(distance) >= 40) return;
    distance += deltaX;
    if (Math.abs(distance) >= 40) move(Math.sign(distance));
  }

  element.addEventListener('wheel', onWheel, { passive: false });
  return () => {
    clearTimeout(timer);
    element.removeEventListener('wheel', onWheel);
  };
}
