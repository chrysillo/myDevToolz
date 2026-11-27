// Context menu used across the panel.
// Items: { label, action, checked?, hint?, disabled? } or "-" for a separator.

import { esc } from "./util.js";

let el;

function hide() { if (el) el.hidden = true; }

export function showMenu(x, y, items) {
  if (!el) {
    el = Object.assign(document.createElement("div"), { id: "menu", hidden: true });
    document.body.appendChild(el);
    el.addEventListener("click", (ev) => {
      const row = ev.target.closest("[data-i]");
      const item = row && el.items[row.dataset.i];
      if (!item || item.disabled) return;
      hide();
      item.action();
    });
  }
  el.items = items;
  el.innerHTML = items.map((it, i) => it === "-" ? "<hr>" :
    `<div data-i="${i}" class="${it.disabled ? "disabled" : ""}"><span class="tick">${it.checked ? "✓" : ""}</span>` +
    `${esc(it.label)}${it.hint ? ` <span class="dim">${esc(it.hint)}</span>` : ""}</div>`).join("");
  el.hidden = false;
  const r = el.getBoundingClientRect();
  el.style.left = `${Math.max(0, Math.min(x, innerWidth - r.width - 4))}px`;
  el.style.top = `${Math.max(0, Math.min(y, innerHeight - r.height - 4))}px`;
}

export const menuOpen = () => !!el && !el.hidden;

addEventListener("mousedown", (ev) => { if (!ev.target.closest("#menu")) hide(); });
addEventListener("blur", hide);
addEventListener("keydown", (ev) => { if (ev.key === "Escape" && menuOpen()) { hide(); ev.stopImmediatePropagation(); } }, true);
