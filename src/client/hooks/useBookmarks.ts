import { useCallback, useEffect, useState } from 'react';
import {
  createBookmark,
  deleteBookmark,
  fetchBookmarks,
  LinkboxApiError,
  updateBookmark,
  type Bookmark,
  type CreateBookmarkInput,
  type UpdateBookmarkInput
} from '../api/client';
import { tokenStore } from '../auth/tokenStore';

interface UseBookmarksResult {
  bookmarks: Bookmark[];
  isLoading: boolean;
  isMutating: boolean;
  error: LinkboxApiError | null;
  retry: () => void;
  resetToken: () => void;
  create: (input: CreateBookmarkInput) => Promise<Bookmark>;
  update: (id: number, input: UpdateBookmarkInput) => Promise<Bookmark>;
  remove: (id: number) => Promise<void>;
}

function toApiError(caughtError: unknown, fallback: string): LinkboxApiError {
  return caughtError instanceof LinkboxApiError ? caughtError : new LinkboxApiError('SERVER_ERROR', fallback);
}

export function useBookmarks(token: string | null, onTokenReset: () => void): UseBookmarksResult {
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isMutating, setIsMutating] = useState(false);
  const [error, setError] = useState<LinkboxApiError | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!token) {
      setBookmarks([]);
      setIsLoading(false);
      setIsMutating(false);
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
          setError(toApiError(caughtError, 'Linkbox could not load bookmarks. Please try again.'));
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

  const create = useCallback(
    async (input: CreateBookmarkInput) => {
      if (!token) {
        throw new LinkboxApiError('UNAUTHORIZED', 'Enter your personal API token to continue.');
      }

      setIsMutating(true);
      setError(null);

      try {
        const saved = await createBookmark(token, input);
        setBookmarks((current) => [saved, ...current.filter((bookmark) => bookmark.id !== saved.id)]);
        return saved;
      } catch (caughtError) {
        const apiError = toApiError(caughtError, 'Linkbox could not save the bookmark. Please try again.');
        setError(apiError);
        throw apiError;
      } finally {
        setIsMutating(false);
      }
    },
    [token]
  );

  const update = useCallback(
    async (id: number, input: UpdateBookmarkInput) => {
      if (!token) {
        throw new LinkboxApiError('UNAUTHORIZED', 'Enter your personal API token to continue.');
      }

      setIsMutating(true);
      setError(null);

      try {
        const saved = await updateBookmark(token, id, input);
        setBookmarks((current) => current.map((bookmark) => (bookmark.id === id ? saved : bookmark)));
        return saved;
      } catch (caughtError) {
        const apiError = toApiError(caughtError, 'Linkbox could not update the bookmark. Please try again.');
        setError(apiError);
        throw apiError;
      } finally {
        setIsMutating(false);
      }
    },
    [token]
  );

  const remove = useCallback(
    async (id: number) => {
      if (!token) {
        throw new LinkboxApiError('UNAUTHORIZED', 'Enter your personal API token to continue.');
      }

      setIsMutating(true);
      setError(null);

      try {
        await deleteBookmark(token, id);
        setBookmarks((current) => current.filter((bookmark) => bookmark.id !== id));
      } catch (caughtError) {
        const apiError = toApiError(caughtError, 'Linkbox could not delete the bookmark. Please try again.');
        setError(apiError);
        throw apiError;
      } finally {
        setIsMutating(false);
      }
    },
    [token]
  );

  const resetToken = useCallback(() => {
    tokenStore.clear();
    setBookmarks([]);
    setError(null);
    onTokenReset();
  }, [onTokenReset]);

  return { bookmarks, isLoading, isMutating, error, retry, resetToken, create, update, remove };
}
