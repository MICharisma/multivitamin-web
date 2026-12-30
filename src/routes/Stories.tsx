import { useLayoutEffect, useRef } from "react"
import { Link, useSearchParams } from "react-router"
import { Brand } from "../components/nav/Brand"
import { ThemeToggle } from "../components/nav/ThemeToggle"
import { ErrorNotice, Loading } from "../components/Status"
import { useManifest } from "../data/queries"
import type { StoryStop } from "../data/types"
import { findRegistryEntry, registry } from "../registry"

export function storyPath(catalog: string, id: string) {
  return `/stories?catalog=${catalog}&story=${id}`
}

export function stopPath(catalog: string, id: string, stop: StoryStop) {
  return `/${catalog}/${stop.feature}/${stop.example}?story=${id}`
}

export function Stories() {
  const [params, setParams] = useSearchParams()
  const entry = findRegistryEntry(params.get("catalog") ?? undefined) ?? registry[0]!
  const { data, isPending, isError, error, refetch } = useManifest(entry.id)
  const stories = data?.stories ?? []
  const selected = stories.find(row => row.id === params.get("story")) ?? stories[0]
  const article = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const node = article.current
    if (node && node.getBoundingClientRect().top < 0) node.scrollIntoView({ block: "start" })
  }, [entry.id, selected?.id])

  return (
    <div className="library">
      <title>{`Stories · ${entry.title} · Multivitamin`}</title>
      <header className="masthead">
        <Brand />
        <Link to="/library" className="ms-auto text-sm">Library</Link>
        <Link to="/combinations" className="text-sm">Combinations</Link>
        <ThemeToggle />
      </header>
      <main className="stories" data-vitamin={entry.id}>
        <div className="library-intro">
          <h1>Stories</h1>
          <p>Follow one job across several examples. Open any stop to see its code, then use Next to continue the story.</p>
        </div>
        <nav className="filters" aria-label="Choose a library">
          {registry.map(row => (
            <Link key={row.id} to={`/stories?catalog=${row.id}`}
              aria-current={entry.id === row.id ? "page" : undefined}>{row.title}</Link>
          ))}
        </nav>
        {isPending && <Loading>Loading stories…</Loading>}
        {isError && <ErrorNotice error={error} onRetry={() => void refetch()} />}
        {data && !selected && <Link to={`/${entry.id}`}>Browse {entry.title} examples →</Link>}
        {selected && (
          <div className="story-book">
            <label className="story-picker">
              <span className="eyebrow">Choose a story</span>
              <select value={selected.id} onChange={e => setParams({ catalog: entry.id, story: e.target.value })}>
                {stories.map((story, index) => (
                  <option key={story.id} value={story.id}>{index + 1}. {story.title}</option>
                ))}
              </select>
            </label>
            <nav aria-label={`${entry.title} stories`} className="story-titles">
              {stories.map((story, index) => (
                <Link key={story.id} to={storyPath(entry.id, story.id)}
                  aria-current={selected.id === story.id ? "page" : undefined}>
                  <span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                  {story.title}
                </Link>
              ))}
            </nav>
            <article ref={article}>
              <p className="eyebrow">{entry.title} &nbsp;/&nbsp; {selected.stops.length} examples</p>
              <h2>{selected.title}</h2>
              <p>{selected.intro}</p>
              <ol className="story-stops">
                {selected.stops.map((part, index) => (
                  <li key={`${part.feature}/${part.example}`}>
                    <Link to={stopPath(entry.id, selected.id, part)}>
                      <span aria-hidden="true">{index + 1}</span>
                      <div>
                        <strong>{part.title} →</strong>
                        <p>{part.task}</p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ol>
            </article>
          </div>
        )}
      </main>
    </div>
  )
}
