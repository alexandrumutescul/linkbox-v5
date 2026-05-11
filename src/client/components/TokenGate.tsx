import { useState, type FormEvent, type ReactNode } from 'react';
import { tokenStore } from '../auth/tokenStore';

interface TokenGateProps {
  token: string | null;
  children: ReactNode;
  onTokenSaved: (token: string) => void;
}

export function TokenGate({ token, children, onTokenSaved }: TokenGateProps) {
  const [draftToken, setDraftToken] = useState('');
  const [validationMessage, setValidationMessage] = useState<string | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const savedToken = tokenStore.save(draftToken);

    if (!savedToken) {
      setValidationMessage('Enter your personal API token to continue.');
      return;
    }

    setDraftToken('');
    setValidationMessage(null);
    onTokenSaved(savedToken);
  }

  if (token) {
    return <>{children}</>;
  }

  return (
    <section className="auth-card" aria-labelledby="token-gate-title">
      <p className="eyebrow">Private bookmarks</p>
      <h1 id="token-gate-title">Enter your Linkbox token</h1>
      <p className="tagline">Your personal API token is stored in this browser and sent only to Linkbox.</p>
      <form className="token-form" onSubmit={handleSubmit}>
        <label htmlFor="api-token">Personal API token</label>
        <div className="token-row">
          <input
            id="api-token"
            name="api-token"
            type="password"
            autoComplete="current-password"
            value={draftToken}
            onChange={(event) => setDraftToken(event.target.value)}
            aria-describedby={validationMessage ? 'token-error' : undefined}
          />
          <button type="submit">Unlock bookmarks</button>
        </div>
        {validationMessage ? (
          <p id="token-error" className="error-message" role="alert">
            {validationMessage}
          </p>
        ) : null}
      </form>
    </section>
  );
}
