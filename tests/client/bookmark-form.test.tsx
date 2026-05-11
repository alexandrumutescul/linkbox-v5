import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BookmarkForm } from '../../src/client/components/BookmarkForm';

function setup(onSubmit = vi.fn().mockResolvedValue(undefined)) {
  render(<BookmarkForm onSubmit={onSubmit} submitLabel="Add bookmark" />);
  return { user: userEvent.setup(), onSubmit };
}

describe('BookmarkForm', () => {
  afterEach(() => {
    cleanup();
  });

  it('prevents empty URL submission', async () => {
    const { user, onSubmit } = setup();

    await user.click(screen.getByRole('button', { name: /add bookmark/i }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent(/enter a url before saving/i);
  });

  it('prevents malformed or non-HTTP URL submission', async () => {
    const { user, onSubmit } = setup();

    await user.type(screen.getByLabelText(/^url$/i), 'ftp://example.com/file');
    await user.click(screen.getByRole('button', { name: /add bookmark/i }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent(/valid http or https url/i);
  });

  it('submits valid URL, title, description, and comma-separated tags', async () => {
    const { user, onSubmit } = setup();

    await user.type(screen.getByLabelText(/^url$/i), ' https://example.com/article ');
    await user.type(screen.getByLabelText(/^title$/i), ' Example Article ');
    await user.type(screen.getByLabelText(/^description$/i), ' Useful reference ');
    await user.type(screen.getByLabelText(/^tags$/i), 'Docs, Research, reading');
    await user.click(screen.getByRole('button', { name: /add bookmark/i }));

    expect(onSubmit).toHaveBeenCalledWith({
      url: 'https://example.com/article',
      title: 'Example Article',
      description: 'Useful reference',
      tags: ['docs', 'research', 'reading']
    });
  });

  it('previews and submits duplicate, trimmed tags as normalized unique values', async () => {
    const { user, onSubmit } = setup();

    await user.type(screen.getByLabelText(/^url$/i), 'https://example.com');
    await user.type(screen.getByLabelText(/^tags$/i), ' Docs, docs ,  Research, , RESEARCH , personal ');

    const preview = screen.getByRole('list', { name: /parsed tags/i });
    expect(within(preview).getAllByRole('listitem').map((item) => item.textContent)).toEqual(['docs', 'research', 'personal']);

    await user.click(screen.getByRole('button', { name: /add bookmark/i }));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        tags: ['docs', 'research', 'personal']
      })
    );
  });
});
