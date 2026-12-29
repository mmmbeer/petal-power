// A pointer can produce multiple positions per display frame. Keep the last
// transform but continue collecting every freehand sample in stroke.js.
let previewFrame = 0, pending;
function schedulePreview(draw) {
  pending = draw;
  if (!previewFrame) previewFrame = requestAnimationFrame(flushPreview);
}
function flushPreview() {
  const draw = pending;
  cancelPreview();
  draw?.();
}
function cancelPreview() {
  if (previewFrame) cancelAnimationFrame(previewFrame);
  previewFrame = 0;
  pending = null;
}

export { cancelPreview, flushPreview, schedulePreview };
