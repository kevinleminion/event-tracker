// Login, register, logout, and "who am I" (restores the session on page load).
// Mock accounts: 30000010 (attendee), 30000001 (attendee + organizer),
// 30000002 (organizer). Password for all: pass

import { users, organizers } from '../mock/data.js';
import { session } from '../mock/session.js';
import { USE_MOCK, request, delay } from './http.js';

export const getCurrentUser = () =>
  USE_MOCK ? delay(session.user) : request('/api/auth/me').catch(() => null);

export const login = (ucid, password) =>
  USE_MOCK
    ? mockLogin(ucid, password)
    : request('/api/auth/login', { method: 'POST', body: { ucid, password } });

// details: { ucid, firstName, lastName, email, phone, password, isOrganizer, organization }
export const register = (details) =>
  USE_MOCK ? mockRegister(details) : request('/api/auth/register', { method: 'POST', body: details });

export const logout = () =>
  USE_MOCK ? mockLogout() : request('/api/auth/logout', { method: 'POST' });

// ---- mock implementation ----
// Never hand the password back to the UI.
const withoutPassword = ({ password, ...rest }) => rest;

async function mockLogin(ucid, password) {
  const found = users.find((u) => u.ucid === ucid && u.password === password);
  if (!found) throw new Error('Invalid UCID or password.');
  session.user = withoutPassword(found);
  return delay({ ...session.user });
}

async function mockRegister(details) {
  if (users.some((u) => u.ucid === details.ucid)) {
    throw new Error('That UCID already has an account.');
  }
  const created = {
    ucid: details.ucid,
    name: `${details.firstName} ${details.lastName}`.trim(),
    email: details.email,
    phone: details.phone,
    password: details.password,
    // Roles overlap: everyone is an attendee, and some are organizers too.
    roles: details.isOrganizer ? ['attendee', 'organizer'] : ['attendee'],
  };
  users.push(created);
  if (details.isOrganizer) {
    organizers.push({ ucid: created.ucid, organization: details.organization, isOfficial: false });
  }
  session.user = withoutPassword(created);
  return delay({ ...session.user });
}

async function mockLogout() {
  session.user = null;
  return delay(null, 50);
}
