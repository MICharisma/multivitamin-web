#!/usr/bin/env node
// Build a single Pages root. Only files explicitly referenced by lessons enter the reader.
import { execFileSync } from "node:child_process"
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { basename, dirname, join, relative, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { resolveStories } from "./stories.mjs"
import { checkHighlights } from "./highlights.mjs"

const web = fileURLToPath(new URL("..", import.meta.url))
const [source, destination] = process.argv.slice(2)
if (!source || !destination) throw Error("Usage: node scripts/site.mjs <checkout> <fresh-output-dir>")
const repo = realpathSync(source)
const out = resolve(destination)
if (existsSync(out)) throw Error("Use a new output folder to keep stale files out of the site")
const read = path => JSON.parse(readFileSync(path, "utf8"))
function write(path, value) {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, JSON.stringify(value, null, 2) + "\n")
}
function checkedFile(root, name) {
  const path = realpathSync(join(root, name))
  if (relative(root, path).startsWith("..")) throw Error(`File outside ${root}: ${name}`)
  return path
}

// Normalize Apple's extended catalog to the same v1 builder input without
// duplicating Swift sources in Git. Read only the explicit kit files for each slot.
function stageApple(meta, staging) {
  const { name, title, language, grammar, repo: origin } = meta
  const features = meta.features.map(feature => feature.id)
  write(join(staging, "multivitamin.json"), { name, title, language, grammar, repo: origin, features })
  for (const { id, title, covers } of meta.features) {
    const folder = join(staging, "features", id)
    write(join(folder, "feature.json"), { feature: id.slice(3), title, covers })
    for (const example of meta.examples.filter(ex => ex.feature === id)) {
      if (example.status !== "bottled") throw Error(`Unfinished lesson ${example.id}`)
      const lesson = read(checkedFile(repo, `features/${id}/${example.id}/lesson.json`))
      const kit = checkedFile(repo, example.kitPath)
      const dir = join(folder, example.id)
      write(join(dir, "lesson.json"), lesson)
      const names = new Set([lesson.source])
      for (const { regions } of lesson.steps) {
        for (const ref of regions) if (ref.name.includes("#")) names.add(ref.name.split("#")[0])
      }
      for (const file of names) {
        if (!example.sharedSources?.[file]) {
          cpSync(checkedFile(kit, file), join(dir, file))
          continue
        }
        // A kit has one shortcuts provider. Each walk needs only the markers
        // on its own declaration, but keeps the whole source visible.
        const used = new Set(lesson.steps.flatMap(step => step.regions.map(ref => ref.name)))
        const shared = checkedFile(repo, example.sharedSources[file])
        let skip = false
        const source = readFileSync(shared, "utf8").split("\n").filter(line => {
          const marker = /^\s*\/\/ (region|focus|endregion): (.+)$/.exec(line)
          if (!marker) return true
          if (marker[1] === "region") skip = !used.has(`${file}#${marker[2]}`)
          const keep = !skip
          if (marker[1] === "endregion") skip = false
          return keep
        })
        writeFileSync(join(dir, file), source.join("\n"))
      }
    }
  }
}

function opening(path) {
  const paragraphs = readFileSync(path, "utf8").trim().split(/\r?\n\s*\r?\n/)
  const prose = paragraphs.find(p => !/^(?:#|\*|>|[|`]|!\[|<|[-+]\s|\d+\.\s)/.test(p))
  if (!prose) throw Error(`Missing example story in ${path}`)
  return prose.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/[`*]/g, "").replace(/\s+/g, " ").trim()
}

// The runnable pages use the original folder depth for import maps, relative
// module imports, templates and local fixture responses. Keep that tree intact.
function stageStimulus(manifest) {
  const play = join(out, "play")
  const tracked = execFileSync("git", ["ls-files", "-z", "--", "assets", "features", "index.html", "DISCOVERIES.md"], {
    cwd: repo, encoding: "utf8",
  })
  for (const file of tracked.split("\0")) {
    if (!/\.(?:css|js|html|svg|json)$/.test(file) && file !== "DISCOVERIES.md") continue
    if (["lesson.json", "feature.json"].includes(basename(file))) continue
    cpSync(checkedFile(repo, file), join(play, file))
  }
  for (const feature of manifest.features) {
    for (const example of feature.examples) {
      const route = `${feature.folder}/${example.folder}`
      const path = checkedFile(play, `features/${route}/index.html`)
      const html = readFileSync(path, "utf8")
      const nav = '<nav class="breadcrumbs">'
      if (!html.includes(nav)) throw Error(`Missing navigation in ${route}`)
      const back = `<a href="../../../../#/stimulus/${route}">Walk through the source</a> /`
      writeFileSync(path, html.replace(nav, nav + "\n        " + back))
      example.demo = `play/features/${route}/`
    }
  }
}

function buildCatalog() {
  const meta = read(join(repo, "multivitamin.json"))
  const cli = resolve(process.env.MV_BUILDER ?? join(web, "../../multivitamin-build/src/cli.mjs"))
  const staging = mkdtempSync(join(tmpdir(), "mv-kit-"))
  try {
    const apple = meta.name === "apple-intelligence"
    if (apple) stageApple(meta, staging)
    execFileSync(process.execPath, [cli, apple ? staging : repo, "--out", out], { stdio: "inherit" })
  } finally {
    rmSync(staging, { recursive: true, force: true })
  }
  const manifest = read(join(out, "manifest.json"))
  manifest.commit = execFileSync("git", ["rev-parse", "HEAD"], { cwd: repo, encoding: "utf8" }).trim()
  if (!manifest.features.length) throw Error("Empty catalog")
  for (const feature of manifest.features) {
    if (feature.examples.length !== 13) throw Error(`Incomplete feature ${feature.folder}`)
    const sequences = new Map()
    for (const example of feature.examples) {
      const lesson = read(join(out, example.lesson))
      const highlights = read(join(out, example.highlights))
      const dir = dirname(join(out, example.lesson))
      const sequence = checkHighlights(lesson, highlights, name => readFileSync(checkedFile(dir, name), "utf8"))
      const key = JSON.stringify(sequence)
      if (sequences.has(key)) console.warn(`Repeated highlights in ${feature.folder}: ${sequences.get(key)} and ${example.folder}`)
      sequences.set(key, example.folder)
      const folder = join(repo, "features", feature.folder, example.folder)
      const slot = meta.examples?.find(slot => slot.feature === feature.folder && slot.id === example.folder)
      example.story = slot?.scenario ?? opening(join(folder, "README.md"))
      example.idiom = slot?.idiom
      example.apis = [...new Set(lesson.steps.map(step => step.api))]
      if (example.apis.some(api => !feature.covers.includes(api))) throw Error(`Unlisted API in ${folder}`)
    }
  }
  const stories = join(repo, "stories.json")
  if (existsSync(stories)) manifest.stories = resolveStories(read(stories), manifest.features)
  if (meta.name === "stimulus") stageStimulus(manifest)
  write(join(out, "manifest.json"), manifest)
}

if (existsSync(join(repo, "multivitamin.json"))) {
  buildCatalog()
} else if (existsSync(join(repo, "supplements.json"))) {
  for (const file of ["supplements.json", "combinations.json"]) write(join(out, file), read(join(repo, file)))
} else if (repo !== realpathSync(web)) {
  throw Error(`Unknown site: ${basename(repo)}`)
}
for (const file of readdirSync(join(web, "dist"))) {
  cpSync(join(web, "dist", file), join(out, file), { recursive: true })
}
writeFileSync(join(out, ".nojekyll"), "")
