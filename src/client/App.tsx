import { useMemo, useState } from 'react';
import './styles.css';
import type { Bookmark, CreateBookmarkInput, UpdateBookmarkInput } from './api/client';
import { tokenStore } from './auth/tokenStore';
import { BookmarkCard } from './components/BookmarkCard';
import { BookmarkForm, type BookmarkFormValues } from './components/BookmarkForm';
import { EmptyState } from './components/EmptyState';
import { SearchToolbar } from './components/SearchToolbar';
import { TagFilter } from './components/TagFilter';
import { TokenGate } from './components/TokenGate';
import { useBookmarks } from './hooks/useBookmarks';

function bookmarkMatchesSearch(bookmark: Bookmark, normalizedSearch: string): boolean {
  if (!normalizedSearch) {
    return true;
  }

  return [bookmark.title, bookmark.url, bookmark.description ?? '', ...bookmark.tags]
    .join(' ')
    .toLowerCase()
    .includes(normalizedSearch);
}

export function App() {
  const [token, setToken] = useState<string | null>(() => tokenStore.read());
  const [search, setSearch] = useState('');
  const [selectedTag, setSelectedTag] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const { bookmarks, isLoading, isMutating, error, retry, resetToken, create, update, remove } = useBookmarks(token, () => setToken(null));

  const filteredBookmarks = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return bookmarks.filter((bookmark) => {
      const matchesSearch = bookmarkMatchesSearch(bookmark, normalizedSearch);
      const matchesTag = selectedTag ? bookmark.tags.includes(selectedTag) : true;

      return matchesSearch && matchesTag;
    });
  }, [bookmarks, search, selectedTag]);

  const hasFilters = search.trim().length > 0 || selectedTag.length > 0;

  async function handleCreate(values: BookmarkFormValues) {
    setFormError(null);

    try {
      await create(values as CreateBookmarkInput);
    } catch (caughtError) {
      setFormError(caughtError instanceof Error ? caughtError.message : 'Linkbox could not save the bookmark. Please try again.');
      throw caughtError;
    }
  }

  async function handleUpdate(bookmark: Bookmark, values: BookmarkFormValues) {
    await update(bookmark.id, values as UpdateBookmarkInput);
  }

  async function handleDelete(bookmark: Bookmark) {
    await remove(bookmark.id);
  }

  return (
    <main className="app-shell">
      <TokenGate token={token} onTokenSaved={setToken}>
        <header className="app-header">
          <div>
            <p className="eyebrow">Linkbox</p>
            <h1>Your bookmarks</h1>
            <p className="lede">Search, filter, create, edit, and remove the links saved in your personal archive.</p>
          </div>
          <button type="button" className="secondary-button" onClick={resetToken}>
            Change token
          </button>
        </header>

        {error ? (
          <section className="error-panel" role="alert" aria-labelledby="bookmark-error-title">
            <h2 id="bookmark-error-title">Bookmark sync issue</h2>
            <p>{error.message}</p>
            <div className="error-actions">
              <button type="button" onClick={retry}>
                Try again
              </button>
              {error.isAuthError ? (
                <button type="button" className="secondary-button" onClick={resetToken}>
                  Replace token
                </button>
              ) : null}
            </div>
          </section>
        ) : null}

        <section className="content-card" aria-labelledby="add-bookmark-title">
          <h2 id="add-bookmark-title">Add bookmark</h2>
          <BookmarkForm onSubmit={handleCreate} submitLabel="Add bookmark" disabled={isMutating} error={formError} />
        </section>

        <section className="content-card" aria-label="Bookmark browser">
          <SearchToolbar
            search={search}
            onSearchChange={setSearch}
            visibleCount={filteredBookmarks.length}
            totalCount={bookmarks.length}
          />
          <TagFilter bookmarks={bookmarks} selectedTag={selectedTag} onTagChange={setSelectedTag} />
          {isLoading ? (
            <div className="loading-state" role="status" aria-live="polite">
              Loading bookmarks…
            </div>
          ) : filteredBookmarks.length === 0 ? (
            hasFilters ? (
              <EmptyState title="No matching bookmarks" message="Try a different search term or clear the selected tag." />
            ) : (
              <EmptyState title="No bookmarks yet" message="Saved bookmarks will appear here once they are added to Linkbox." />
            )
          ) : (
            <div className="bookmark-list" aria-label="Saved bookmarks">
              {filteredBookmarks.map((bookmark) => (
                <BookmarkCard
                  key={bookmark.id}
                  bookmark={bookmark}
                  disabled={isMutating}
                  onUpdate={(values) => handleUpdate(bookmark, values)}
                  onDelete={() => handleDelete(bookmark)}
                />
              ))}
            </div>
          )}
        </section>
      </TokenGate>
    </main>
  );
}

export default App;
