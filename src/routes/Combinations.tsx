import { Link, useSearchParams } from "react-router"
import { Brand } from "../components/nav/Brand"
import { ThemeToggle } from "../components/nav/ThemeToggle"
import { ErrorNotice, Loading } from "../components/Status"
import { useCombinations } from "../data/queries"
import { findRegistryEntry, registry } from "../registry"

export function Combinations() {
  const [params, setParams] = useSearchParams()
  const selection = findRegistryEntry(params.get("catalog") ?? undefined)
  const { data, isPending, isError, error, refetch } = useCombinations()
  const recipe = data?.find(row => row.id === params.get("recipe"))
  const partner = selection && params.get("with") !== selection.id
    ? findRegistryEntry(params.get("with") ?? undefined)
    : undefined
  const from = data?.filter(row => !selection || row.examples.some(ex => ex.catalog === selection.id))
  const matches = recipe ? [recipe] : from?.filter(row => !partner || row.examples.some(ex => ex.catalog === partner.id))
  return (
    <div className="library">
      <title>Combinations · Multivitamin</title>
      <header className="masthead">
        <Brand />
        <Link to="/library" className="ms-auto text-sm">Library</Link>
        <Link className="text-sm" to="/stories">Stories</Link>
        <ThemeToggle />
      </header>
      <main className="combos">
        <div className="library-intro">
          <h1>Combinations</h1>
          <p>Choose a library, then a partner. Each recipe links working examples and describes the code you’d add to pass data between them.</p>
        </div>
        <nav className="filters" aria-label="Filter by library">
          <button aria-pressed={!selection && !recipe} onClick={() => setParams({})}>All</button>
          {registry.map(entry => (
            <button key={entry.id} aria-pressed={selection?.id === entry.id}
              onClick={() => setParams({ catalog: entry.id })}>{entry.title}</button>
          ))}
        </nav>
        {selection && from && !recipe && (
          <nav className="filters partners" aria-label="Combine with">
            <strong>With</strong>
            <button aria-pressed={!partner} onClick={() => setParams({ catalog: selection.id })}>
              Any ({from.length})
            </button>
            {registry.filter(entry => entry !== selection).map(entry => (
              <button key={entry.id} aria-pressed={partner === entry}
                onClick={() => setParams({ catalog: selection.id, with: entry.id })}>
                {entry.title} ({from.filter(row => row.examples.some(ex => ex.catalog === entry.id)).length})
              </button>
            ))}
          </nav>
        )}
        {isPending && <Loading>Loading combinations…</Loading>}
        {isError && <ErrorNotice error={error} onRetry={() => void refetch()} />}
        {matches?.map(item => (
          <article id={item.id} key={item.id} className="recipe">
            <div>
              <h2>
                {recipe ? item.title : <Link to={`/combinations?recipe=${item.id}`}>{item.title}</Link>}
              </h2>
              <p>{item.contract}</p>
              {item.guide && <a className="read-more" href={`https://github.com/MICharisma/multivitamin-supplements/tree/main/guides/${item.guide}`}>Read the guide ↗</a>}
            </div>
            <ol>
              {item.examples.map(ex => (
                <li key={`${ex.catalog}/${ex.feature}/${ex.example}`}>
                  <Link to={`/${ex.catalog}/${ex.feature}/${ex.example}`} data-vitamin={ex.catalog}>
                    <span className="eyebrow">{findRegistryEntry(ex.catalog)?.title}</span>
                    <strong>{ex.title} →</strong>
                    <span>{ex.task}</span>
                  </Link>
                </li>
              ))}
            </ol>
          </article>
        ))}
        <a className="combo-banner" href="https://github.com/MICharisma/multivitamin-supplements/tree/main/guides">
          Browse all integration guides ↗
        </a>
      </main>
    </div>
  )
}
