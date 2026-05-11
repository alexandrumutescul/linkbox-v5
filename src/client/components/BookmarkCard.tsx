import type { Bookmark } from '../api/client';

interface BookmarkCardProps {
  bookmark: Bookmark;
}

function formatUpdatedTime(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

export function BookmarkCard({ bookmark }: BookmarkCardProps) {
  return (
    <article className="bookmark-card">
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
    </article>
  );
}
