// URL and resource-type filters, shown in the bar the funnel button toggles.

import { $, prefs } from "./util.js";
import { scheduleRender, renderNow } from "./state.js";

// Same groups as the Network panel: [id, label, Chrome resource types].
export const TYPES = [
  ["fetch", "Fetch/XHR", ["fetch", "xhr", "eventsource", "preflight"]],
  ["document", "Doc", ["document"]],
  ["stylesheet", "CSS", ["stylesheet"]],
  ["script", "JS", ["script"]],
  ["font", "Font", ["font"]],
  ["image", "Img", ["image"]],
  ["media", "Media", ["media"]],
  ["manifest", "Manifest", ["manifest"]],
  ["websocket", "WS", ["websocket"]],
  ["wasm", "Wasm", ["wasm"]],
  ["other", "Other", []],
];
const typeGroup = (kind) => (TYPES.find((t) => t[2].includes(kind)) || TYPES.at(-1))[0];
const activeTypes = new Set(prefs.get("types", []));

export function passesFilters(e) {
  const url = $("filter").value.toLowerCase();
  if (url && !e.url.toLowerCase().includes(url)) return false;
  return !activeTypes.size || activeTypes.has(typeGroup(e.kind));
}

export const filtersActive = () => !!$("filter").value || activeTypes.size > 0;

function renderTypes() {
  $("types").innerHTML = `<button data-type="" class="${activeTypes.size ? "" : "on"}">All</button><span class="sep"></span>` +
    TYPES.map(([id, label]) => `<button data-type="${id}" class="${activeTypes.has(id) ? "on" : ""}">${label}</button>`).join("");
}

// The funnel is highlighted while the bar is open and filled while a filter applies.
export function updateFunnel() {
  const open = !$("filterbar").hidden;
  $("funnel").classList.toggle("on", open);
  $("funnel").classList.toggle("active", filtersActive());
  $("funnel").title = open ? "Hide filters" : "Show filters";
}

export function initFilters() {
  renderTypes();
  $("filterbar").hidden = !prefs.get("filterbarOpen", false);

  // Click picks one type, Cmd/Ctrl-click adds or removes it, "All" clears.
  $("types").addEventListener("click", (ev) => {
    const b = ev.target.closest("button");
    if (!b) return;
    const t = b.dataset.type;
    if (!t) activeTypes.clear();
    else if (ev.metaKey || ev.ctrlKey) activeTypes.has(t) ? activeTypes.delete(t) : activeTypes.add(t);
    else { activeTypes.clear(); activeTypes.add(t); }
    prefs.set("types", [...activeTypes]);
    renderTypes();
    renderNow();
  });

  $("funnel").onclick = () => {
    const bar = $("filterbar");
    bar.hidden = !bar.hidden;
    prefs.set("filterbarOpen", !bar.hidden);
    if (!bar.hidden) $("filter").focus();
    updateFunnel();
  };

  $("filter").addEventListener("input", scheduleRender);
}
