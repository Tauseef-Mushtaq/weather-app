import { useState } from 'react'

/**
 * Presentational + controlled component.
 * Keeps its own input state, but delegates the actual
 * search action to the parent via onSearch (lifted state pattern).
 */
export default function SearchBar({ onSearch, isLoading }) {
  const [query, setQuery] = useState('')

  function handleSubmit(e) {
    e.preventDefault()
    if (!query.trim() || isLoading) return
    onSearch(query)
  }

  return (
    <form className="search-bar" onSubmit={handleSubmit}>
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search for a city (e.g. Lahore, Tokyo, Paris)"
        aria-label="City name"
        disabled={isLoading}
      />
      <button type="submit" disabled={isLoading}>
        {isLoading ? 'Searching…' : 'Search'}
      </button>
    </form>
  )
}
