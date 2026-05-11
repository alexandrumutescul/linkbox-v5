import type { Bookmark } from '../api/client';

interface TagFilterProps {
  bookmarks: Bookmark[];
  selectedTag: string;
  onTagChange: (tag: string) => void;
}

export function TagFilter({ bookmarks, selectedTag, onTagChange }: TagFilterProps) {
  const tags = Array.from(new Set(bookmarks.flatMap((bookmark) => bookmark.tags))).sort((a, b) => a.localeCompare(b));

  if (tags.length === 0) {
    return null;
  }

  return (
    <div className="tag-filter" aria-label="Filter by tag">
      <span>Tags</span>
      <button type="button" className={!selectedTag ? 'tag-chip selected' : 'tag-chip'} onClick={() => onTagChange('')}>
        All
      </button>
      {tags.map((tag) => (
        <button
          type="button"
          key={tag}
          className={selectedTag === tag ? 'tag-chip selected' : 'tag-chip'}
          onClick={() => onTagChange(tag)}
          aria-pressed={selectedTag === tag}
        >
          {tag}
        </button>
      ))}
    </div>
  );
}
