import type { Bookmark } from '../api/client';
import { BookmarkCard } from './BookmarkCard';
import { EmptyState } from './EmptyState';

interface BookmarkListProps {
  bookmarks: Bookmark[];
  isLoading: boolean;
  hasFilters: boolean;
}

export function BookmarkList({ bookmarks, isLoading, hasFilters }: BookmarkListProps) {
  if (isLoading) {
    return (
      <div className="loading-state" role="status" aria-live="polite">
        Loading bookmarks…
      </div>
    );
  }

  if (bookmarks.length === 0) {
    if (hasFilters) {
      return <EmptyState title="No matching bookmarks" message="Try a different search term or clear the selected tag." />;
    }

    return <EmptyState title="No bookmarks yet" message="Saved bookmarks will appear here once they are added to Linkbox." />;
  }

  return (
    <div className="bookmark-list" aria-label="Saved bookmarks">
      {bookmarks.map((bookmark) => (
        <BookmarkCard key={bookmark.id} bookmark={bookmark} />
      ))}
    </div>
  );
}
