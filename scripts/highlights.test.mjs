import { expect, it } from "vitest"
import { checkHighlights } from "./highlights.mjs"

const lesson = {
  source: "view.ex",
  steps: [
    { label: "Choose a ply", regions: [{ role: "primary", name: "condition" }] },
    { label: "Check the render", regions: [{ role: "primary", name: "test/view.ex#condition" }] },
  ],
}
const files = {
  "view.ex": { regions: [{ name: "condition", focus: { startLine: 1, endLine: 1, startColumn: 5, endColumn: 12 } }] },
  "test/view.ex": { regions: [{ name: "condition", focus: { startLine: 1, endLine: 2, startColumn: 2, endColumn: 6 } }] },
}
const source = file => file === "view.ex" ? ":if={@extra?}" : "  refute\r\n  show()"

it("keeps the full file path and reads one or several lines per focus", () => {
  expect(checkHighlights(lesson, { files }, source)).toEqual(["@extra?", "refute\n  show"])
})

it("rejects a directive joined to template text on either side", () => {
  for (const line of ["<%!-- focus: @extra? --%> Walk the wing.", "Walk. <%!-- endregion: condition --%>"]) {
    expect(() => checkHighlights(lesson, { files }, () => line)).toThrow("Unstripped marker in view.ex:1")
  }
})

it("rejects a substring in a longer word before publication", () => {
  expect(() => checkHighlights(lesson, { files }, () => ":if={@extra_ply?}")).toThrow("Focus splits a word")
})
