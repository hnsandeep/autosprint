/**
 * Custom fetch wrapper to support multi-user workspaces/profiles cleanly.
 * Automatically injects the active profile ID from localStorage.
 */
export async function apiFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const profileId = (typeof window !== 'undefined' && localStorage.getItem('autosprint_profile')) || 'default';
  
  // Create copies of request parameters to modify headers safely
  const options: RequestInit = { ...init };
  const headers = new Headers(options.headers || {});
  
  const url = typeof input === 'string' ? input : (input instanceof URL ? input.href : input.url);
  
  // Inject x-user-id for backend API requests
  if (url.startsWith('/api/') || url.includes('/api/')) {
    headers.set('x-user-id', profileId);
    options.headers = headers;
  }
  
  return fetch(input, options);
}
