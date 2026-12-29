export interface RegistryEntry {
  id: string
  title: string
  manifestUrl: string
  description: string
  language: string
}

// Pages gives each repository its own sibling directory. The same build also
// runs standalone (Vite, preview, or a copy of dist on a different host).
const current = typeof window === "undefined" ? undefined : new URL(".", window.location.href)
const folder = current?.pathname.split("/").at(-2)
const projectRoot = current && folder && /^(?:[a-z-]+-multivitamin|multivitamin-(web|supplements))$/.test(folder)
  ? new URL("../", current)
  : new URL("https://micharisma.github.io/")

function catalog(id: string, title: string, language: string, description: string): RegistryEntry {
  const manifestUrl = new URL(`${id}-multivitamin/manifest.json`, projectRoot).href
  return { id, title, language, description, manifestUrl }
}

export const registry: readonly RegistryEntry[] = [
  catalog("apple-intelligence", "Apple Intelligence", "Swift", "Follow a tip, a favor or an award through five apps. Build intents, query entities and work with language models."),
  catalog("swiftdata", "SwiftData", "Swift", "Track objects from the first model to a saved transaction. See what a second desk can read."),
  catalog("rubyllm", "RubyLLM", "Ruby", "Take a conversation from its first prompt to streams, tools, structured output and evaluation."),
  catalog("phoenix", "Phoenix", "Elixir", "Trace a request through a plug, render a LiveView and test what changes on the wire."),
  catalog("stimulus", "Stimulus", "JavaScript", "Connect markup to controllers, follow an event and watch a page respond as targets change."),
  catalog("terminal", "Terminal", "zsh · Shell", "Inspect files, assemble pipelines and practice transfers with small local fixtures."),
]

export const defaultCatalog = registry.find(entry => folder === `${entry.id}-multivitamin`)
export const onSupplements = folder === "multivitamin-supplements"
export const combinationsUrl = new URL("multivitamin-supplements/combinations.json", projectRoot).href

export function findRegistryEntry(id: string | undefined): RegistryEntry | undefined {
  return registry.find((entry) => entry.id === id)
}
