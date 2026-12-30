import { Link } from "react-router"
import { Brand } from "../components/nav/Brand"
import { ThemeToggle } from "../components/nav/ThemeToggle"
import { useManifest } from "../data/queries"
import { registry, type RegistryEntry } from "../registry"

function Catalog({ entry, index }: { entry: RegistryEntry; index: number }) {
  const { data, isError } = useManifest(entry.id)
  const count = data?.features.reduce((n, feature) => n + feature.examples.length, 0)
  return (
    <Link className="catalog-card" to={`/${entry.id}`} data-vitamin={entry.id}>
      <span className="eyebrow">0{index + 1} &nbsp; / &nbsp; {entry.language}</span>
      <h2>{entry.title}</h2>
      <p>{entry.description}</p>
      <footer>
        {data ? `${data.features.length} features · ${count} examples` : isError ? "Open catalog" : "Loading…"}
        <span aria-hidden="true">→</span>
      </footer>
    </Link>
  )
}

export function Library() {
  return (
    <div className="library">
      <title>Multivitamin · Code examples</title>
      <header className="masthead">
        <Brand />
        <Link className="ms-auto text-sm" to="/stories">Stories</Link>
        <Link className="text-sm" to="/combinations">Combinations</Link>
        <ThemeToggle />
      </header>
      <main>
        <div className="library-intro">
          <h1>One feature.<br/><em>Thirteen ways in.</em></h1>
          <p>Pick a library and take a working example apart, one highlighted step at a time. Follow the story across a set or see how two libraries fit together.</p>
        </div>
        <div className="catalog-grid">
          {registry.map((entry, index) => <Catalog key={entry.id} entry={entry} index={index} />)}
        </div>
        <Link className="combo-banner" to="/combinations"><span>Build across libraries</span><span>Explore combinations →</span></Link>
      </main>
    </div>
  )
}
