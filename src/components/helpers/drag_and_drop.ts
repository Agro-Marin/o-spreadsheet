type EventFn = (ev: PointerEvent) => void;

/**
 * Start listening to pointer events and apply the given callbacks.
 *
 * @returns A function to remove the listeners.
 */
export function startDnd(onPointerMove: EventFn, onPointerUp: EventFn) {
  const removeListeners = () => {
    window.removeEventListener("pointerup", _onPointerUp, { capture: true });
    window.removeEventListener("dragstart", _onDragStart);
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("wheel", onPointerMove);
  };
  const _onPointerUp = (ev: PointerEvent) => {
    onPointerUp(ev);
    removeListeners();
  };
  function _onDragStart(ev: DragEvent) {
    ev.preventDefault();
  }
  window.addEventListener("pointerup", _onPointerUp, { capture: true });
  window.addEventListener("dragstart", _onDragStart);
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("wheel", onPointerMove, { passive: false });

  return removeListeners;
}
