const dotenv = require('dotenv');

dotenv.config({ quiet: true });

const API_URL = process.env.API_URL || `http://localhost:${process.env.PORT}/api`;

const callApi = async (path, { method = 'GET', token, body, headers } = {}) => {
  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      ...(body && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
      ...headers,
    },
    body: body && JSON.stringify(body),
  });
  const data = response.status === 204 ? null : await response.json();

  if (!response.ok) {
    throw Object.assign(new Error(data.error.message), { code: data.error.code });
  }

  return data;
};

const wait = (milliseconds) => new Promise((resolve) => { setTimeout(resolve, milliseconds); });

module.exports = { callApi, wait };
