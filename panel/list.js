// The request table: rows, selection, keyboard navigation and the row menu.

import { $, esc } from "./util.js";
import { state, select } from "./state.js";
import { showMenu } from "./menu.js";
import { menuItemsFor } from "./actions.js";

let lastSelected = null;

export function renderList(columns) {
  $("rows").innerHTML = state.visible.map((e) => {
    const failed = e.status >= 400 || e.status === 0;
    const cls = `${e.id === state.selectedId ? "sel " : ""}${failed ? "err" : ""}`;
    return `<tr data-id="${e.id}" class="${cls}" title="${esc(`${e.method} ${e.url}`)}">` +
      columns.map((c) => `<td class="c-${c.id}${c.right ? " right" : ""}">${c.cell(e)}</td>`).join("") + "</tr>";
  }).join("");

  // Only scroll when the selection changes, so streaming requests don't move the list.
  if (state.selectedId !== lastSelected) {
    lastSelected = state.selectedId;
    document.querySelector("tr.sel")?.scrollIntoView({ block: "nearest" });
  }
}

const rowId = (target) => {
  const tr = target.closest("tr[data-id]");
  return tr ? Number(tr.dataset.id) : null;
};

export function initList() {
  $("rows").addEventListener("click", (ev) => {
    const id = rowId(ev.target);
    if (id == null) return;
    select(id);
    $("list").focus();
  });

  $("rows").addEventListener("contextmenu", (ev) => {
    const id = rowId(ev.target);
    if (id == null) return;
    ev.preventDefault();
    select(id);
    const entry = state.entries.find((e) => e.id === id);
    if (entry) showMenu(ev.clientX, ev.clientY, menuItemsFor(entry));
  });

  $("list").addEventListener("keydown", (ev) => {
    if (ev.key !== "ArrowDown" && ev.key !== "ArrowUp") return;
    ev.preventDefault();
    const list = state.visible;
    const i = list.findIndex((e) => e.id === state.selectedId);
    const next = list[Math.max(0, Math.min(list.length - 1, i + (ev.key === "ArrowDown" ? 1 : -1)))];
    if (next) select(next.id);
  });
}
