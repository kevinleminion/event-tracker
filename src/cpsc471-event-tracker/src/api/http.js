// Shared helpers for everything in api/.
//
// USE_MOCK is true by default, so the app runs on fake data with no server.
// To talk to the Spring backend instead, create a file called .env.local
// next to package.json containing:   VITE_USE_MOCK=false
// and restart `npm run dev`.

export const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false';

// Pretend to be a network call (mock mode only).
export const delay = (value, ms = 150) =>
  new Promise((resolve) => setTimeout(() => resolve(value), ms));

// One place that talks to Spring.
// - credentials: 'include' sends the login session cookie.
// - A non-2xx answer throws an Error whose message is the server's
//   {"message": "..."} text, so the UI can show it as-is.
export async function request(path, { method = 'GET', body } = {}) {
  const res = await fetch(path, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    credentials: 'include',
    body: body ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  const data = text ? JSON.parse(text) : null;

  if (!res.ok) {
    throw new Error(data?.message ?? `Request failed (${res.status})`);
  }
  return data;
}
