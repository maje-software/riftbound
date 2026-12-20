// Post only the most recent requested pose. The two large models can be shaded in parallel,
// independently of the camera, input, floor hazards and particles.
const workers = new Map();
let src;
function launch(kind) {
  if (!globalThis.Worker || !globalThis.OffscreenCanvas || !OffscreenCanvas.prototype.transferToImageBitmap)
    return null;
  try {
    src ??= globalThis.assets?.painter
      ? URL.createObjectURL(new Blob([globalThis.assets.painter], { type: 'text/javascript' }))
      : '/relicThread.js';
    const worker = new Worker(src, { type: globalThis.assets?.painter ? 'classic' : 'module', name: kind });
    const state = { latest: null, pending: null, busy: false, worker };
    worker.onmessage = ({ data }) => {
      state.latest?.frame.close();
      state.latest = data;
      if (state.pending) {
        worker.postMessage(state.pending);
        state.pending = null;
      } else state.busy = false;
    };
    worker.onerror = () => {
      worker.terminate();
      state.latest?.frame.close();
      workers.set(kind, null);
    };
    return state;
  } catch {
    return null;
  }
}
export function imageOf(g, kind, pose) {
  if (kind === 'revenant' || location.search === '?film') return null;
  if (!workers.has(kind)) workers.set(kind, launch(kind));
  const state = workers.get(kind);
  if (!state) return null;
  if (!state.busy) {
    state.worker.postMessage({ kind, pose });
    state.busy = true;
  } else state.pending = { kind, pose };
  if (!state.latest) return null;
  const { frame, anchors, left, top, w, h } = state.latest;
  g.drawImage(frame, -left, -top, w, h);
  return { ...anchors };
}
