// Response tab: the body as text (JSON pretty-printed) with matches highlighted.

import { fmtSize } from "../util.js";
import { markRanges } from "../search.js";

const MAX_RENDER = 1_000_000;

export default {
  id: "response",
  label: "Response",

  render(container, entry) {
    const pre = document.createElement("pre");
    if (!entry.body) {
      pre.innerHTML = `<span class="note">No text content for this response.</span>`;
    } else {
      const text = entry.body.slice(0, MAX_RENDER);
      pre.innerHTML = markRanges(text, entry.hits || []);
      if (text.length < entry.body.length) {
        pre.insertAdjacentHTML("beforeend", `\n\n<span class="note">… truncated, ${fmtSize(entry.body.length)} total</span>`);
      }
    }
    container.appendChild(pre);
  },
};
