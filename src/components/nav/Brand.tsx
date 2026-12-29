import { Link } from "react-router"

export function Brand() {
  return (
    <Link to="/library" className="brand" aria-label="Multivitamin library">
      <svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true" fill="none">
        <g transform="rotate(38 16 16)" stroke="currentColor" strokeWidth="2">
          <rect x="9" y="2" width="14" height="28" rx="7" />
          <path d="M9 16h14v7a7 7 0 0 1-14 0Z" fill="currentColor" />
          <path d="M13 11V9a3 3 0 0 1 3-3" strokeLinecap="round"/>
        </g>
      </svg>
      <span>multivitamin</span>
    </Link>
  )
}
