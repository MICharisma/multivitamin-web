// A slot refers to the number printed on each folder, never its position
// in a filtered array. Some catalogs have reserved, unpublished chapters.
export function resolveStories(stories, features) {
  const slots = new Map()
  for (const feature of features) {
    for (const example of feature.examples) {
      const slot = `F${feature.folder.slice(0, 2)}E${example.folder.slice(0, 2)}`
      if (slots.has(slot)) throw Error(`Ambiguous slot ${slot}`)
      slots.set(slot, { feature: feature.folder, example: example.folder, title: example.title })
    }
  }
  const ids = new Set()
  return stories.map(({ id, title, intro, stops }) => {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id ?? "") || ids.has(id)) throw Error(`Bad story id: ${id}`)
    if (!title?.trim() || !intro?.trim() || stops.length < 2) throw Error(`Incomplete story: ${id}`)
    ids.add(id)
    const visited = new Set()
    const parts = stops.map(({ slot, task }) => {
      if (visited.has(slot) || !slots.has(slot) || !task?.trim()) throw Error(`Invalid stop in ${id}: ${slot}`)
      visited.add(slot)
      return { ...slots.get(slot), task }
    })
    return { id, title, intro, stops: parts }
  })
}
