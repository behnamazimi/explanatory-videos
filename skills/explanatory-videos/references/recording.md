# Recording a product

Run `nv look <url>` first. It prints the page's buttons and fields with selectors to use, which is far cheaper than reading HTML. After writing steps, `nv look video.json` runs them all and lists what is on the page at the end. If a step fails, you get the same list and a screenshot path.

These commands and `build` perform the steps for real. Don't let them buy, send, publish or delete anything unless the user agreed. Use test data.

## Steps

Each step is an array. Consecutive `do` beats share one browser session, so `goto` once.

| Step                                   | Does                                                 |
| -------------------------------------- | ---------------------------------------------------- |
| `["goto", url]`                        | open a URL or a local HTML file                      |
| `["click", sel]`                       | also `dblclick`, `rightclick`, `hover`               |
| `["type", sel, "text"]`                | click the field, then type                           |
| `["press", "Enter"]`                   | key or combination, like `"Control+K"`               |
| `["select", sel, "value"]`             | choose in a dropdown                                 |
| `["upload", sel, "file"]`              | give a file                                          |
| `["drag", from, to]`                   |                                                      |
| `["scroll", 600]` or `["scroll", sel]` |                                                      |
| `["wait", sel]` or `["wait", 2]`       | the wait is cut out of the video                     |
| `["hold", 1]`                          | stay still, kept in the video                        |
| `["focus", sel]`                       | zoom the camera to an element; `["focus"]` zooms out |

Selectors are Playwright's: `#id`, `text=Save`, `button:has-text("Save")`.

Add `{"cue": "word"}` as the last entry to make a step wait for a spoken word: `["click", "#save", {"cue": "Save"}]`.

## Good footage

- Focus on the part that matters whenever the product is small on screen. Zoom out when the next action is elsewhere.
- Put a `wait` after anything that loads.
- End a beat on the result, not on the click.
- The pointer and click ripple are drawn for you.

## Options (top level of video.json)

- `"viewport": [1280, 720]`: smaller makes the product look bigger.
- `"colorScheme": "dark"`
- `"auth": "auth.json"`: start signed in. The user runs `nv login <url> <folder>/auth.json` and signs in by hand in the window that opens. The file holds a live session, so keep it out of git, and delete it when the video is done.

For native apps, ask the user for a screen recording and use `clip`.
