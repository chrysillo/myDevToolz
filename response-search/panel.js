// Captures every finished request in the inspected tab and lets you search response bodies.
const entries = []; // {url, method, status, mime, body}
const $ = (id) => document.getElementById(id);
const MAX_HITS_PER_REQ = 50, CONTEXT = 60;

function addRequest(req) {
  req.getContent((body, encoding) => {
    if (body == null) return;
    if (encoding === "base64") {
      // only decode things that are likely text
      if (!/json|text|xml|javascript|html|csv/i.test(req.response.content.mimeType || "")) return;
      try { body = new TextDecoder().decode(Uint8Array.from(atob(body), c => c.charCodeAt(0))); } catch { return; }
    }
    entries.push({
      url: req.request.url,
      method: req.request.method,
      status: req.response.status,
      mime: req.response.content.mimeType || "",
      body,
      raw: req,
    });
    scheduleSearch();
  });
}

// Requests made before the panel opened
chrome.devtools.network.getHAR((har) => har.entries.forEach(addRequest));
// New requests
chrome.devtools.network.onRequestFinished.addListener(addRequest);
// Clear on navigation unless "Preserve log"-style behaviour is wanted
chrome.devtools.network.onNavigated.addListener(() => {});

let timer;
function scheduleSearch() { clearTimeout(timer); timer = setTimeout(search, 150); }

function buildMatcher(q) {
  if (!q) return null;
  const flags = $("case").checked ? "g" : "gi";
  try {
    return new RegExp($("regex").checked ? q : q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), flags);
  } catch { return "bad"; }
}

const esc = (s) => s.replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));

function search() {
  const q = $("q").value, filter = $("filter").value.toLowerCase();
  const re = buildMatcher(q);
  const out = $("results");
  out.innerHTML = "";
  if (re === "bad") { $("stats").textContent = "Invalid regex"; return; }
  if (!re) { $("stats").textContent = `${entries.length} responses captured`; return; }

  let reqCount = 0, hitCount = 0;
  const frag = document.createDocumentFragment();
  for (const e of entries) {
    if (filter && !e.url.toLowerCase().includes(filter)) continue;
    re.lastIndex = 0;
    const hits = [];
    let m;
    while ((m = re.exec(e.body)) && hits.length < MAX_HITS_PER_REQ) {
      if (m[0] === "") { re.lastIndex++; continue; }
      hits.push([m.index, m[0].length]);
    }
    if (!hits.length) continue;
    reqCount++; hitCount += hits.length;

    const div = document.createElement("div");
    div.className = "req";
    const head = document.createElement("div");
    head.className = "url";
    head.innerHTML = `${esc(e.method)} ${esc(e.url)}<span class="meta">${e.status} · ${esc(e.mime)} · ${hits.length}${hits.length === MAX_HITS_PER_REQ ? "+" : ""} match(es)</span>`;
    head.title = "Click to collapse/expand";
    head.onclick = () => div.classList.toggle("collapsed");
    div.appendChild(head);

    for (const [i, len] of hits) {
      const s = Math.max(0, i - CONTEXT), end = Math.min(e.body.length, i + len + CONTEXT);
      const line = document.createElement("div");
      line.className = "hit";
      line.innerHTML = (s > 0 ? "…" : "") + esc(e.body.slice(s, i)) + "<mark>" + esc(e.body.slice(i, i + len)) +
        "</mark>" + esc(e.body.slice(i + len, end)) + (end < e.body.length ? "…" : "");
      line.title = "Click to log the full response to the inspected page's console";
      line.onclick = () => {
        chrome.devtools.inspectedWindow.eval(
          `console.log(${JSON.stringify(e.method + " " + e.url)}, ${JSON.stringify(tryJson(e.body))})`
        );
      };
      div.appendChild(line);
    }
    frag.appendChild(div);
  }
  out.appendChild(frag);
  $("stats").textContent = `${hitCount} match(es) in ${reqCount} of ${entries.length} responses`;
}

function tryJson(s) { try { return JSON.parse(s); } catch { return s; } }

["q", "filter"].forEach(id => $(id).addEventListener("input", scheduleSearch));
["regex", "case"].forEach(id => $(id).addEventListener("change", search));
$("clear").onclick = () => { entries.length = 0; search(); };
search();
