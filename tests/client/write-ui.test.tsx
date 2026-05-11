import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../src/client/App';
import type { Bookmark } from '../../src/client/api/client';

const existingBookmark: Bookmark = {
  id: 1,
  title: 'Existing Bookmark',
  url: 'https://example.com/existing',
  description: 'Original description',
  tags: ['old', 'docs'],
  createdAt: '2024-01-01T10:00:00.000Z',
  updatedAt: '2024-01-02T10:00:00.000Z'
};

const createdBookmark: Bookmark = {
  id: 2,
  title: 'New Bookmark',
  url: 'https://example.com/new',
  description: 'New description',
  tags: ['new', 'reading'],
  createdAt: '2024-02-01T10:00:00.000Z',
  updatedAt: '2024-02-01T10:00:00.000Z'
};

function jsonResponse(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' }
  });
}

async function renderUnlocked(initialBookmarks: Bookmark[] = [existingBookmark]) {
  localStorage.setItem('linkbox.personalApiToken', 'secret-token');
  vi.mocked(fetch).mockResolvedValueOnce(jsonResponse({ data: initialBookmarks }));
  render(<App />);
  expect(await screen.findByText(existingBookmark.title)).toBeInTheDocument();
  return userEvent.setup();
}

describe('write UI', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it('creates a bookmark through the add form and shows it in the list', async () => {
    const user = await renderUnlocked();
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse({ data: createdBookmark }));

    await user.type(screen.getByLabelText(/^url$/i), createdBookmark.url);
    await user.type(screen.getByLabelText(/^title$/i), createdBookmark.title);
    await user.type(screen.getByLabelText(/^description$/i), createdBookmark.description ?? '');
    await user.type(screen.getByLabelText(/^tags$/i), 'new, reading');
    await user.click(screen.getByRole('button', { name: /add bookmark/i }));

    expect(await screen.findByText(createdBookmark.title)).toBeInTheDocument();
    expect(fetch).toHaveBeenLastCalledWith(
      '/api/bookmarks',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          url: createdBookmark.url,
          title: createdBookmark.title,
          description: createdBookmark.description,
          tags: createdBookmark.tags
        })
      })
    );
  });

  it('edits an existing bookmark title and tags and updates the card', async () => {
    const user = await renderUnlocked();
    const updatedBookmark: Bookmark = {
      ...existingBookmark,
      title: 'Updated Bookmark',
      tags: ['updated', 'reference'],
      updatedAt: '2024-03-01T10:00:00.000Z'
    };
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse({ data: updatedBookmark }));

    const card = screen.getByRole('article', { name: existingBookmark.title });
    await user.click(within(card).getByRole('button', { name: /edit/i }));
    const editingCard = screen.getByRole('article', { name: existingBookmark.title });
    await user.clear(within(editingCard).getByLabelText(/^title$/i));
    await user.type(within(editingCard).getByLabelText(/^title$/i), updatedBookmark.title);
    await user.clear(within(editingCard).getByLabelText(/^tags$/i));
    await user.type(within(editingCard).getByLabelText(/^tags$/i), 'updated, reference');
    await user.click(screen.getByRole('button', { name: /save changes/i }));

    const updatedCard = await screen.findByRole('article', { name: updatedBookmark.title });
    expect(within(updatedCard).getByRole('heading', { name: updatedBookmark.title })).toBeInTheDocument();
    expect(within(updatedCard).getByText('updated')).toBeInTheDocument();
    expect(within(updatedCard).getByText('reference')).toBeInTheDocument();
    expect(fetch).toHaveBeenLastCalledWith(
      `/api/bookmarks/${existingBookmark.id}`,
      expect.objectContaining({ method: 'PATCH' })
    );
  });

  it('deletes only after explicit confirmation and removes the card', async () => {
    const user = await renderUnlocked();

    const card = screen.getByRole('article', { name: existingBookmark.title });
    await user.click(within(card).getByRole('button', { name: /^delete$/i }));

    expect(screen.getByText(existingBookmark.title)).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledTimes(1);

    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse({ data: { deleted: true } }));
    await user.click(screen.getByRole('button', { name: /confirm delete/i }));

    expect(await screen.findByText(/no bookmarks yet/i)).toBeInTheDocument();
    expect(screen.queryByText(existingBookmark.title)).not.toBeInTheDocument();
    expect(fetch).toHaveBeenLastCalledWith(
      `/api/bookmarks/${existingBookmark.id}`,
      expect.objectContaining({ method: 'DELETE' })
    );
  });
});
