export interface AppMetadata {
  name: 'Linkbox';
  version: string;
  description: string;
}

export interface HealthCheckResponse {
  status: 'healthy';
  service: AppMetadata['name'];
  timestamp: string;
}

export const appMetadata: AppMetadata = {
  name: 'Linkbox',
  version: '0.1.0',
  description: 'A focused home for saved bookmarks.'
};
