// Keep serialized drawings independent of the DOM, canvas caches and undo stack.
export const drawingKey = 'petalStudio.v1';

export function encodeDrawing({ items, mode, savedDrawing }, name) {
  return JSON.stringify({ items, mode, savedDrawing, name });
}

export function decodeDrawing(raw, modes) {
  if (!raw) return null;
  const drawing = JSON.parse(raw);
  if (!Array.isArray(drawing?.items)) return null;
  const { items, mode, savedDrawing, name } = drawing;
  // Before whole-canvas styles, each stroke carried its own medium.
  const medium = mode ?? items.at(-1)?.mode;
  return {
    items: items.map(({ mode: legacy, ...item }) => item),
    mode: Number.isInteger(medium) && modes[medium] ? medium : 0,
    savedDrawing: Array.isArray(savedDrawing?.items) ? savedDrawing : null,
    name: name || 'Untitled garden',
  };
}
