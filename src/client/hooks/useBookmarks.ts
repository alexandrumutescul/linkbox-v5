import { useCallback, useEffect, useState } from 'react';
import { fetchBookmarks, LinkboxApiError, type Bookmark } from '../api/client';
import { tokenStore } from '../auth/tokenStore';

interface UseBookmarksResult {
  bookmarks: Bookmark[];
  isLoading: boolean;
  error: LinkboxApiError | null;
  retry: () => void;
  resetToken: () => void;
}

export function useBookmarks(token: string | null, onTokenReset: () => void): UseBookmarksResult {
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<LinkboxApiError | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!token) {
      setBookmarks([]);
      setIsLoading(false);
      setError(null);
      return;
    }

    const controller = new AbortController();
    setIsLoading(true);
    setError(null);

    fetchBookmarks(token)
      .then((loadedBookmarks) => {
        if (!controller.signal.aborted) {
          setBookmarks(loadedBookmarks);
        }
      })
      .catch((caughtError: unknown) => {
        if (!controller.signal.aborted) {
          setError(
            caughtError instanceof LinkboxApiError
              ? caughtError
              : new LinkboxApiError('SERVER_ERROR', 'Linkbox could not load bookmarks. Please try again.')
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [token, reloadKey]);

  const retry = useCallback(() => {
    setReloadKey((current) => current + 1);
  }, []);

  const resetToken = useCallback(() => {
    tokenStore.clear();
    setBookmarks([]);
    setError(null);
    onTokenReset();
  }, [onTokenReset]);

  return { bookmarks, isLoading, error, retry, resetToken };
}
