// Headers tab: general info, response and request headers, query and payload.

import { esc } from "../util.js";
import { highlight } from "../search.js";

function section(title, rows, matcher) {
  if (!rows.length) return "";
  return `<details open><summary>${esc(title)} <span class="dim">${rows.length}</span></summary><div class="kv">` +
    rows.map(([k, v]) => `<div class="k">${highlight(k, matcher)}</div><div class="v">${highlight(v, matcher)}</div>`).join("") +
    "</div></details>";
}

const pairs = (list = []) => list.map((h) => [h.name, h.value]);

export default {
  id: "headers",
  label: "Headers",
  available: (e) => !!e.har,

  render(container, e, { matcher }) {
    const { request, response } = e.har;
    const general = [
      ["Request URL", e.url],
      ["Request Method", e.method],
      ["Status Code", `${e.status} ${e.statusText}`.trim()],
    ];
    if (e.har.serverIPAddress) general.push(["Remote Address", e.har.serverIPAddress]);

    const payload = request.postData?.text;
    container.innerHTML =
      section("General", general, matcher) +
      section("Response Headers", pairs(response.headers), matcher) +
      section("Request Headers", pairs(request.headers), matcher) +
      section("Query String Parameters", pairs(request.queryString), matcher) +
      (payload ? `<details open><summary>Request Payload</summary><pre class="payload">${highlight(payload, matcher)}</pre></details>` : "");
  },
};
