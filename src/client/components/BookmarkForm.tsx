import { useState, type FormEvent } from 'react';
import type { Bookmark, CreateBookmarkInput } from '../api/client';
import { FormError } from './FormError';
import { formatTags, parseTags, TagEditor } from './TagEditor';

export type BookmarkFormValues = CreateBookmarkInput;

interface BookmarkFormProps {
  bookmark?: Bookmark;
  onSubmit: (values: BookmarkFormValues) => Promise<void> | void;
  onCancel?: () => void;
  submitLabel?: string;
  disabled?: boolean;
  error?: string | null;
}

interface ValidationErrors {
  url?: string;
}

function defaultTitle(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function validate(url: string): ValidationErrors {
  if (!url.trim()) {
    return { url: 'Enter a URL before saving.' };
  }

  if (!isValidHttpUrl(url.trim())) {
    return { url: 'Enter a valid HTTP or HTTPS URL.' };
  }

  return {};
}

export function BookmarkForm({ bookmark, onSubmit, onCancel, submitLabel = 'Save bookmark', disabled = false, error }: BookmarkFormProps) {
  const [url, setUrl] = useState(bookmark?.url ?? '');
  const [title, setTitle] = useState(bookmark?.title ?? '');
  const [description, setDescription] = useState(bookmark?.description ?? '');
  const [tags, setTags] = useState(formatTags(bookmark?.tags ?? []));
  const [validationErrors, setValidationErrors] = useState<ValidationErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextValidationErrors = validate(url);
    setValidationErrors(nextValidationErrors);
    setSubmitError(null);

    if (Object.keys(nextValidationErrors).length > 0) {
      return;
    }

    const normalizedUrl = url.trim();

    try {
      await onSubmit({
        url: normalizedUrl,
        title: title.trim() || defaultTitle(normalizedUrl),
        description: description.trim(),
        tags: parseTags(tags)
      });

      if (!bookmark) {
        setUrl('');
        setTitle('');
        setDescription('');
        setTags('');
      }
    } catch (caughtError) {
      setSubmitError(caughtError instanceof Error ? caughtError.message : 'Linkbox could not save the bookmark. Please try again.');
    }
  }

  const urlErrorId = validationErrors.url ? `${bookmark ? `edit-${bookmark.id}` : 'new'}-url-error` : undefined;
  const apiError = submitError ?? error;

  return (
    <form className="bookmark-form" onSubmit={handleSubmit} noValidate>
      <div className="form-field">
        <label htmlFor={bookmark ? `edit-url-${bookmark.id}` : 'bookmark-url'}>URL</label>
        <input
          id={bookmark ? `edit-url-${bookmark.id}` : 'bookmark-url'}
          name="url"
          type="url"
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          aria-invalid={validationErrors.url ? 'true' : undefined}
          aria-describedby={urlErrorId}
          disabled={disabled}
        />
        <FormError id={urlErrorId} message={validationErrors.url} />
      </div>
      <div className="form-field">
        <label htmlFor={bookmark ? `edit-title-${bookmark.id}` : 'bookmark-title'}>Title</label>
        <input
          id={bookmark ? `edit-title-${bookmark.id}` : 'bookmark-title'}
          name="title"
          type="text"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          disabled={disabled}
        />
      </div>
      <div className="form-field">
        <label htmlFor={bookmark ? `edit-description-${bookmark.id}` : 'bookmark-description'}>Description</label>
        <textarea
          id={bookmark ? `edit-description-${bookmark.id}` : 'bookmark-description'}
          name="description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          disabled={disabled}
        />
      </div>
      <div className="form-field">
        <label htmlFor={bookmark ? `edit-tags-${bookmark.id}` : 'bookmark-tags'}>Tags</label>
        <TagEditor id={bookmark ? `edit-tags-${bookmark.id}` : 'bookmark-tags'} value={tags} onChange={setTags} disabled={disabled} />
      </div>
      <FormError message={apiError} />
      <div className="form-actions">
        <button type="submit" disabled={disabled}>
          {disabled ? 'Saving…' : submitLabel}
        </button>
        {onCancel ? (
          <button type="button" className="button-secondary" onClick={onCancel} disabled={disabled}>
            Cancel
          </button>
        ) : null}
      </div>
    </form>
  );
}
