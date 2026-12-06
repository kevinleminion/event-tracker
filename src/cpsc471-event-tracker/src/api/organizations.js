// Organizations, and which ones the logged-in user has joined (membership only).
// Names are plain text, like keywords. The server refuses bad requests with an Error
// whose message the UI shows: not logged in, unknown organization, already a member...

import { organizations } from '../mock/data.js';
import { session } from '../mock/session.js';
import { USE_MOCK, request, delay } from './http.js';

// Returns an array of every organization's name.
export const getOrganizations = () =>
  USE_MOCK ? delay([...organizations].sort()) : request('/api/organizations');

// Returns an array of the names this user has joined.
export const getMyOrganizations = () =>
  USE_MOCK
    ? delay([...(session.memberships[session.user?.ucid] ?? [])])
    : request('/api/organizations/mine');

export const joinOrganization = (organizationName) =>
  USE_MOCK
    ? mockJoin(organizationName)
    : request('/api/organizations/join', { method: 'POST', body: { organizationName } });

export const leaveOrganization = (organizationName) =>
  USE_MOCK
    ? mockLeave(organizationName)
    : request('/api/organizations/leave', { method: 'POST', body: { organizationName } });

// ---- mock implementation ----
async function mockJoin(name) {
  const user = session.user;
  if (!user) throw new Error('Please log in first.');
  if (!organizations.includes(name)) throw new Error('That organization does not exist.');

  const mine = session.memberships[user.ucid] ?? [];
  if (mine.includes(name)) throw new Error(`You are already a member of ${name}.`);

  session.memberships[user.ucid] = [...mine, name];
  return delay(null);
}

async function mockLeave(name) {
  const user = session.user;
  if (!user) throw new Error('Please log in first.');

  const mine = session.memberships[user.ucid] ?? [];
  if (!mine.includes(name)) throw new Error(`You are not a member of ${name}.`);

  session.memberships[user.ucid] = mine.filter((n) => n !== name);
  return delay(null);
}
