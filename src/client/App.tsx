import { useMemo, useState } from 'react';
import './styles.css';
import type { Bookmark } from './api/client';
import { tokenStore } from './auth/tokenStore';
import { BookmarkList } from './components/BookmarkList';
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
  const { bookmarks, isLoading, error, retry, resetToken } = useBookmarks(token, () => setToken(null));

  const filteredBookmarks = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return bookmarks.filter((bookmark) => {
      const matchesTag = selectedTag ? bookmark.tags.includes(selectedTag) : true;
      return matchesTag && bookmarkMatchesSearch(bookmark, normalizedSearch);
    });
  }, [bookmarks, search, selectedTag]);

  const hasFilters = search.trim().length > 0 || selectedTag.length > 0;

  function handleTokenSaved(savedToken: string) {
    setSearch('');
    setSelectedTag('');
    setToken(savedToken);
  }

  return (
    <main className="app-shell">
      <TokenGate token={token} onTokenSaved={handleTokenSaved}>
        <header className="app-header">
          <div>
            <p className="eyebrow">Linkbox</p>
            <h1>Your bookmarks</h1>
            <p className="tagline">Search, scan, and open your saved links.</p>
          </div>
          <button type="button" className="secondary-button" onClick={resetToken}>
            Replace token
          </button>
        </header>

        {error ? (
          <section className="error-panel" role="alert" aria-labelledby="bookmark-error-title">
            <h2 id="bookmark-error-title">Could not load bookmarks</h2>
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

        <section className="content-card" aria-label="Bookmark browser">
          <SearchToolbar
            search={search}
            onSearchChange={setSearch}
            visibleCount={filteredBookmarks.length}
            totalCount={bookmarks.length}
          />
          <TagFilter bookmarks={bookmarks} selectedTag={selectedTag} onTagChange={setSelectedTag} />
          <BookmarkList bookmarks={filteredBookmarks} isLoading={isLoading} hasFilters={hasFilters} />
        </section>
      </TokenGate>
    </main>
  );
}

export default App;
