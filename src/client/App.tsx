import { appMetadata, type HealthCheckResponse } from '../shared/types';

const initialHealth: Pick<HealthCheckResponse, 'status' | 'service'> = {
  status: 'healthy',
  service: appMetadata.name
};

export function App() {
  return (
    <main className="app-shell" aria-labelledby="app-title">
      <section className="hero-card">
        <p className="eyebrow">Bookmark manager</p>
        <h1 id="app-title">Linkbox</h1>
        <p className="tagline">{appMetadata.description}</p>
        <div className="empty-state" role="status" aria-live="polite">
          <h2>Your bookmarks will live here.</h2>
          <p>Start with an empty, ready-to-fill Linkbox shell for saved links, notes, and quick retrieval.</p>
        </div>
        <p className="service-status">
          API status: <strong>{initialHealth.service}</strong> is {initialHealth.status}.
        </p>
      </section>
    </main>
  );
}
