// A small wrapper around fetch. The access token lives only in memory; the refresh
// token is an httpOnly cookie that this code can never read.
let accessToken = null;
let onSession = () => {};
let pendingRefresh = null;

export class ApiError extends Error {
  constructor(message, status, fields) {
    super(message);
    this.status = status;
    this.fields = fields || {};
  }
}

export const subscribeSession = (listener) => {
  onSession = listener;
};

async function send(path, { method = 'GET', body, signal } = {}) {
  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      signal,
      credentials: 'same-origin',
      headers: {
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...(accessToken && { Authorization: `Bearer ${accessToken}` }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ApiError('Cannot reach the server. Check your connection and try again.', 0);
  }
  const data = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) {
    const message = data?.message || 'The server did not respond. Check that the API is running.';
    throw new ApiError(message, response.status, data?.fields);
  }
  return data;
}

function applySession(data) {
  accessToken = data?.accessToken || null;
  onSession(data?.user || null);
}

// Refresh tokens work once, so only one refresh may run at a time, across all tabs.
const withLock = (task) => (navigator.locks ? navigator.locks.request('devqna-session', task) : task());

export function refreshSession() {
  pendingRefresh ??= withLock(async () => {
    try {
      applySession(await send('/auth/refresh', { method: 'POST' }));
    } catch (error) {
      if (error.status === 401) applySession(null);
      else throw error;
    }
  }).finally(() => {
    pendingRefresh = null;
  });
  return pendingRefresh;
}

export async function api(path, options) {
  const sentToken = accessToken;
  try {
    return await send(path, options);
  } catch (error) {
    if (error.status !== 401 || !sentToken) throw error;
    // The access token probably expired: get a new one and retry once.
    if (accessToken === sentToken) await refreshSession();
    return send(path, options);
  }
}

export async function authenticate(path, body) {
  await withLock(async () => applySession(await send(path, { method: 'POST', body })));
}

export async function endSession() {
  await withLock(async () => {
    await send('/auth/logout', { method: 'POST' });
    applySession(null);
  });
}
