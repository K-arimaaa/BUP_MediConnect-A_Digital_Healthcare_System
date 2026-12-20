import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { api } from '../services/api';

describe('Frontend API Service Layer', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('includes Authorization header when token is stored in localStorage', async () => {
    localStorage.setItem('mc_token', 'test-jwt-token-123');

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ id: 'U001', name: 'Test User' }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const profile = await api.profile();

    expect(profile).toEqual({ id: 'U001', name: 'Test User' });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toContain('/api/auth/profile');
    expect(options.headers['Authorization']).toBe('Bearer test-jwt-token-123');
    expect(options.headers['Content-Type']).toBe('application/json');
  });

  it('sends correct payload on login', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ ok: true, token: 'mock-token', user: { email: 'user@bup.edu.bd' } }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const res = await api.login({ email: 'user@bup.edu.bd', password: 'password123' });

    expect(res.ok).toBe(true);
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toContain('/api/auth/login');
    expect(options.method).toBe('POST');
    expect(JSON.parse(options.body)).toEqual({
      email: 'user@bup.edu.bd',
      password: 'password123',
    });
  });

  it('throws descriptive error on HTTP failure', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ message: 'Invalid credentials provided' }),
    });
    vi.stubGlobal('fetch', fetchMock);

    await expect(api.login({ email: 'wrong@bup.edu.bd', password: 'bad' })).rejects.toThrow(
      'Invalid credentials provided'
    );
  });
});
