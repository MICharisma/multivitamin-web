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
  const matches = recipe ? [recipe] : data?.filter(row => !selection || row.examples.some(ex => ex.catalog === selection.id))
  return (
    <div className="library">
      <title>Combinations · Multivitamin</title>
      <header className="masthead">
        <Brand />
        <Link to="/library" className="ms-auto text-sm">Library</Link>
        <ThemeToggle />
      </header>
      <main className="combos">
        <div className="library-intro">
          <h1>Combinations</h1>
          <p>Follow the handoff between two examples. Each recipe names the pieces to borrow and the contract that joins them.</p>
        </div>
        <nav className="filters" aria-label="Filter by library">
          <button aria-pressed={!selection && !recipe} onClick={() => setParams({})}>All</button>
          {registry.map(entry => (
            <button key={entry.id} aria-pressed={selection?.id === entry.id}
              onClick={() => setParams({ catalog: entry.id })}>{entry.title}</button>
          ))}
        </nav>
        {isPending && <Loading>Loading combinations…</Loading>}
        {isError && <ErrorNotice error={error} onRetry={() => void refetch()} />}
        {matches?.map(item => (
          <article id={item.id} key={item.id} className="recipe">
            <div>
              <h2>{item.title}</h2>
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
