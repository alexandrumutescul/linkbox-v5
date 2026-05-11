interface TagEditorProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

export function parseTags(value: string): string[] {
  const seen = new Set<string>();

  return value
    .split(',')
    .map((tag) => tag.trim().toLowerCase())
    .filter((tag) => {
      if (!tag || seen.has(tag)) {
        return false;
      }

      seen.add(tag);
      return true;
    });
}

export function formatTags(tags: string[]): string {
  return tags.join(', ');
}

export function TagEditor({ id, value, onChange, disabled }: TagEditorProps) {
  const parsedTags = parseTags(value);

  return (
    <div className="tag-editor">
      <input
        id={id}
        name="tags"
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="docs, research, reading"
        disabled={disabled}
      />
      {parsedTags.length > 0 ? (
        <ul className="tag-preview" aria-label="Parsed tags">
          {parsedTags.map((tag) => (
            <li key={tag}>{tag}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
