import { expect, it } from "vitest"
import { matchesExample, searchTerms } from "./search"

const keywords = searchTerms(
  { title: "HTTP with curl", folder: "13-http-with-curl", feature: "http-with-curl", examples: [], covers: ["jq"] },
  { folder: "08-colombo-tea-retry", title: "Colombo desk", html: "retry.html", source: "retry.zsh",
    story: "The team in Nuwara Eliya tries again.", apis: ["curl --retry"] },
)
const item = { label: "Colombo desk", keywords }

it("finds a printed slot and a complete phrase, keeping the API local to the example", () => {
  expect(matchesExample(item, "f13e08")).toBe(true)
  expect(matchesExample(item, "Nuwara Eliya")).toBe(true)
  expect(matchesExample(item, "curl --retry")).toBe(true)
  expect(matchesExample(item, "jq")).toBe(false)
})

it("accepts accents and punctuation without matching scattered letters in a description", () => {
  expect(matchesExample({ label: "Tromsø" }, "tromso")).toBe(true)
  expect(matchesExample({ label: "Belém" }, "belem")).toBe(true)
  expect(matchesExample({ label: "Config", keywords: ["", "set -o pipefail"] }, "-o pipe")).toBe(true)
  expect(matchesExample({ label: "Shift", keywords: ["The team read it instead."] }, "tea")).toBe(false)
  expect(matchesExample(item, "Nura")).toBe(false)
  expect(matchesExample(item, " ")).toBe(true)
})
