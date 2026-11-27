// Request list columns: definitions, saved widths/visibility, resizing and
// the header menu. To add a column, add an entry to COLUMNS.

import { $, esc, fmtSize, fmtTime, shortType, prefs, drag } from "./util.js";
import { renderNow } from "./state.js";
import { showMenu } from "./menu.js";
import { MAX_HITS } from "./search.js";

// fixed: always shown and takes the leftover width.
// narrow: still shown while the detail pane is open.
// whenSearching: only shown while there is a search.
export const COLUMNS = [
  { id: "name", label: "Name", on: true, narrow: true, fixed: true, cell: (e) => esc(e.name) },
  { id: "path", label: "Path", on: false, width: 220, cell: (e) => esc(e.path) },
  { id: "host", label: "Domain", on: false, width: 140, cell: (e) => esc(e.host) },
  { id: "method", label: "Method", on: false, width: 60, cell: (e) => esc(e.method) },
  { id: "status", label: "Status", on: true, width: 52, cell: (e) => e.status || "—" },
  { id: "type", label: "Type", on: true, width: 76, cell: (e) => esc(e.kind === "other" ? shortType(e.mime) : e.kind) },
  { id: "size", label: "Size", on: true, width: 66, right: true, cell: (e) => fmtSize(e.size) },
  { id: "time", label: "Time", on: false, width: 66, right: true, cell: (e) => fmtTime(e.time) },
  { id: "hits", label: "Matches", on: true, narrow: true, whenSearching: true, width: 62, right: true,
    cell: (e) => `${e.hits.length}${e.hits.length === MAX_HITS ? "+" : ""}` },
];

const saved = prefs.get("columns", {});
for (const c of COLUMNS) {
  c.defaults = { on: c.on, width: c.width };
  if (saved[c.id]) Object.assign(c, saved[c.id]);
}
const save = () => prefs.set("columns", Object.fromEntries(COLUMNS.map((c) => [c.id, { on: c.on, width: c.width }])));

let shown = [], builtKey = "";

// Rebuilds the header when the set of columns or their widths change; returns the shown columns.
export function applyColumns({ searching, narrow }) {
  shown = COLUMNS.filter((c) => c.fixed || (c.on && (!narrow || c.narrow) && (!c.whenSearching || searching)));
  const key = shown.map((c) => `${c.id}:${c.width || ""}`).join();
  if (key !== builtKey) {
    builtKey = key;
    $("cols").innerHTML = shown.map((c) => `<col${c.fixed ? "" : ` style="width:${c.width}px"`}>`).join("");
    $("head").innerHTML = shown.map((c, i) =>
      `<th class="${c.right ? "right" : ""}">${c.label}${i < shown.length - 1 ? `<span class="grip" data-i="${i}"></span>` : ""}</th>`).join("");
  }
  return shown;
}

export function initColumns() {
  // Dragging the border right of a column resizes it; the border right of Name
  // resizes the column after it instead.
  $("head").addEventListener("mousedown", (ev) => {
    const grip = ev.target.closest(".grip");
    if (!grip || ev.button !== 0) return;
    ev.preventDefault();
    const i = Number(grip.dataset.i);
    const target = shown[i].fixed ? shown[i + 1] : shown[i];
    const sign = shown[i].fixed ? -1 : 1;
    const startX = ev.clientX, startW = target.width;
    const colEl = $("cols").children[shown.indexOf(target)];
    grip.classList.add("drag");
    document.body.classList.add("resizing");
    drag((m) => {
      target.width = Math.max(32, Math.round(startW + sign * (m.clientX - startX)));
      colEl.style.width = `${target.width}px`;
    }, () => {
      grip.classList.remove("drag");
      document.body.classList.remove("resizing");
      save();
      renderNow();
    });
  });

  $("head").addEventListener("contextmenu", (ev) => {
    ev.preventDefault();
    showMenu(ev.clientX, ev.clientY, [
      ...COLUMNS.filter((c) => !c.fixed).map((c) => ({
        label: c.label, checked: c.on, hint: c.whenSearching ? "(when searching)" : "",
        action: () => { c.on = !c.on; save(); renderNow(); },
      })),
      "-",
      { label: "Reset columns", action: () => { COLUMNS.forEach((c) => Object.assign(c, c.defaults)); save(); renderNow(); } },
    ]);
  });
}
