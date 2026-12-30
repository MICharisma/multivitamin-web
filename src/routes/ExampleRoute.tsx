import { useEffect, useMemo, useState } from "react"
import { Link, useParams, useSearchParams } from "react-router"
import { CodePanel, VIRTUALIZE_AT } from "../components/lesson/CodePanel"
import { primaryFile, stepRoleMap } from "../components/lesson/roles"
import { StepList } from "../components/lesson/StepList"
import { useActiveStep } from "../components/lesson/useActiveStep"
import { ErrorNotice, Loading, Notice } from "../components/Status"
import { cn } from "../components/ui/cn"
import {
  artifactUrl,
  findExample,
  useExampleHtml,
  useCombinations,
  examplePath,
  useFeatureInfo,
  useHighlights,
  useLesson,
} from "../data/queries"
import {
  SUPPORTED_HIGHLIGHTS_VERSION,
  SUPPORTED_MANIFEST_VERSION,
  type ExampleEntry,
  type FeatureEntry,
} from "../data/types"
import { lessonSlot } from "../data/search"
import { useMultivitamin } from "./context"
import { NotFound } from "./NotFound"
import { stopPath, storyPath } from "./Stories"

export function ExampleRoute() {
  const params = useParams()
  const { manifest } = useMultivitamin()
  const found = findExample(manifest, params.feature, params.example)
  if (!found) return <NotFound what={`example “${params.feature}/${params.example}”`} />
  // Keyed so preview state and scroll position reset per example.
  return <ExampleView key={`${found.feature.folder}/${found.example.folder}`} {...found} />
}

// Reset the default only when crossing a breakpoint. A reader can still
// choose to inspect literal line endings or restore the lesson alongside code.
function useViewportToggle(query: string) {
  const [enabled, setEnabled] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const media = window.matchMedia(query)
    const sync = () => setEnabled(media.matches)
    media.addEventListener("change", sync)
    return () => media.removeEventListener("change", sync)
  }, [query])
  return [enabled, setEnabled] as const
}

