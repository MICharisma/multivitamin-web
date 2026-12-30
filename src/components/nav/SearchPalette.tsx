import { useState } from "react"
import { useNavigate } from "react-router"
import { matchesExample, searchTerms } from "../../data/search"
import { examplePath } from "../../data/queries"
import type { Manifest } from "../../data/types"
import { registry } from "../../registry"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandList,
} from "../ui/command"
import { Dialog, DialogBackdrop, DialogContent, DialogShortcut, DialogTitleHidden, DialogTrigger } from "../ui/dialog"

interface SearchPaletteProps {
  multivitaminId: string
  manifest: Manifest | undefined
}

/**
 * Cmd/Ctrl+K palette over the loaded manifest: examples (searchable by feature title and the
 * API symbols the feature covers) plus the other registered multivitamins.
 */
export function SearchPalette({ multivitaminId, manifest }: SearchPaletteProps) {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger shortcut="mod+k" aria-label="Search examples" className="search-trigger justify-between">
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="8" cy="8" r="6"/><path d="m12 12 6 6"/></svg>
        <span>Search examples</span>
        <DialogShortcut className="rounded border border-(--app-border) px-1 font-mono text-xs" />
      </DialogTrigger>
      <DialogBackdrop />
      <DialogContent>
        <DialogTitleHidden>Search</DialogTitleHidden>
        <Command
          filter={matchesExample}
          onAction={(value) => {
            setOpen(false)
            navigate(value)
          }}
        >
          <CommandInput aria-label="Search examples" placeholder="Search examples, F01E01, APIs…" />
          <CommandEmpty>No matches.</CommandEmpty>
          <CommandList>
            {manifest?.features.map((feature) => (
              <CommandGroup key={feature.folder}>
                <CommandGroupLabel>{feature.title}</CommandGroupLabel>
                {feature.examples.map((example) => (
                  <CommandItem
                    key={example.folder}
                    value={examplePath(multivitaminId, feature, example)}
                    label={example.title}
                    keywords={searchTerms(feature, example)}
                  >
                    <span className="truncate">{example.title}</span>
                    {example.stepCount !== undefined && (
                      <span className="ms-auto shrink-0 text-xs text-(--app-muted)">
                        {example.stepCount} steps
                      </span>
                    )}
                  </CommandItem>
                ))}
              </CommandGroup>
            ))}
            {registry.length > 1 && (
              <CommandGroup>
                <CommandGroupLabel>Multivitamins</CommandGroupLabel>
                {registry
                  .filter((entry) => entry.id !== multivitaminId)
                  .map((entry) => (
                    <CommandItem key={entry.id} value={`/${entry.id}`} label={entry.title}>
                      {entry.title}
                    </CommandItem>
                  ))}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  )
}
