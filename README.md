# smm2

SMM2 Tool は『スーパーマリオメーカー 2』のコースIDと職人IDを文章から抽出し、各ビューアへのリンクを作ります。

[SMM2 Tool を開く](https://tatt61880.github.io/smm2/) · [使い方（英語）](#usage) · [開発とテスト（英語）](#development)

初期設定で **Try an example** を押すと、全角と半角で書かれた同じコースIDが1件にまとまり、コースと職人のリンクが各3件表示されます。
**Copy codes** でID、**Copy URLs** でリンクをまとめてコピーできます。入力した文章はブラウザ内で処理され、保存されるのは表示設定だけです。

## SMM2 Tool

Turn Super Mario Maker 2 course and maker codes in a post, a list, or a viewer URL
into links to multiple viewers.

[Open SMM2 Tool](https://tatt61880.github.io/smm2/) · [Viewer reference](https://knflrpn.com/mm2/index.html)

## Usage

1. Paste text containing one or more course or maker codes, or select **Try an example**.
2. Choose the viewers you want. Links update immediately.
3. Open a viewer link, copy an individual code, or use **Copy codes** / **Copy URLs**
   to copy the deduplicated results, one per line.

**Show only URLs** keeps the results convenient for selecting and copying.
Viewer selections and this display option are remembered in the current browser
when local storage is available. Pasted text is not saved.

### Supported viewers

| Viewer | Courses | Makers |
| --- | --- | --- |
| [Wizulus](https://smm2.wizul.us/) | Course viewer | Maker profile |
| [SMM2 Viewer](https://www.smm2-viewer.com/) | Course viewer | Maker profile |
| [Cyzon](https://mm2list.cyzon.us/cached-view) | Cached course viewer, when available | Uncleared courses by that maker |
| [Course thumbnail](https://tgrcode.com/) | Full-course image | Not supported |

Wizulus, SMM2 Viewer, and Cyzon are selected by default. Course thumbnail is
optional and is never offered for a maker code. The results explain
which selections are unavailable.

### Accepted input

| Format | Example |
| --- | --- |
| Standard codes | `7WC-8BR-XBG`, `XL2-72J-7GF` |
| Lowercase or no hyphens | `7wc8brxbg` |
| Full-width letters and digits | `７ＷＣ－８ＢＲ－ＸＢＧ` |
| Common Unicode dashes | `7WC‑8BR‑XBG`, `7WC–8BR–XBG` |
| Spaces or tabs between the three groups | `7WC 8BR XBG` |

You can paste codes inside Japanese text, English text, or viewer URLs.
Repeated codes are combined in first-appearance order. The result summary shows
course, maker, link, and duplicate counts separately. Separate lines are never
joined to invent a code.

A warning appears if a code fails the format or checksum check. Its links
remain available. Passing the check does not guarantee that the course or maker
exists. Availability is determined by the linked service.

## Privacy and external services

Text processing and link generation run entirely in your browser.
The tool contacts a viewer only when you open a link, including a thumbnail link.
Preferences are the only data this tool stores locally. Input is rendered as plain text.

Open links one at a time to avoid unnecessary requests to the external services.
Their availability, cached data, and URL formats are outside this project's control.

## Run locally

Open `index.html` in a modern browser. There is no application build step and
there are no runtime dependencies. You can also serve the directory with any
static HTTP server.

Clipboard copying uses the browser Clipboard API, with a fallback for local
files and restricted contexts. If both are blocked, the tool displays the
requested text with everything selected so you can copy it manually.

## Development

Use Node.js 24 (matching the GitHub Pages workflow).

```
npm ci
npm test
npm run lint
```

`npm test` uses the built-in Node.js test runner and needs no test dependency.
It covers input normalization, code boundaries, deduplication, known course/maker
codes, viewer URLs, and unsupported viewer/type combinations.

`npm run lint` validates HTML, applies ESLint and Stylelint fixes, and formats
JavaScript and CSS with Prettier. Running `make` installs dependencies as needed
and runs the tests and lint commands. The Pages workflow runs `npm run lint:check` without modifying files and only publishes commits that pass all checks, including formatting and tests.

### Files and deployment

| File | Role |
| --- | --- |
| [src/core.js](src/core.js) | Extracts codes, distinguishes courses from makers, and builds links for the selected viewers. |
| [src/main.js](src/main.js) | Renders results, saves preferences, and handles copying. |
| [index.html](index.html) and [css/main.css](css/main.css) | Define the English interface, viewer checkboxes, and layout. |
| [tests/core.test.cjs](tests/core.test.cjs) | Tests code extraction and link generation with the same functions used in the browser. |

To add a viewer, add an entry to `viewers` in `src/core.js` and a checkbox in
`index.html` with `name="viewer"` and a `value` matching the entry's `id`.
Set `compact: true` if the service expects codes without hyphens. Omit the
`maker` URL for a course-only viewer. Update the viewer table above and test
both code types in `tests/core.test.cjs`.

The page loads `src/core.js` before `src/main.js` using `defer` on both script tags.
This preserves compatibility with `.github/scripts/hashfilenames.mjs`, which
rewrites HTML asset references when deploying to GitHub Pages. Do not replace
these script tags with relative JavaScript imports unless the hashing script is
also updated to rewrite those imports.

The header shows the date the Pages workflow built the site, in Japan Standard Time (JST). Hover over the date or tap it to see the time. Local copies show `LOCAL`.

## References

Viewer routes were checked against the services on 2026-10-25.

- [KNfLrPn's viewer links](https://knflrpn.com/mm2/js/script.js?5)
- [SMM2 Viewer course and maker links](https://www.smm2-viewer.com/)
- [Cyzon cached course and maker search links](https://mm2list.cyzon.us/cached-view/7WC8BRXBG)
- [SMM2 code format](https://github.com/kinnay/NintendoClients/wiki/Data-Store-Codes#super-mario-maker-2)

This tool links to independent services. Their implementations and assets are hosted separately.

## 作者欄のロゴ

[X](https://about.x.com/ja/who-we-are/brand-toolkit)、[Bluesky](https://bsky.social/about/support/icons)、[GitHub](https://brand.github.com/foundations/logo) のロゴの権利は各社に帰属します。
