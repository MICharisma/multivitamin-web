import { useOutletContext } from "react-router"
import type { Manifest } from "../data/types"
import type { RegistryEntry } from "../registry"

export interface MultivitaminContext {
  entry: RegistryEntry
  manifest: Manifest
}

export function useMultivitamin() {
  return useOutletContext<MultivitaminContext>()
}
