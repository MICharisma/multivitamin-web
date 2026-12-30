import { expect, it } from "vitest"
import { resolveStories } from "./stories.mjs"

const features = [
  { folder: "01-orders", examples: [{ folder: "02-counter", title: "Counter" }] },
  { folder: "23-checks", examples: [{ folder: "01-batch", title: "Batch" }] },
]
const story = {
  id: "market-day", title: "Market day", intro: "The baker opens the market.",
  stops: [{ slot: "F01E02", task: "File the order." }, { slot: "F23E01", task: "Check the batch." }],
}

it("resolves published paths by slot even with gaps", () => {
  expect(resolveStories([story], features)[0].stops[1]).toEqual({
    feature: "23-checks", example: "01-batch", title: "Batch", task: "Check the batch.",
  })
})

it("rejects missing, repeated or ambiguous stops and duplicate story links", () => {
  expect(() => resolveStories([story], features.slice(1))).toThrow("F01E02")
  expect(() => resolveStories([{ ...story, stops: story.stops.concat(story.stops) }], features)).toThrow("F01E02")
  expect(() => resolveStories([story], features.concat(features))).toThrow("Ambiguous")
  expect(() => resolveStories([story, story], features)).toThrow("market-day")
})
