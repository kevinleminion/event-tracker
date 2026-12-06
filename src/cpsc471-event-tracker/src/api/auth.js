// Login, register, logout, and "who am I" (restores the session on page load).
// Mock accounts: 30000010 (attendee), 30000001 (attendee + organizer),
// 30000002 (organizer). Password for all: pass

import { users, organizers, organizations } from '../mock/data.js';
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

// Turns a logged-in attendee into an organizer too. Returns the updated user (with the new role).
export const becomeOrganizer = (organization) =>
  USE_MOCK
    ? mockBecomeOrganizer(organization)
    : request('/api/auth/become-organizer', { method: 'POST', body: { organization } });

// ---- mock implementation ----
// A brand-new organization becomes something other people can join.
function ensureOrganization(name) {
  if (!organizations.includes(name)) {
    organizations.push(name);
    organizations.sort();
  }
}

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
    const organization = details.organization.trim();
    organizers.push({ ucid: created.ucid, organization, isOfficial: false });
    ensureOrganization(organization);
  }
  session.user = withoutPassword(created);
  return delay({ ...session.user });
}

async function mockLogout() {
  session.user = null;
  return delay(null, 50);
}

async function mockBecomeOrganizer(organization) {
  const user = session.user;
  if (!user) throw new Error('Please log in first.');
  if (user.roles.includes('organizer')) throw new Error('You are already an organizer.');
  if (!organization?.trim()) throw new Error('Please enter your organization.');

  organizers.push({ ucid: user.ucid, organization: organization.trim(), isOfficial: false });
  ensureOrganization(organization.trim());
  const stored = users.find((u) => u.ucid === user.ucid);
  if (stored) stored.roles = [...stored.roles, 'organizer'];
  session.user = { ...user, roles: [...user.roles, 'organizer'] };
  return delay({ ...session.user });
}
