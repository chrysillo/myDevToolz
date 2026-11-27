// Preview tab: a collapsible JSON tree, like the Network panel's Preview.
// - Click a row to expand or collapse it; Alt-click does the whole subtree.
// - While searching, branches containing a match open and matches are highlighted.
// - Right-click a row to copy its value or property path.
// Children render when a node first opens, and big arrays/objects in pages.

import { esc } from "../util.js";
import { highlight, test } from "../search.js";
import { showMenu } from "../menu.js";
import { copyText } from "../util.js";

const PAGE = 200;
const PREVIEW_ITEMS = 5;
const IDENT = /^[A-Za-z_$][\w$]*$/;

const isBranch = (v) => v !== null && typeof v === "object";
const childPath = (path, key, inArray) =>
  inArray ? `${path}[${key}]` : IDENT.test(key) ? (path ? `${path}.${key}` : key) : `${path}[${JSON.stringify(key)}]`;

function primitiveClass(v) {
  if (v === null) return "jt-null";
  return { string: "jt-str", number: "jt-num", boolean: "jt-bool" }[typeof v] || "";
}
const primitiveText = (v) => (typeof v === "string" ? JSON.stringify(v) : String(v));

// Short inline summary, e.g. {id: 1, name: "Bob", tags: Array(2), …}
function summary(value) {
  const short = (v) => isBranch(v) ? (Array.isArray(v) ? `Array(${v.length})` : "{…}")
    : typeof v === "string" ? JSON.stringify(v.length > 30 ? v.slice(0, 30) + "…" : v) : String(v);
  if (Array.isArray(value)) {
    const items = value.slice(0, PREVIEW_ITEMS).map(short);
    return `(${value.length}) [${items.join(", ")}${value.length > PREVIEW_ITEMS ? ", …" : ""}]`;
  }
  const keys = Object.keys(value);
  const items = keys.slice(0, PREVIEW_ITEMS).map((k) => `${k}: ${short(value[k])}`);
  return `{${items.join(", ")}${keys.length > PREVIEW_ITEMS ? ", …" : ""}}`;
}

// Does this value, or any key or value under it, match the search?
function containsMatch(value, ctx) {
  if (!ctx.matcher) return false;
  if (!isBranch(value)) return test(primitiveText(value), ctx.matcher);
  if (ctx.memo.has(value)) return ctx.memo.get(value);
  const inArray = Array.isArray(value);
  let found = false;
  for (const k of Object.keys(value)) {
    if ((!inArray && test(k, ctx.matcher)) || containsMatch(value[k], ctx)) { found = true; break; }
  }
  ctx.memo.set(value, found);
  return found;
}

function buildNode(key, value, path, ctx, { root = false, inArray = false } = {}) {
  const node = document.createElement("div");
  node.className = "jt-node";
  node.jt = { value, path, ctx, built: false };

  const line = document.createElement("div");
  line.className = "jt-line";
  let html = "";
  if (isBranch(value)) html += `<span class="jt-toggle"></span>`;
  if (key != null) html += `<span class="${inArray ? "jt-index" : "jt-key"}">${highlight(key, ctx.matcher)}</span><span class="jt-colon">: </span>`;
  html += isBranch(value)
    ? `<span class="jt-summary">${esc(summary(value))}</span>`
    : `<span class="${primitiveClass(value)}">${highlight(primitiveText(value), ctx.matcher)}</span>`;
  line.innerHTML = html;
  node.appendChild(line);

  if (isBranch(value) && (root || containsMatch(value, ctx))) setOpen(node, true);
  return node;
}

function renderChildren(node, from = 0) {
  const { value, path, ctx } = node.jt;
  const inArray = Array.isArray(value);
  const keys = inArray ? value.map((_, i) => i) : Object.keys(value);
  let box = node.querySelector(":scope > .jt-children");
  if (!box) {
    box = document.createElement("div");
    box.className = "jt-children";
    node.appendChild(box);
  }
  box.querySelector(":scope > .jt-more")?.remove();
  const end = Math.min(keys.length, from + PAGE);
  for (let i = from; i < end; i++) {
    const k = keys[i];
    box.appendChild(buildNode(String(k), value[k], childPath(path, String(k), inArray), ctx, { inArray }));
  }
  if (!keys.length) box.innerHTML = `<div class="jt-line dim">${inArray ? "empty array" : "empty object"}</div>`;
  if (end < keys.length) {
    const more = document.createElement("div");
    more.className = "jt-line jt-more";
    more.textContent = `Show ${Math.min(PAGE, keys.length - end)} more (${keys.length - end} left)`;
    more.onclick = (ev) => { ev.stopPropagation(); renderChildren(node, end); };
    box.appendChild(more);
  }
  node.jt.built = true;
}

function setOpen(node, open) {
  if (!isBranch(node.jt.value)) return;
  if (open && !node.jt.built) renderChildren(node);
  node.classList.toggle("open", open);
}

function setOpenDeep(node, open) {
  setOpen(node, open);
  if (!open && !node.jt.built) return;
  node.querySelectorAll(":scope > .jt-children > .jt-node").forEach((child) => setOpenDeep(child, open));
}

const nodeOf = (target) => target.closest(".jt-node");

export default {
  id: "preview",
  label: "Preview",
  available: (e) => e.json !== undefined,

  render(container, entry, { matcher }) {
    const ctx = { matcher, memo: new WeakMap() };
    const tree = document.createElement("div");
    tree.className = "jt";
    tree.appendChild(buildNode(null, entry.json, "", ctx, { root: true }));
    container.appendChild(tree);

    tree.addEventListener("click", (ev) => {
      if (!ev.target.closest(".jt-line") || ev.target.closest(".jt-more")) return;
      const node = nodeOf(ev.target);
      if (!node || !isBranch(node.jt.value)) return;
      const open = !node.classList.contains("open");
      ev.altKey ? setOpenDeep(node, open) : setOpen(node, open);
    });

    tree.addEventListener("contextmenu", (ev) => {
      const node = nodeOf(ev.target);
      if (!node) return;
      ev.preventDefault();
      const { value, path } = node.jt;
      const branch = isBranch(value);
      showMenu(ev.clientX, ev.clientY, [
        { label: "Copy value", action: () => copyText(typeof value === "string" ? value : JSON.stringify(value, null, 2), "Value copied") },
        { label: "Copy property path", disabled: !path, action: () => copyText(path, "Path copied") },
        "-",
        { label: "Expand recursively", disabled: !branch, action: () => setOpenDeep(node, true) },
        { label: "Collapse children", disabled: !branch, action: () => { setOpenDeep(node, false); setOpen(node, true); } },
      ]);
    });
  },
};
