// Shared panel state and the render scheduler. Modules change state, then call
// scheduleRender() (batched) or renderNow(); main.js registers the renderer.

export const state = {
  entries: [],      // every captured request, see capture.js for the shape
  visible: [],      // entries that pass the current filters and search
  selectedId: null, // entry shown in the detail pane
  matcher: null,    // RegExp for the current search, or null
};

let renderer = () => {};
let timer;

export const setRenderer = (fn) => { renderer = fn; };
export function scheduleRender() { clearTimeout(timer); timer = setTimeout(renderer, 80); }
export function renderNow() { clearTimeout(timer); renderer(); }

export const selectedEntry = () => state.entries.find((e) => e.id === state.selectedId);

export function select(id) {
  state.selectedId = id;
  renderNow();
}