function ExampleView({ feature, example }: { feature: FeatureEntry; example: ExampleEntry }) {
  const { entry, manifest } = useMultivitamin()
  const ctx = { entry, manifest, example }
  const combinations = useCombinations()
  const lesson = useLesson(ctx)
  const highlights = useHighlights(ctx)
  const featureInfo = useFeatureInfo(entry, manifest, feature)

  const steps = lesson.data?.steps ?? []
  const { active, preview, shown, setActive, setPreview } = useActiveStep(steps.length)

  function selectStep(index: number) {
    setPreview(null)
    choose(undefined)
    setActive(index)
  }

  const highlightsUsable = manifest.supported && highlights.data?.supported === true
  const shownStep = steps[shown]
  const [wrap, setWrap] = useViewportToggle("(max-width: 790px)")
  const [expanded, setExpanded] = useViewportToggle("(max-height: 480px) and (max-width: 1050px)")
  const [chosen, choose] = useState<{ step: number; file: string }>()
  const main = lesson.data?.source ?? example.source.split("/").at(-1)!
  const files = highlightsUsable ? Object.keys(highlights.data!.files) : [main]
  const preferred = primaryFile(shownStep, main, files)
  const sourceName = chosen && chosen.step === shown && preview === null && files.includes(chosen.file)
    ? chosen.file : preferred
  const sibling = example.lesson?.slice(0, example.lesson.lastIndexOf("/") + 1)
  const html = useExampleHtml(ctx, sourceName === main ? example.html : `${sibling}${sourceName}.html`)
  const roles = useMemo(
    () => (highlightsUsable && shownStep ? stepRoleMap(shownStep, main, sourceName) : null),
    [highlightsUsable, shownStep, main, sourceName],
  )
  const canWrap = html.data && (html.data.match(/class="line"/g)?.length ?? 0) <= VIRTUALIZE_AT
  const peers = combinations.data?.filter(recipe => recipe.examples.some(ex =>
    ex.catalog === entry.id && ex.feature === feature.folder && ex.example === example.folder
  ))
  const [params] = useSearchParams()
  const related = manifest.stories?.filter(row => row.stops.some(part =>
    part.feature === feature.folder && part.example === example.folder,
  ))
  const story = related?.find(row => row.id === params.get("story"))
  const position = story?.stops.findIndex(part => part.feature === feature.folder && part.example === example.folder) ?? -1
  const index = feature.examples.indexOf(example)
  const previous = feature.examples[index - 1]
  const next = feature.examples[index + 1]
  const covers = featureInfo.data?.covers.length ? featureInfo.data.covers : feature.covers

  const notices: string[] = []
  if (!manifest.supported) {
    notices.push(
      `This catalog uses manifest format v${manifest.formatVersion}; this client understands v${SUPPORTED_MANIFEST_VERSION}. Showing code without lesson highlights.`,
    )
  } else {
    if (highlights.data && !highlights.data.supported) {
      notices.push(
        `highlights.json is format v${highlights.data.version}; this client understands v${SUPPORTED_HIGHLIGHTS_VERSION}. Showing code without highlights.`,
      )
    }
    if (highlights.isError) notices.push("Highlights could not be loaded. Showing code without highlights.")
    if (lesson.isError) notices.push("The lesson could not be loaded. Showing code only.")
  }

  return (
    <div className={cn("lesson-layout", expanded && "expanded")}>
      <title>{`${example.title} · ${entry.title} · Multivitamin`}</title>
      <aside className="lesson-info" id="lesson-overview">
        {story ? (
          <section className="active-story">
            <Link className="eyebrow" to={storyPath(entry.id, story.id)}>{story.title}</Link>
            <p>{story.stops[position]!.task}</p>
            <nav aria-label="Within this story" className="lesson-nav">
              <Link to={position ? stopPath(entry.id, story.id, story.stops[position - 1]!) : storyPath(entry.id, story.id)}>
                {position ? "← Previous" : "← Story"}
              </Link>
              <span>{position + 1} / {story.stops.length}</span>
              {position + 1 < story.stops.length
                ? <Link to={stopPath(entry.id, story.id, story.stops[position + 1]!)}>Next →</Link>
                : <Link to={`/stories?catalog=${entry.id}`}>Stories →</Link>}
            </nav>
          </section>
        ) : (
          <nav aria-label="Within this feature" className="lesson-nav">
            {previous ? <Link to={examplePath(entry.id, feature, previous)} title={previous.title}>← Previous</Link> : <span/>}
            <span>{index + 1} / {feature.examples.length}</span>
            {next ? <Link to={examplePath(entry.id, feature, next)} title={next.title}>Next →</Link> : <span/>}
          </nav>
        )}
        <div>
          <p className="eyebrow">{lessonSlot(feature, example)} &nbsp;/&nbsp; {feature.title}</p>
          <h1>{example.title}</h1>
          {example.story && <p className="story">{example.story}</p>}
          {example.demo && (
            <a className="run-example" href={artifactUrl(entry, example.demo)} target="_blank" rel="noopener noreferrer">
              Run example ↗
            </a>
          )}
        </div>

        {notices.map((notice) => (
          <Notice key={notice}>{notice}</Notice>
        ))}

        {lesson.isLoading ? (
          <Loading>Loading lesson…</Loading>
        ) : steps.length > 0 ? (
          <section aria-labelledby="steps-heading" className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <h2 id="steps-heading" className="text-sm font-semibold">
                Steps
              </h2>
              <RoleLegend />
            </div>
            <StepList
              steps={steps}
              active={active}
              preview={preview}
              onActiveChange={selectStep}
              onPreviewChange={setPreview}
              highlights={highlightsUsable ? highlights.data : undefined}
              sourceFile={main}
            />
          </section>
        ) : null}

        {example.idiom && <p className="idiom">{example.idiom}</p>}
        {story ? (
          <Link className="read-more" to={examplePath(entry.id, feature, example)}>Leave story and browse this chapter →</Link>
        ) : related?.map(row => (
          <Link key={row.id} className="read-more" to={storyPath(entry.id, row.id)}>Follow “{row.title}” →</Link>
        ))}
        {peers && peers.length > 0 && (
          <section className="pairings">
            <h2 className="text-sm font-semibold">Try together</h2>
            {peers.map(item => <Link className="read-more" key={item.id} to={`/combinations?recipe=${item.id}`}>{item.title} →</Link>)}
          </section>
        )}
        {covers.length > 0 && (
          <details className="text-sm">
            <summary className="mb-2 cursor-pointer font-medium">APIs in this feature</summary>
            <ul className="flex flex-wrap gap-1">
              {covers.map((api) => (
                <li
                  key={api}
                  className={cn(
                    "rounded border border-(--app-border) px-1.5 py-0.5 font-mono text-[11px] text-(--app-muted)",
                    shownStep?.api === api && "border-(--mv-primary-bar) text-(--app-fg)",
                  )}
                >
                  {api}
                </li>
              ))}
            </ul>
          </details>
        )}
        {manifest.repo && (
          <a className="read-more" href={`https://github.com/${manifest.repo}/tree/${manifest.commit ?? "main"}/features/${feature.folder}/${example.folder}`}>Read the example on GitHub ↗</a>
        )}
      </aside>

      <section className="flex min-h-0 min-w-0 flex-1 flex-col" aria-label="Source">
        {shownStep && steps.length > 1 && (
          <nav className="step-pager" aria-label="Step through the source">
            <button aria-label="Previous step" disabled={active === 0} onClick={() => selectStep(active - 1)}>←</button>
            <label>
              <span aria-live="polite">{shown + 1}/{steps.length} · {shownStep.label}</span>
              <span aria-hidden="true">▾</span>
              <select aria-label="Choose a step" value={active} onChange={event => selectStep(Number(event.target.value))}>
                {steps.map((step, index) => (
                  <option key={index} value={index}>{index + 1}. {step.label} · {step.api}</option>
                ))}
              </select>
            </label>
            <button aria-label="Next step" disabled={active + 1 === steps.length} onClick={() => selectStep(active + 1)}>→</button>
          </nav>
        )}
        <div className="flex shrink-0 border-b border-(--app-border)">
          <div className="file-bar" role="group" aria-label="Source files">
            {files.map(file => (
              <button key={file} type="button" aria-pressed={file === sourceName}
                ref={button => {
                  if (button && file === sourceName) button.scrollIntoView({ block: "nearest", inline: "nearest" })
                }}
                onClick={() => { setPreview(null); choose({ step: active, file }) }}>
                {file}
              </button>
            ))}
          </div>
          {canWrap && (
            <button type="button" className="wrap-button" aria-pressed={wrap} onClick={() => setWrap(!wrap)}>
              Wrap
            </button>
          )}
          <button className="expand-code" type="button" aria-controls="lesson-overview" aria-expanded={!expanded}
            title={expanded ? "Show lesson" : "Expand source"}
            aria-label={expanded ? "Show lesson" : "Expand source"}
            onClick={() => { setPreview(null); setExpanded(!expanded) }}>
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d={expanded
                ? "M6 1v5H1 M10 1v5h5 M6 15v-5H1 M10 15v-5h5"
                : "M1 6V1h5 M10 1h5v5 M1 10v5h5 M10 15h5v-5"} />
            </svg>
          </button>
        </div>
        <div className={cn("min-h-0 flex-1", canWrap && wrap && "mv-wrap")}>
          {html.isPending ? (
            <Loading>Loading source…</Loading>
          ) : html.isError ? (
            <ErrorNotice error={html.error} onRetry={() => void html.refetch()} />
          ) : (
            <CodePanel
              key={sourceName}
              html={html.data}
              roles={roles}
              label={`Source of ${sourceName}`}
            />
          )}
        </div>
      </section>
    </div>
  )
}

function RoleLegend() {
  return (
    <ul className="flex gap-2 text-[11px] text-(--app-muted)" aria-label="Highlight legend">
      {(["primary", "setup", "result"] as const).map((role) => (
        <li key={role} className="flex items-center gap-1">
          <span className="mv-swatch inline-block size-3 rounded-sm" data-role={role} aria-hidden="true" />
          {role}
        </li>
      ))}
    </ul>
  )
}
