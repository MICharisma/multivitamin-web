# multivitamin-web

[Open the library](https://micharisma.github.io/multivitamin-web/) · [Choose a story](https://micharisma.github.io/multivitamin-web/#/stories) · [Combine examples](https://micharisma.github.io/multivitamin-web/#/combinations)

Read an example one highlighted step at a time. Try the [Belém counter](https://micharisma.github.io/apple-intelligence-multivitamin/#/stories?catalog=apple-intelligence&story=christmas-counter)
or follow [the missing tea lot](https://micharisma.github.io/terminal-multivitamin/#/stories?catalog=terminal&story=auction-board).
Search within a catalog by example number (`F13E08`), title, location, feature
or API. **Run example** opens a working Stimulus page with a link back to its source.

The React reader loads static artifacts at runtime. The shared reader and the individual catalogs use the same Vite bundle. The site script assembles each Pages directory separately.

```bash
npm ci
npm run dev        # http://localhost:5173
npm run build      # type-check (tsc -b) + production build into dist/
npm test           # artifact parsing, navigation, search and highlights
```

`dist/` is a plain static site (relative asset paths and hash routing), so it can be served
from any path on any static host. This repo deliberately has no deploy workflow.

## How the client consumes artifacts

A separate build package publishes each multivitamin as a folder of static files. The
client only ever reads these files over HTTP (they must be served with CORS, as GitHub
Pages does).

| Artifact | Where | Used for |
| --- | --- | --- |
| `manifest.json` | the URL in `src/registry.ts` | Catalog: `formatVersion`, multivitamin title, version stamp (`commit` / `builtAt`), features (`folder`, `title`, `covers`) and their examples (`folder`, `title`, and manifest-relative paths to `source`, `html`, `highlights`, `lesson`). |
| `<example>/<file>.html` | `example.html` | Shiki output using the `css-variables` theme. Each `.line` carries `data-line` and `data-region` (space-separated region names); focus spans are `<span class="mv-focus" data-region=…>`. |
| `<example>/lesson.json` | `example.lesson` | `{ steps: [{ label, api, regions: [{ name, role }] }] }`, role ∈ `primary` / `setup` / `result`. A region name may be prefixed `file#name`. |
| `<example>/highlights.json` | `example.highlights` | `{ version, files: { [file]: { regions: [{ name, startLine, endLine, focus }] } } }`. Used to gate highlighting on a known version and to show line ranges next to steps. |
| `<feature>/feature.json` | feature folder | `{ feature, title, covers }`. Optional; the manifest already carries `covers`. |

All artifact paths resolve relative to the manifest URL. Per-example queries include the
manifest's version stamp in their cache key, so a rebuilt multivitamin never mixes old and
new artifacts.

### Highlighting

`CodePanel` mounts the build's HTML once per example (it's trusted, from our own repos).
After that, a single effect walks the lines:

- lines whose `data-region` matches a region of the shown step get `data-role="primary|setup|result"`;
- every other line gets `data-dimmed`;
- `.mv-focus` spans in a matching region get `data-role` too (rendered as an underline);
- short regions scroll into view together. In a long block the panel follows the marked expression. Opening another file reveals its setup or result.

The shown step is the **previewed** step (hover or keyboard focus in the step list) or else
the **active** step (selected; stored in the URL as `?step=N`).

`src/styles/palette.css` is the one shared palette. Shiki owns token text color
(`--shiki-token-*`, light and dark). The highlight layer only owns line background tints,
a 3px left bar for primary, the focus underline, and opacity for dimmed lines, so syntax
colors stay visible under highlights. Colors are keyed to role, never to API. Transitions
are ~200ms and are disabled under `prefers-reduced-motion`.

Files over 1,500 lines switch to a virtualized renderer (TanStack Virtual) that mounts the
same per-line markup only for visible rows.

### Unknown versions

- `manifest.json` with an unknown `formatVersion`: examples still render as plain code; lesson
  and highlights are not fetched, and a notice explains why.
- `highlights.json` with an unknown `version`: steps are listed but code is not highlighted.
- A missing or failing lesson/highlights file degrades the same way; only a missing manifest
  or source HTML is an error (with a retry button).

## Adding a multivitamin

Add a `catalog(id, title, language, description)` entry to [the registry](src/registry.ts).
The ID matches the `<id>-multivitamin` repository name. Sibling Pages projects
share the same reader build. The root page selects the local catalog, while
`#/library` opens the full shelf and `#/combinations` opens the cross-catalog
map from `multivitamin-supplements/combinations.json`.

The site build checks for leftover marker comments and underlines that split
a word. When two examples in one chapter use exactly the same sequence of
highlighted expressions it reports both folders for editorial review.

A step opens its primary file automatically. File tabs show the other sources,
matching full paths relative to the lesson. Missing regions leave the code
readable. Narrow screens start with **Wrap** on. Expand the source to give
it more space, use the arrows to move one step and open the step title to
jump to another step. The URL keeps the active story and selected step.

## Build the Pages sites

Run these commands in a clean `multivitamin-web` checkout alongside the
six catalogs and `multivitamin-supplements`. The catalog builder is a separate
local dependency. Set `MV_BUILDER` to its absolute `src/cli.mjs` path if the
builder checkout is outside the maintainer’s directory layout.

```sh
npm ci && npm test && npm run build || exit 1
preview=$(mktemp -d)
for name in multivitamin-web multivitamin-supplements \
  apple-intelligence-multivitamin swiftdata-multivitamin rubyllm-multivitamin \
  phoenix-multivitamin stimulus-multivitamin terminal-multivitamin
do
  node scripts/site.mjs "../$name" "$preview/$name" || exit 1
done
python3 ../multivitamin-supplements/scripts/check_sources.py --local .. --pages "$preview" || exit 1
python3 -m http.server 8748 --bind 127.0.0.1 --directory "$preview"
```

Open `/multivitamin-web/` on the preview server. Each sibling directory is
a separate Pages root. The reader resolves the six manifests and the map
relative to that common parent. Catalog builds record the checked-out commit,
so use the same revision for the source links and the files you preview.

Publish the verified contents of each fresh directory, including
`.nojekyll`, to that repository’s `gh-pages` root. Preserve the branch history.
A catalog build contains its lesson sources and artifacts. Stimulus also
ships its tracked runnable pages under `play/`. Keep build caches, local
configuration, model data, cassettes and test logs out of the site.

## Story and example identity

Each catalog owns `stories.json`. A story has a stable `id`, a title, an
introduction (`intro`) and ordered stops with a `slot` and a task. The
two folder numbers determine the slot. For instance, `13-http-with-curl`
and `08-colombo-tea-retry` give `F13E08`. Reserved chapters never renumber
later lessons. The site builder checks that every stop resolves unambiguously.

For a future `quirked` edition, keep folder paths, story IDs, slot order,
source references, region roles and API sequences stable. Change characters,
places, fixtures and prompts together. Compare the highlighted expressions
and the order of calls with the original, then replay the same tests using
the new fixtures. The combination map uses folder paths for its links, so
review the task text and the data exchanged at each handoff too.

## Code map

```
src/
  registry.ts                 multivitamin manifest URLs
  data/                       artifact types, tolerant parsers, TanStack Query hooks
  routes/                     hash routes: /:multivitamin/:feature/:example
  components/ui/              thin wrappers around Vercel Labs' UI SDK (@ui-sdk/react)
  components/nav/             multivitamin picker (Select), catalog tree (Tree),
                              search palette (Dialog + Command, Cmd/Ctrl+K), theme toggle
  components/lesson/          StepList (Listbox), CodePanel, useActiveStep, role logic
  styles/palette.css          shared Shiki + highlight palette, light and dark
```

The rest of the app imports UI components only from `src/components/ui/`, so the UI SDK
(beta) can later be swapped for shadcn/ui on Base UI by rewriting those wrappers.
