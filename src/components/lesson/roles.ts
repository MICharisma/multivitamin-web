import type { LessonStep, Role } from "../../data/types"

/** Region name → role for the step being shown. */
export type RoleMap = ReadonlyMap<string, Role>

const PRECEDENCE: Record<Role, number> = { primary: 0, setup: 1, result: 2 }

export function primaryFile(step: LessonStep | undefined, main: string, files: readonly string[]) {
  const name = step?.regions.find(region => region.role === "primary")?.file ?? main
  return files.includes(name) ? name : main
}

// Every name is relative to the lesson directory. Two subdirectories may
// contain modules with exactly the same basename.
export function stepRoleMap(step: LessonStep | undefined, main: string, displayed = main): RoleMap {
  const map = new Map<string, Role>()
  if (!step) return map
  for (const region of step.regions) {
    if ((region.file ?? main) !== displayed) continue
    const existing = map.get(region.name)
    if (!existing || PRECEDENCE[region.role] < PRECEDENCE[existing]) {
      map.set(region.name, region.role)
    }
  }
  return map
}

/** Picks the strongest role among a space-separated `data-region` value. */
export function roleForRegions(dataRegion: string | null | undefined, roles: RoleMap) {
  if (!dataRegion) return undefined
  let best: Role | undefined
  for (const name of dataRegion.split(/\s+/)) {
    const role = roles.get(name)
    if (role && (!best || PRECEDENCE[role] < PRECEDENCE[best])) best = role
  }
  return best
}

/**
 * Sets `data-role` on matching lines and focus spans and `data-dimmed` on every other line.
 * Pass `null` to clear all highlighting (unsupported artifacts, or no lesson).
 */
export function applyRoles(container: ParentNode, roles: RoleMap | null) {
  const lines = container.querySelectorAll<HTMLElement>(".line")
  const highlight = roles && [...lines].some(line => roleForRegions(line.dataset.region, roles))
  for (const line of lines) {
    const role = roles ? roleForRegions(line.dataset.region, roles) : undefined
    if (role) line.dataset.role = role
    else delete line.dataset.role
    if (highlight && !role) line.dataset.dimmed = ""
    else delete line.dataset.dimmed
  }
  for (const span of container.querySelectorAll<HTMLElement>(".mv-focus")) {
    const role = roles ? roleForRegions(span.dataset.region, roles) : undefined
    if (role) span.dataset.role = role
    else delete span.dataset.role
  }
}
