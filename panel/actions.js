// Things you can do with a request. Used by the row context menu and the
// detail pane's "more" menu. Add an entry here to get it in both places.
// Each action: { label, run(entry), when?(entry) } or "-" for a separator.

import { copyText } from "./util.js";

const shellQuote = (s) => `'${String(s).replace(/'/g, `'\\''`)}'`;
const requestHeaders = (e) => (e.har?.request?.headers || []).filter((h) => !h.name.startsWith(":"));
const payload = (e) => e.har?.request?.postData?.text;

export function toCurl(e) {
  const parts = [`curl ${shellQuote(e.url)}`];
  const body = payload(e);
  if (e.method !== "GET" && !(e.method === "POST" && body != null)) parts.push(`-X ${e.method}`);
  for (const h of requestHeaders(e)) parts.push(`-H ${shellQuote(`${h.name}: ${h.value}`)}`);
  if (body != null) parts.push(`--data-raw ${shellQuote(body)}`);
  return parts.join(" \\\n  ");
}

export function toFetch(e) {
  const init = { method: e.method, headers: Object.fromEntries(requestHeaders(e).map((h) => [h.name, h.value])) };
  const body = payload(e);
  if (body != null) init.body = body;
  return `fetch(${JSON.stringify(e.url)}, ${JSON.stringify(init, null, 2)});`;
}

function logToConsole(e) {
  const value = e.json !== undefined ? e.json : e.raw;
  chrome.devtools.inspectedWindow.eval(`console.log(${JSON.stringify(`${e.method} ${e.url}`)}, ${JSON.stringify(value)})`);
}

const hasBody = (e) => e.raw != null;

export const ENTRY_ACTIONS = [
  { label: "Copy URL", run: (e) => copyText(e.url, "URL copied") },
  { label: "Copy path", run: (e) => copyText(e.path, "Path copied") },
  "-",
  { label: "Copy as cURL", run: (e) => copyText(toCurl(e), "cURL copied") },
  { label: "Copy as fetch", run: (e) => copyText(toFetch(e), "fetch copied") },
  "-",
  { label: "Copy response", when: hasBody, run: (e) => copyText(e.raw, "Response copied") },
  { label: "Log response to console", when: hasBody, run: logToConsole },
];

export const menuItemsFor = (e) => ENTRY_ACTIONS.map((a) =>
  a === "-" ? a : { label: a.label, disabled: a.when ? !a.when(e) : false, action: () => a.run(e) });
