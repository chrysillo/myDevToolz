// The detail pane: a tab strip over the selected request, match navigation,
// copy actions and the resizable split. Tabs live in ./tabs/, one module each.
//
// A tab is { id, label, available?(entry), render(container, entry, { matcher }) }.
// Anything a tab wraps in <mark> becomes reachable with ▲▼ / Enter.

import { $, esc, prefs, copyText, toast, drag } from "./util.js";
import { state, select } from "./state.js";
import { showMenu } from "./menu.js";
import { menuItemsFor } from "./actions.js";
import headersTab from "./tabs/headers.js";
import previewTab from "./tabs/preview.js";
import responseTab from "./tabs/response.js";

export const TABS = [headersTab, previewTab, responseTab];

let chosenTab = prefs.get("detailTab", "preview");
let builtKey = "";
let current = -1;

const content = () => $("content");
// Only marks that are on screen; collapsed JSON branches hide theirs.
const marks = () => [...content().querySelectorAll("mark")].filter((m) => m.offsetParent !== null);

function tabsFor(entry) {
  return TABS.filter((t) => !t.available || t.available(entry));
}

export function renderDetail(entry, matcher) {
  const open = !!entry;
  $("detail").hidden = $("split").hidden = !open;
  if (!open) { builtKey = ""; return; }

  const tabs = tabsFor(entry);
  const tab = tabs.find((t) => t.id === chosenTab) || tabs[0];

  $("tabs").innerHTML = tabs.map((t) =>
    `<button data-tab="${t.id}" class="${t === tab ? "on" : ""}">${esc(t.label)}</button>`).join("");

  // Rebuild only when something the tab shows has changed, so scroll and
  // expanded JSON nodes survive unrelated renders.
  const key = [entry.id, tab.id, matcher ? matcher.source + matcher.flags : "", entry.version].join("|");
  if (key !== builtKey) {
    builtKey = key;
    const el = content();
    el.className = `tab-${tab.id}`;
    el.replaceChildren();
    el.scrollTop = 0;
    tab.render(el, entry, { matcher });
    current = -1;
    if (matcher) step(1);
  }
  updateNav();
}

function updateNav() {
  const count = state.matcher ? marks().length : 0;
  $("nav").hidden = !count;
  $("pos").textContent = count ? `${Math.max(current, 0) + 1} / ${count}` : "";
}

// Moves to the next (1) or previous (-1) highlighted match in the open tab.
export function step(dir) {
  const all = marks();
  if (!all.length) return;
  content().querySelector("mark.cur")?.classList.remove("cur");
  current = (current + dir + all.length) % all.length;
  all[current].classList.add("cur");
  all[current].scrollIntoView({ block: "center" });
  updateNav();
}

export function initDetail() {
  $("tabs").addEventListener("click", (ev) => {
    const b = ev.target.closest("button[data-tab]");
    if (!b) return;
    chosenTab = b.dataset.tab;
    prefs.set("detailTab", chosenTab);
    select(state.selectedId);
  });
  $("close").onclick = () => select(null);
  $("prev").onclick = () => step(-1);
  $("next").onclick = () => step(1);
  $("copy-response").onclick = () => {
    const e = state.entries.find((x) => x.id === state.selectedId);
    if (!e) return;
    if (e.raw == null) toast("No response body to copy");
    else copyText(e.raw, "Response copied");
  };
  $("more").onclick = (ev) => {
    const e = state.entries.find((x) => x.id === state.selectedId);
    const r = ev.currentTarget.getBoundingClientRect();
    if (e) showMenu(r.left, r.bottom + 2, menuItemsFor(e));
  };

  // Draggable split between the list and the pane; the width is remembered.
  const width = prefs.get("detailWidth", null);
  if (width) $("detail").style.width = width;
  $("split").addEventListener("mousedown", (ev) => {
    ev.preventDefault();
    const main = $("main").getBoundingClientRect();
    $("split").classList.add("drag");
    document.body.classList.add("resizing");
    drag((m) => {
      const w = Math.max(200, Math.min(main.width - 120, main.right - m.clientX));
      $("detail").style.width = `${(w / main.width) * 100}%`;
    }, () => {
      $("split").classList.remove("drag");
      document.body.classList.remove("resizing");
      prefs.set("detailWidth", $("detail").style.width);
    });
  });
}
