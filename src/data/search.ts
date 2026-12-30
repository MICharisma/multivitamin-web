import type { ExampleEntry, FeatureEntry } from "./types"

function fold(text: string) {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replaceAll("ø", "o")
}

export function lessonSlot(feature: FeatureEntry, example: ExampleEntry) {
  return `F${feature.folder.slice(0, 2)}E${example.folder.slice(0, 2)}`
}

// The first keyword is prose. Search it by whole words so "tea" doesn't
// match a hundred descriptions containing "team" or "instead".
export function searchTerms(feature: FeatureEntry, example: ExampleEntry) {
  return [
    example.story ?? "",
    lessonSlot(feature, example), feature.title, feature.feature, example.folder, example.idiom ?? "",
    ...(example.apis ?? feature.covers),
  ]
}

export function matchesExample(item: { label: string; keywords?: string[] }, query: string) {
  const wanted = fold(query.trim())
  if (!wanted || fold(item.label).includes(wanted)) return true
  const [story, ...names] = item.keywords ?? []
  if (names.some(term => fold(term).includes(wanted))) return true
  if (!story) return false
  const words = (text: string) => text.split(/[^\p{L}\p{N}]+/u).filter(Boolean).join(" ")
  const phrase = words(wanted)
  return !!phrase && ` ${words(fold(story))} `.includes(` ${phrase} `)
}
