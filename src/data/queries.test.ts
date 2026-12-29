import { expect, it } from "vitest"
import { artifactUrl } from "./queries"
import { registry } from "../registry"

it("uses a versioned path under the catalog for a sibling source file", () => {
  const entry = registry[0]!
  const path = "01-feature/01-example/room/book.swift.html"
  expect(artifactUrl(entry, path, "demo")).toBe(new URL(path, entry.manifestUrl).href + "?v=demo")
  for (const unsafe of ["../secret", "//elsewhere.invalid/", "%2e%2e/outside", "path#invalid"]) {
    expect(() => artifactUrl(entry, unsafe)).toThrow("Invalid artifact path")
  }
})
