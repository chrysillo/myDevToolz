// Entry point: wires the modules together and owns the render pass.

import { $ } from "./util.js";
import { state, setRenderer, scheduleRender, renderNow, select, selectedEntry } from "./state.js";
import { startCapture, clearEntries } from "./capture.js";
import { buildMatcher, findHits } from "./search.js";
import { initFilters, passesFilters, updateFunnel } from "./filters.js";
import { initColumns, applyColumns } from "./columns.js";
import { initList, renderList } from "./list.js";
import { initDetail, renderDetail, step } from "./detail.js";

if (chrome.devtools.panels.themeName === "dark") document.documentElement.classList.add("dark");

const toggled = (id) => $(id).classList.contains("on");

function render() {
  const { re, error } = buildMatcher($("q").value, { regex: toggled("regex"), matchCase: toggled("case") });
  state.matcher = re;
  $("qfield").classList.toggle("bad", error);
  updateFunnel();

  let total = 0;
  state.visible = [];
  for (const e of state.entries) {
    if (!passesFilters(e)) continue;
    e.hits = re ? findHits(e.body, re) : [];
    if (re && !e.hits.length) continue;
    total += e.hits.length;
    state.visible.push(e);
  }
  if (!state.visible.some((e) => e.id === state.selectedId)) state.selectedId = null;

  renderList(applyColumns({ searching: !!re, narrow: state.selectedId != null }));

  const { entries, visible } = state;
  $("empty").textContent = visible.length ? ""
    : !entries.length ? "Recording network activity…\nReload the page to capture requests."
    : "No responses match.";
  $("stats").textContent = error ? "Invalid regex"
    : re ? `${total} match${total === 1 ? "" : "es"} · ${visible.length} of ${entries.length}`
    : visible.length < entries.length ? `${visible.length} / ${entries.length} requests`
    : `${entries.length} requests`;

  renderDetail(selectedEntry(), re);
}

setRenderer(render);
initFilters();
initColumns();
initList();
initDetail();
startCapture({ preserveLog: () => $("preserve").checked });

$("q").addEventListener("input", scheduleRender);
["regex", "case"].forEach((id) => { $(id).onclick = () => { $(id).classList.toggle("on"); renderNow(); }; });
$("clear").onclick = clearEntries;

// The × inside a text field clears it; it only shows while the field has text.
document.querySelectorAll("[data-clears]").forEach((btn) => {
  const input = $(btn.dataset.clears);
  const sync = () => { btn.hidden = !input.value; };
  input.addEventListener("input", sync);
  btn.onclick = () => { input.value = ""; sync(); input.focus(); renderNow(); };
  sync();
});

$("q").addEventListener("keydown", (ev) => {
  if (ev.key !== "Enter") return;
  if (state.selectedId == null) { if (state.visible.length) select(state.visible[0].id); return; }
  step(ev.shiftKey ? -1 : 1);
});
document.addEventListener("keydown", (ev) => {
  if (ev.key === "Escape" && state.selectedId != null) select(null);
  if ((ev.metaKey || ev.ctrlKey) && ev.key === "f") { ev.preventDefault(); $("q").select(); }
});

render();
