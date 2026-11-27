// Collects finished requests from the inspected tab into state.entries.

import { state, scheduleRender } from "./state.js";

let nextId = 0;
const TEXTUAL = /json|text|xml|javascript|html|csv/i;

function nameOf(url) {
  try {
    const u = new URL(url);
    return (u.pathname.split("/").filter(Boolean).pop() || u.host) + u.search;
  } catch { return url; }
}

function toEntry(req) {
  const url = req.request.url;
  let host = "", path = url;
  try { const u = new URL(url); host = u.host; path = u.pathname + u.search; } catch {}
  return {
    id: nextId++,
    har: req,                                   // raw HAR entry: headers, timings, payload
    url, host, path, name: nameOf(url),
    method: req.request.method,
    status: req.response.status,
    statusText: req.response.statusText || "",
    mime: (req.response.content.mimeType || "").split(";")[0],
    kind: req._resourceType || "other",         // Chrome's resource type (fetch, xhr, script…)
    size: req.response.content.size || 0,
    time: req.time || 0,
    raw: null,                                  // response text as received
    body: "",                                   // searchable text (JSON pretty-printed)
    json: undefined,                            // parsed JSON, when the body is JSON
    version: 0,                                 // bumped when content arrives
  };
}

function fillContent(e, body) {
  e.raw = body;
  e.body = body;
  if (/json/.test(e.mime) || /^\s*[{[]/.test(body)) {
    try {
      e.json = JSON.parse(body);
      e.body = JSON.stringify(e.json, null, 2);
    } catch {}
  }
  if (!e.size) e.size = body.length;
  e.version++;
}

function addRequest(req) {
  const e = toEntry(req);
  state.entries.push(e);
  scheduleRender();
  req.getContent((body, encoding) => {
    if (body == null) return;
    if (encoding === "base64") {
      if (!TEXTUAL.test(e.mime)) return;
      try { body = new TextDecoder().decode(Uint8Array.from(atob(body), (c) => c.charCodeAt(0))); } catch { return; }
    }
    fillContent(e, body);
    scheduleRender();
  });
}

export function clearEntries() {
  state.entries.length = 0;
  state.selectedId = null;
  scheduleRender();
}

// preserveLog: () => boolean, checked when the inspected page navigates.
export function startCapture({ preserveLog }) {
  chrome.devtools.network.getHAR((har) => har.entries.forEach(addRequest));
  chrome.devtools.network.onRequestFinished.addListener(addRequest);
  chrome.devtools.network.onNavigated.addListener(() => { if (!preserveLog()) clearEntries(); });
}
