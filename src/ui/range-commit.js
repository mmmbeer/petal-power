// Native ranges can fire change on each key repeat or before pointerup.
// Keep the label live, then commit once when the interaction ends.
export function onRangeCommit(input, commit, cancel) {
  let pointer = null, key = null;
  const keys = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft', 'PageUp', 'PageDown', 'Home', 'End'];
  const finish = () => {
    if (pointer === null && !key) return;
    pointer = key = null;
    commit();
  };
  input.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return;
    pointer = e.pointerId;
    input.setPointerCapture(pointer);
  };
  input.onpointerup = input.onlostpointercapture = e => {
    if (e.pointerId === pointer) finish();
  };
  input.onpointercancel = e => {
    if (pointer !== e.pointerId) return;
    pointer = null;
    cancel();
  };
  input.onkeydown = e => {
    if (keys.includes(e.key)) key = e.key;
  };
  input.onkeyup = e => {
    if (key === e.key) finish();
  };
  input.onblur = finish;
  // Also support assistive technology that emits only change.
  input.onchange = () => {
    if (!key && pointer === null) commit();
  };
}
