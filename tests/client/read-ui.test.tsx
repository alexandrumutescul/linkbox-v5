import '@testing-library/jest-dom/vitest';
import { act, cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../src/client/App';
import type { Bookmark } from '../../src/client/api/client';

const bookmarks: Bookmark[] = [
  {
    id: 1,
    title: 'GitHub Repository',
    url: 'https://github.com/example/linkbox',
    description: 'Source code for Linkbox',
    tags: ['code', 'docs'],
    createdAt: '2024-01-01T10:00:00.000Z',
    updatedAt: '2024-01-02T11:30:00.000Z'
  },
  {
    id: 2,
    title: 'SQLite Notes',
    url: 'https://sqlite.org/docs.html',
    description: 'Database documentation',
    tags: ['database', 'docs'],
    createdAt: '2024-01-03T10:00:00.000Z',
    updatedAt: '2024-01-04T12:00:00.000Z'
  },
  {
    id: 3,
    title: 'CSS Tricks',
    url: 'https://css-tricks.com',
    description: 'Frontend layout articles',
    tags: ['frontend'],
    createdAt: '2024-01-05T10:00:00.000Z',
    updatedAt: '2024-01-06T13:00:00.000Z'
  }
];

function mockBookmarkResponse(data: Bookmark[] = bookmarks) {
  vi.mocked(fetch).mockResolvedValueOnce(
    new Response(JSON.stringify({ data }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    })
  );
}

function mockErrorResponse(status: number, message: string) {
  vi.mocked(fetch).mockResolvedValueOnce(
    new Response(JSON.stringify({ error: { code: status === 401 ? 'UNAUTHORIZED' : 'INTERNAL_ERROR', message } }), {
      status,
      headers: { 'Content-Type': 'application/json' }
    })
  );
}

async function unlock(token = 'secret-token') {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText(/personal api token/i), token);
  await user.click(screen.getByRole('button', { name: /unlock bookmarks/i }));
  return user;
}

describe('read UI', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it('asks for a token, persists it, and uses the persisted token on later visits', async () => {
    mockBookmarkResponse();
    render(<App />);

    expect(screen.getByRole('heading', { name: /enter your linkbox token/i })).toBeInTheDocument();
    await unlock('saved-token');

    await screen.findByText('GitHub Repository');
    expect(localStorage.getItem('linkbox.personalApiToken')).toBe('saved-token');
    expect(fetch).toHaveBeenCalledWith(
      '/api/bookmarks',
      expect.objectContaining({ headers: expect.objectContaining({ Authorization: 'Bearer saved-token' }) })
    );

    vi.mocked(fetch).mockClear();
    mockBookmarkResponse();
    render(<App />);

    expect(screen.queryByRole('heading', { name: /enter your linkbox token/i })).not.toBeInTheDocument();
    await screen.findAllByText('GitHub Repository');
    expect(fetch).toHaveBeenCalledWith(
      '/api/bookmarks',
      expect.objectContaining({ headers: expect.objectContaining({ Authorization: 'Bearer saved-token' }) })
    );
  });

  it('renders bookmark cards with title, URL, description, tags, and updated time', async () => {
    mockBookmarkResponse();
    render(<App />);

    await unlock();

    const card = (await screen.findByRole('link', { name: 'GitHub Repository' })).closest('article');
    expect(card).not.toBeNull();
    const scopedCard = within(card as HTMLElement);
    expect(scopedCard.getByText('https://github.com/example/linkbox')).toBeInTheDocument();
    expect(scopedCard.getByText('Source code for Linkbox')).toBeInTheDocument();
    expect(scopedCard.getByText('code')).toBeInTheDocument();
    expect(scopedCard.getByText('docs')).toBeInTheDocument();
    expect(scopedCard.getByText(/updated/i)).toBeInTheDocument();
  });

  it('updates visible bookmarks when searching and filtering by tag', async () => {
    mockBookmarkResponse();
    render(<App />);
    const user = await unlock();
    await screen.findByText('GitHub Repository');

    await user.type(screen.getByLabelText(/search bookmarks/i), 'sqlite');
    expect(screen.getByText('SQLite Notes')).toBeInTheDocument();
    expect(screen.queryByText('GitHub Repository')).not.toBeInTheDocument();

    await user.clear(screen.getByLabelText(/search bookmarks/i));
    await user.click(screen.getByRole('button', { name: 'frontend' }));
    expect(screen.getByText('CSS Tricks')).toBeInTheDocument();
    expect(screen.queryByText('SQLite Notes')).not.toBeInTheDocument();
  });

  it('shows empty, no-results, and loading states', async () => {
    let resolveFetch: (response: Response) => void = () => undefined;
    vi.mocked(fetch).mockReturnValueOnce(new Promise<Response>((resolve) => {
      resolveFetch = resolve;
    }));

    render(<App />);
    await unlock();
    expect(screen.getByRole('status')).toHaveTextContent(/loading bookmarks/i);

    await act(async () => {
      resolveFetch(new Response(JSON.stringify({ data: [] }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
    });

    expect(await screen.findByText(/no bookmarks yet/i)).toBeInTheDocument();

    cleanup();
    vi.mocked(fetch).mockClear();
    localStorage.clear();
    mockBookmarkResponse();
    render(<App />);
    const user = await unlock('another-token');
    await screen.findByText('GitHub Repository');
    await user.type(screen.getByLabelText(/search bookmarks/i), 'does-not-exist');

    expect(screen.getByText(/no matching bookmarks/i)).toBeInTheDocument();
  });

  it('shows actionable unauthorized and server errors with recovery controls', async () => {
    mockErrorResponse(401, 'Invalid token');
    render(<App />);
    const user = await unlock('bad-token');

    expect(await screen.findByRole('alert')).toHaveTextContent(/invalid token/i);
    expect(screen.getAllByRole('button', { name: /replace token/i }).length).toBeGreaterThan(0);

    await user.click(screen.getAllByRole('button', { name: /replace token/i })[0]);
    expect(localStorage.getItem('linkbox.personalApiToken')).toBeNull();
    expect(screen.getByRole('heading', { name: /enter your linkbox token/i })).toBeInTheDocument();

    mockErrorResponse(500, 'Database unavailable');
    await unlock('good-token');
    expect(await screen.findByRole('alert')).toHaveTextContent(/database unavailable/i);

    mockBookmarkResponse([bookmarks[0]]);
    await user.click(screen.getByRole('button', { name: /try again/i }));
    expect(await screen.findByText('GitHub Repository')).toBeInTheDocument();
  });
});
