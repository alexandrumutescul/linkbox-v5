interface SearchToolbarProps {
  search: string;
  onSearchChange: (search: string) => void;
  visibleCount: number;
  totalCount: number;
}

export function SearchToolbar({ search, onSearchChange, visibleCount, totalCount }: SearchToolbarProps) {
  return (
    <div className="toolbar" aria-label="Bookmark search">
      <label className="search-field" htmlFor="bookmark-search">
        <span>Search bookmarks</span>
        <input
          id="bookmark-search"
          type="search"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search title, URL, description, or tag"
        />
      </label>
      <p className="result-count" aria-live="polite">
        Showing <strong>{visibleCount}</strong> of <strong>{totalCount}</strong> bookmarks
      </p>
    </div>
  );
}
