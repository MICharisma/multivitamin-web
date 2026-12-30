import { useEffect, useRef } from "react"
import { Link, Outlet, useParams } from "react-router"
import { useManifest } from "../data/queries"
import type { MultivitaminContext } from "./context"
import { findRegistryEntry } from "../registry"
import { ErrorNotice, Loading } from "../components/Status"
import { Brand } from "../components/nav/Brand"
import { FeatureTree } from "../components/nav/FeatureTree"
import { MultivitaminPicker } from "../components/nav/MultivitaminPicker"
import { SearchPalette } from "../components/nav/SearchPalette"
import { ThemeToggle } from "../components/nav/ThemeToggle"
import { NotFound } from "./NotFound"

export function MultivitaminLayout() {
  const params = useParams()
  const entry = findRegistryEntry(params.multivitamin)
  const manifest = useManifest(entry?.id)
  const drawer = useRef<HTMLDialogElement>(null)
  const current = params.feature && params.example ? `${params.feature}/${params.example}` : null
  useEffect(() => { drawer.current?.close() }, [entry, current])

  if (!entry) return <NotFound what={`multivitamin “${params.multivitamin}”`} />

  const chapters = manifest.data && (
    <FeatureTree key={`${entry.id}/${params.feature}`} multivitaminId={entry.id} manifest={manifest.data} current={current} />
  )
  const stories = `/stories?catalog=${entry.id}`
  const combos = `/combinations?catalog=${entry.id}`
  return (
    <div className="reader flex h-full flex-col" data-vitamin={entry.id}>
      <header className="masthead">
        <Brand />
        <button className="browse mobile-only" aria-label="Browse catalog" onClick={() => drawer.current?.showModal()}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" stroke="currentColor" strokeWidth="1.75"><path d="M1 4h16M1 9h16M1 14h16"/></svg>
        </button>
        <MultivitaminPicker current={entry.id} />
        <div className="ms-auto flex items-center gap-2">
          <Link className="desktop-only me-3 text-sm" to={stories}>Stories</Link>
          <Link className="desktop-only me-3 text-sm" to={combos}>Combinations</Link>
          <SearchPalette multivitaminId={entry.id} manifest={manifest.data} />
          <ThemeToggle />
        </div>
      </header>
      <dialog className="chapter-drawer" ref={drawer} aria-label="Browse catalog" onClick={event => {
        if (event.target === event.currentTarget || (event.target as Element).closest("a")) drawer.current?.close()
      }}>
        <nav className="p-3">
          <div className="flex items-center justify-between p-2">
            <Link to={stories}>Stories</Link>
            <Link to={combos}>Combinations</Link>
            <button className="browse" onClick={() => drawer.current?.close()}>Close</button>
          </div>
          {chapters}
        </nav>
      </dialog>
      <div className="flex min-h-0 flex-1">
        <nav aria-label="Catalog" className="chapters desktop-only">
          <div className="eyebrow">Contents &nbsp; / &nbsp; {manifest.data?.features.length} features</div>
          {chapters}
        </nav>
        <main className="flex min-w-0 flex-1 flex-col">
          {manifest.isPending ? (
            <Loading>Loading {entry.title} manifest…</Loading>
          ) : manifest.isError ? (
            <ErrorNotice error={manifest.error} onRetry={() => void manifest.refetch()} />
          ) : (
            <Outlet context={{ entry, manifest: manifest.data } satisfies MultivitaminContext} />
          )}
        </main>
      </div>
    </div>
  )
}
