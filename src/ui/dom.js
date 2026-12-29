const $ = (s) => document.querySelector(s),
  all = (s) => Array.from(document.querySelectorAll(s));
function pressed(b, on, cls = 'selected') {
  b.classList.toggle(cls, on);
  if (b.getAttribute('aria-pressed') !== String(on)) b.setAttribute('aria-pressed', on);
}

// Static thumbnails should survive the loss of a drawing context.
function thumbnail(canvas) {
  const img = new Image();
  img.alt = '';
  img.src = canvas.toDataURL();
  return img;
}

export { $, all, pressed, thumbnail };
