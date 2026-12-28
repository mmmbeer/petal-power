import { studio } from '../editor/state.js';

function toolCursor() {
  return studio.space || studio.tool === 'hand'
    ? 'grab'
    : studio.tool === 'select'
      ? 'default'
      : 'crosshair';
}

export { toolCursor };
