const TOKEN_STORAGE_KEY = 'linkbox.personalApiToken';

function getStorage(): Storage | null {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function readToken(): string | null {
  const storage = getStorage();
  const token = storage?.getItem(TOKEN_STORAGE_KEY)?.trim();
  return token ? token : null;
}

export function saveToken(token: string): string {
  const normalizedToken = token.trim();

  if (!normalizedToken) {
    clearToken();
    return '';
  }

  getStorage()?.setItem(TOKEN_STORAGE_KEY, normalizedToken);
  return normalizedToken;
}

export function clearToken(): void {
  getStorage()?.removeItem(TOKEN_STORAGE_KEY);
}

export const tokenStore = {
  read: readToken,
  save: saveToken,
  clear: clearToken
};
