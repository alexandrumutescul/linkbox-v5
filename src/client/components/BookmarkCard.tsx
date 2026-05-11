import { useState } from 'react';
import type { Bookmark } from '../api/client';
import { BookmarkForm, type BookmarkFormValues } from './BookmarkForm';
import { FormError } from './FormError';

interface BookmarkCardProps {
  bookmark: Bookmark;
  disabled?: boolean;
  onUpdate?: (values: BookmarkFormValues) => Promise<void> | void;
  onDelete?: () => Promise<void> | void;
}

function formatUpdatedTime(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

export function BookmarkCard({ bookmark, disabled = false, onUpdate, onDelete }: BookmarkCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  async function handleUpdate(values: BookmarkFormValues) {
    if (!onUpdate) {
      return;
    }

    setActionError(null);

    try {
      await onUpdate(values);
      setIsEditing(false);
    } catch (caughtError) {
      setActionError(caughtError instanceof Error ? caughtError.message : 'Linkbox could not update the bookmark. Please try again.');
      throw caughtError;
    }
  }

  async function handleDelete() {
    if (!onDelete) {
      return;
    }

    setActionError(null);

    try {
      await onDelete();
      setIsConfirmingDelete(false);
    } catch (caughtError) {
      setActionError(caughtError instanceof Error ? caughtError.message : 'Linkbox could not delete the bookmark. Please try again.');
    }
  }

  if (isEditing) {
    return (
      <article className="bookmark-card bookmark-card--editing" aria-label={bookmark.title}>
        <div className="bookmark-card__header">
          <h2>Edit bookmark</h2>
          <time dateTime={bookmark.updatedAt}>Updated {formatUpdatedTime(bookmark.updatedAt)}</time>
        </div>
        <BookmarkForm
          bookmark={bookmark}
          onSubmit={handleUpdate}
          onCancel={() => {
            setActionError(null);
            setIsEditing(false);
          }}
          submitLabel="Save changes"
          disabled={disabled}
          error={actionError}
        />
      </article>
    );
  }

  return (
    <article className="bookmark-card" aria-label={bookmark.title}>
      <div className="bookmark-card__header">
        <h2>
          <a href={bookmark.url} target="_blank" rel="noreferrer">
            {bookmark.title}
          </a>
        </h2>
        <time dateTime={bookmark.updatedAt}>Updated {formatUpdatedTime(bookmark.updatedAt)}</time>
      </div>
      <a className="bookmark-url" href={bookmark.url} target="_blank" rel="noreferrer">
        {bookmark.url}
      </a>
      {bookmark.description ? <p className="bookmark-description">{bookmark.description}</p> : null}
      {bookmark.tags.length > 0 ? (
        <ul className="bookmark-tags" aria-label={`Tags for ${bookmark.title}`}>
          {bookmark.tags.map((tag) => (
            <li key={tag}>{tag}</li>
          ))}
        </ul>
      ) : null}
      <FormError message={actionError} />
      {isConfirmingDelete ? (
        <div className="delete-confirm" role="group" aria-label={`Confirm deletion of ${bookmark.title}`}>
          <p>Delete this bookmark?</p>
          <div className="form-actions">
            <button type="button" className="danger-button" onClick={handleDelete} disabled={disabled || !onDelete}>
              Confirm delete
            </button>
            <button type="button" className="button-secondary" onClick={() => setIsConfirmingDelete(false)} disabled={disabled}>
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="form-actions bookmark-card__actions">
          <button type="button" onClick={() => setIsEditing(true)} disabled={disabled || !onUpdate}>
            Edit
          </button>
          <button type="button" className="danger-button" onClick={() => setIsConfirmingDelete(true)} disabled={disabled || !onDelete}>
            Delete
          </button>
        </div>
      )}
    </article>
  );
}
