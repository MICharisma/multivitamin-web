// The builder strips standalone directives. A formatter can move a marker
// onto a line of template text, which would silently underline the comment.
const marker = /(?:<%!--|<!--|\/\*|^\s*(?:\/\/|#))\s*(?:region|endregion|focus)\s*:/u
const word = (char) => /[\p{L}\p{N}_]/u.test(char ?? "")

export function checkHighlights(lesson, highlights, readFile) {
  const spans = new Map()
  for (const [name, file] of Object.entries(highlights.files)) {
    const lines = readFile(name).split(/\r\n?|\n/)
    const leftover = lines.findIndex(line => marker.test(line))
    if (leftover >= 0) throw Error(`Unstripped marker in ${name}:${leftover + 1}`)
    for (const { name: region, focus } of file.regions) {
      const { startLine, endLine, startColumn, endColumn } = focus
      const first = lines[startLine - 1], last = lines[endLine - 1]
      if ((word(first[startColumn - 1]) && word(first[startColumn])) ||
          (word(last[endColumn - 1]) && word(last[endColumn]))) {
        throw Error(`Focus splits a word in ${name}:${startLine} (${region})`)
      }
      const text = lines.slice(startLine - 1, endLine)
      text[text.length - 1] = last.slice(0, endColumn)
      text[0] = text[0].slice(startColumn)
      spans.set(`${name}#${region}`, text.join("\n"))
    }
  }

  return lesson.steps.map(step => {
    const primary = step.regions.filter(ref => ref.role === "primary")
    if (primary.length !== 1) throw Error(`Expected one primary region for ${step.label}`)
    const { name } = primary[0]
    const text = spans.get(name.includes("#") ? name : `${lesson.source}#${name}`)
    if (!text?.trim()) throw Error(`Missing focus for ${step.label}`)
    return text
  })
}
