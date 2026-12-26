import useAuthStore from '../stores/auth.store';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';
const CONNECTION_MESSAGE = 'Could not reach the server. Check your connection and try again.';

const callApi = async (path, { method = 'GET', body, headers } = {}) => {
  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        ...getAuthHeaders(),
        ...(body && { 'Content-Type': 'application/json' }),
        ...headers,
      },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new Error(CONNECTION_MESSAGE);
  }

  if (!response.ok) {
    throw await createApiError(response);
  }

  return response.status === 204 ? null : response.json();
};

const getAuthHeaders = () => {
  const { token } = useAuthStore.getState();
  return token ? { Authorization: `Bearer ${token}` } : {};
};

// Turns the backend error format into an error with a code and the field it belongs to.
const createApiError = async (response) => {
  const data = await response.json().catch(() => null);
  const { code, field, message = 'Something went wrong.' } = data?.error ?? {};

  if (code === 'UNAUTHORIZED') {
    useAuthStore.getState().logOut();
  }

  return Object.assign(new Error(message), { code, field });
};

export { API_URL, callApi, createApiError, getAuthHeaders };
