// Small helpers shared by every module.

export const $ = (id) => document.getElementById(id);

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

export const fmtSize = (n) =>
  n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} kB` : `${(n / 1048576).toFixed(1)} MB`;

export const fmtTime = (ms) => (!ms ? "—" : ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(2)} s`);

const MIME_SHORT = {
  "application/json": "json", "text/html": "html", "text/javascript": "script",
  "application/javascript": "script", "text/css": "css", "text/plain": "text",
};
export const shortType = (mime) => MIME_SHORT[mime] || mime.split("/").pop() || "—";

// Saved settings. Values are stored as JSON; anything unreadable falls back to the default.
export const prefs = {
  get(key, fallback) {
    try {
      const v = localStorage.getItem(key);
      return v == null ? fallback : JSON.parse(v);
    } catch { return fallback; }
  },
  set(key, value) { localStorage.setItem(key, JSON.stringify(value)); },
};

// navigator.clipboard is blocked in DevTools panels, so this uses a temporary textarea.
export function copyText(text, message = "Copied") {
  const ta = Object.assign(document.createElement("textarea"), { value: text });
  document.body.appendChild(ta);
  ta.select();
  document.execCommand("copy");
  ta.remove();
  toast(message);
}

let toastTimer;
export function toast(message) {
  let el = $("toast");
  if (!el) {
    el = Object.assign(document.createElement("div"), { id: "toast" });
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 1200);
}

// Drag helper: calls onMove with the pointer event until the button is released.
export function drag(onMove, onEnd) {
  const up = () => {
    removeEventListener("mousemove", onMove);
    removeEventListener("mouseup", up);
    onEnd?.();
  };
  addEventListener("mousemove", onMove);
  addEventListener("mouseup", up);
}
