# myDevToolz

Small Chrome DevTools extensions.

## response-search

Adds a **Response Search** panel to DevTools that searches the body of every network response in the inspected tab.

- Plain text or regex, optional case sensitivity
- Filter by URL substring (e.g. `/api/`)
- Shows each matching request with highlighted snippets
- Click a snippet to `console.log` the full (parsed JSON) response in the page console
- Includes requests made before the panel was opened

### Install

1. Open `chrome://extensions`, turn on **Developer mode**
2. **Load unpacked** → select the `response-search` folder
3. Open DevTools on any page → **Response Search** tab (it may be under the `»` overflow)

Note: DevTools must be open while requests happen for them to be captured; reload the page if needed.
