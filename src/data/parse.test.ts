import { describe, expect, it } from "vitest"
import { cleanHtml, parseHighlights, parseLesson, parseManifest, parseRegionRef } from "./parse"

describe("parseManifest", () => {
  const manifest = {
    formatVersion: 1,
    multivitamin: { name: "rubyllm", title: "RubyLLM multivitamin" },
    commit: "abc",
    features: [
      {
        folder: "01-chat-basics",
        feature: "chat-basics",
        title: "Chat basics",
        covers: ["RubyLLM.chat"],
        examples: [{ folder: "01-x", title: "X", source: "a/x.rb", html: "a/x.rb.html", demo: "play/features/01/01/" }, { bogus: true }],
      },
    ],
  }

  it("reads a v1 manifest and drops malformed examples", () => {
    const parsed = parseManifest(manifest)
    expect(parsed.supported).toBe(true)
    expect(parsed.title).toBe("RubyLLM multivitamin")
    expect(parsed.features[0]?.examples).toHaveLength(1)
    expect(parsed.features[0]?.examples[0]?.demo).toBe("play/features/01/01/")
  })

  it("keeps complete stories when another route is missing a task", () => {
    const first = { feature: "01-orders", example: "02-counter", title: "Counter", task: "Weigh the order." }
    const last = { feature: "23-shipping", example: "01-truck", title: "Truck", task: "Check the cargo." }
    const route = { id: "market", title: "Market day", intro: "Follow the order.", stops: [first, last] }
    const parsed = parseManifest({
      ...manifest,
      stories: [route, { ...route, stops: [first] }, { ...route, stops: [first, { ...last, task: null }] }],
    })
    expect(parsed.stories).toEqual([route])
  })

  it("marks unknown format versions unsupported instead of failing", () => {
    const parsed = parseManifest({ ...manifest, formatVersion: 7 })
    expect(parsed.supported).toBe(false)
    expect(parsed.features[0]?.examples[0]?.html).toBe("a/x.rb.html")
  })
})

describe("parseLesson", () => {
  it("splits file#name references and skips unknown roles", () => {
    const lesson = parseLesson({
      steps: [
        {
          label: "Step",
          api: "RubyLLM.chat",
          regions: [
            { name: "helper.rb#open", role: "setup" },
            { name: "ask", role: "primary" },
            { name: "x", role: "decoration" },
          ],
        },
      ],
    })
    expect(lesson.steps[0]?.regions).toEqual([
      { file: "helper.rb", name: "open", role: "setup" },
      { name: "ask", role: "primary" },
    ])
  })
})

describe("parseHighlights", () => {
  it("flags unknown versions", () => {
    expect(parseHighlights({ version: 1, files: {} }).supported).toBe(true)
    expect(parseHighlights({ version: 2, files: {} }).supported).toBe(false)
  })
})

it("parseRegionRef handles bare names", () => {
  expect(parseRegionRef("open-chat")).toEqual({ name: "open-chat" })
})

it("cleanHtml strips the BOM", () => {
  expect(cleanHtml("\uFEFF<pre>")).toBe("<pre>")
})
