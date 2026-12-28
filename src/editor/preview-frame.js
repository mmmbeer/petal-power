let previewFrame = 0;
function schedulePreview(draw) {
  if (previewFrame) return;
  previewFrame = requestAnimationFrame(() => {
    previewFrame = 0;
    draw();
  });
}
function cancelPreview() {
  if (previewFrame) cancelAnimationFrame(previewFrame);
  previewFrame = 0;
}

export { cancelPreview, schedulePreview };
