const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'
).replace(/\/$/, '');

export class ApiError extends Error {
  constructor(message, { status = 0, code = 'NETWORK_ERROR', details = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function request(path, options = {}) {
  const { method = 'GET', body, signal } = options;
  const headers = { Accept: 'application/json' };

  let serializedBody;
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    serializedBody = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: serializedBody,
      signal,
      cache: 'no-store',
    });
  } catch (err) {
    if (err.name === 'AbortError') {
      throw err;
    }
    throw new ApiError(
      'Unable to reach the ReturnDesk server. Check that the API is running and try again.',
      { status: 0, code: 'NETWORK_ERROR' }
    );
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const serverError = payload?.error;
    throw new ApiError(
      serverError?.message || `Request failed with status ${response.status}.`,
      {
        status: response.status,
        code: serverError?.code || 'REQUEST_FAILED',
        details: serverError?.details || null,
      }
    );
  }

  return payload;
}

export function fetchReturns(params = {}, signal) {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      searchParams.set(key, String(value));
    }
  });
  const qs = searchParams.toString();
  return request(`/api/v1/returns${qs ? `?${qs}` : ''}`, { signal });
}

export function fetchReturnById(id, signal) {
  return request(`/api/v1/returns/${encodeURIComponent(id)}`, { signal });
}

export function createReturn(payload) {
  return request('/api/v1/returns', { method: 'POST', body: payload });
}

export function updateReturn(id, payload) {
  return request(`/api/v1/returns/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: payload,
  });
}

export function transitionReturnStatus(id, payload) {
  return request(`/api/v1/returns/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: payload,
  });
}

export function removeReturn(id) {
  return request(`/api/v1/returns/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function addReturnNote(id, payload) {
  return request(`/api/v1/returns/${encodeURIComponent(id)}/notes`, {
    method: 'POST',
    body: payload,
  });
}