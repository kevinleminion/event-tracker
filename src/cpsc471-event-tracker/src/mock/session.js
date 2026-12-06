// Mock-mode memory of "the server": who is logged in, and each user's
// bookings and calendar. In real mode the database and the login session
// do this job, and this file is not used.

export const session = {
  user: null, // { ucid, name, roles }
  bookings: {}, // ucid -> [eventId, ...]
  calendars: {}, // ucid -> [eventId, ...]
  memberships: {}, // ucid -> [organization name, ...]
};
