// Separable tent kernel. Sum integer pigment and coverage separately so
// transparent pixels add no color and cropped tiles agree down to the byte.
export function blend(field, scratch, w, h, r) {
  for (let y = 0; y < h; y++) {
    for (let i = y*w + r; i < (y+1)*w - r; i++) {
      let sum = field[i] * (r+1);
      for (let d = 1; d <= r; d++) sum += (field[i-d] + field[i+d]) * (r+1-d);
      scratch[i] = sum;
    }
  }
  for (let y = r; y < h-r; y++) {
    for (let i = y*w + r; i < (y+1)*w - r; i++) {
      let sum = scratch[i] * (r+1);
      for (let d = 1; d <= r; d++) sum += (scratch[i-d*w] + scratch[i+d*w]) * (r+1-d);
      field[i] = sum;
    }
  }
}
