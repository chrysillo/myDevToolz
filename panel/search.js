// Turning the search box into a RegExp, finding matches and highlighting them.

import { esc } from "./util.js";

export const MAX_HITS = 1000;

// Returns { re, error }: re is null when the query is empty or invalid.
export function buildMatcher(query, { regex = false, matchCase = false } = {}) {
  if (!query) return { re: null, error: false };
  try {
    const source = regex ? query : query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return { re: new RegExp(source, matchCase ? "g" : "gi"), error: false };
  } catch {
    return { re: null, error: true };
  }
}

// [[index, length], …] of the matches in text, up to `limit`.
export function findHits(text, re, limit = MAX_HITS) {
  const hits = [];
  if (!re || !text) return hits;
  re.lastIndex = 0;
  let m;
  while (hits.length < limit && (m = re.exec(text))) {
    if (m[0] === "") { re.lastIndex++; continue; }
    hits.push([m.index, m[0].length]);
  }
  return hits;
}

export function test(text, re) {
  if (!re) return false;
  re.lastIndex = 0;
  return re.test(text);
}

// Escaped HTML of text with the given ranges wrapped in <mark>.
export function markRanges(text, hits) {
  let html = "", last = 0;
  for (const [i, len] of hits) {
    if (i + len > text.length) break;
    html += esc(text.slice(last, i)) + `<mark>${esc(text.slice(i, i + len))}</mark>`;
    last = i + len;
  }
  return html + esc(text.slice(last));
}

export const highlight = (text, re) => markRanges(String(text), findHits(String(text), re));
