// FAKE DATA for building the UI before Spring/Oracle exist.
// Event objects are shaped like the result of a JOIN (Event + Organizer + Venue),
// using the same names as the ERD, so swapping in real endpoints later is easy.

// Dates are written as "N days from today", so the fake events are always upcoming
// no matter when you run the app. (Replace inDays(3) with '2026-12-06' for a fixed date.)
const inDays = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toLocaleDateString('en-CA'); // YYYY-MM-DD, in local time
};

export const venues = [
  { venueName: 'ICT 102', address: '2500 University Dr NW', capacity: 60 },
  { venueName: 'MacHall Ballroom', address: '2500 University Dr NW', capacity: 400 },
  { venueName: 'Science A 101', address: '2500 University Dr NW', capacity: 150 },
  { venueName: 'TFDL Event Room', address: '2500 University Dr NW', capacity: 80 },
  { venueName: 'Engineering Atrium', address: '2500 University Dr NW', capacity: 200 },
];

export const organizers = [
  { ucid: '30000001', organization: 'Computer Science Club', isOfficial: false },
  { ucid: '30000002', organization: 'Students’ Union', isOfficial: true },
];

// Passwords are plain text ONLY because this is mock data.
// The real system must store a hash.
export const users = [
  { ucid: '30000010', name: 'Sam Lee', password: 'pass', roles: ['attendee'] },
  { ucid: '30000001', name: 'Alex Chen', password: 'pass', roles: ['attendee', 'organizer'] },
  { ucid: '30000002', name: 'SU Events', password: 'pass', roles: ['organizer'] },
];

// maxAttendeeLimit always equals the venue's capacity (that is the rule in our design).
export const events = [
  {
    eventId: 1,
    eventName: 'Hackathon Kickoff',
    eventDescription: 'Meet your team, pick a challenge and start building.',
    venueName: 'ICT 102',
    organizerUcid: '30000001',
    organization: 'Computer Science Club',
    isOfficial: false,
    dates: [{ calendarDate: inDays(3), startTime: '18:00', endTime: '20:00' }],
    tags: ['tech', 'food'],
    fee: 0,
    restriction: 'UofC students only',
    maxAttendeeLimit: 60,
    numberOfAttendees: 42,
  },
  {
    eventId: 2,
    eventName: 'Winter Welcome Fair',
    eventDescription: 'Booths from clubs and services across campus.',
    venueName: 'MacHall Ballroom',
    organizerUcid: '30000002',
    organization: 'Students’ Union',
    isOfficial: true,
    dates: [
      { calendarDate: inDays(5), startTime: '10:00', endTime: '15:00' },
      { calendarDate: inDays(6), startTime: '10:00', endTime: '15:00' },
    ],
    tags: ['social', 'free'],
    fee: 0,
    restriction: null,
    maxAttendeeLimit: 400,
    numberOfAttendees: 120,
  },
  {
    eventId: 3,
    eventName: 'Study Jam: Databases',
    eventDescription: 'Bring your ER diagrams. Snacks provided.',
    venueName: 'Science A 101',
    organizerUcid: '30000001',
    organization: 'Computer Science Club',
    isOfficial: false,
    dates: [{ calendarDate: inDays(2), startTime: '13:00', endTime: '16:00' }],
    tags: ['tech', 'study', 'food'],
    fee: 5,
    restriction: null,
    maxAttendeeLimit: 150,
    numberOfAttendees: 150,
  },
  {
    eventId: 4,
    eventName: 'Board Game Night',
    eventDescription: 'Casual games, all skill levels.',
    venueName: 'ICT 102',
    organizerUcid: '30000001',
    organization: 'Computer Science Club',
    isOfficial: false,
    dates: [{ calendarDate: inDays(8), startTime: '19:00', endTime: '22:00' }],
    tags: ['social', 'games'],
    fee: 0,
    restriction: '18+',
    maxAttendeeLimit: 60,
    numberOfAttendees: 12,
  },
  {
    eventId: 5,
    eventName: 'Career Panel',
    eventDescription: 'Alumni talk about getting started in tech.',
    venueName: 'MacHall Ballroom',
    organizerUcid: '30000002',
    organization: 'Students’ Union',
    isOfficial: true,
    dates: [{ calendarDate: inDays(10), startTime: '17:30', endTime: '19:00' }],
    tags: ['tech', 'career'],
    fee: 0,
    restriction: null,
    maxAttendeeLimit: 400,
    numberOfAttendees: 88,
  },
  {
    eventId: 6,
    eventName: 'Intro to Python Workshop',
    eventDescription: 'Two hands-on sessions for complete beginners. Bring a laptop.',
    venueName: 'TFDL Event Room',
    organizerUcid: '30000001',
    organization: 'Computer Science Club',
    isOfficial: false,
    dates: [
      { calendarDate: inDays(4), startTime: '14:00', endTime: '16:00' },
      { calendarDate: inDays(11), startTime: '14:00', endTime: '16:00' },
    ],
    tags: ['tech', 'study', 'free'],
    fee: 0,
    restriction: 'UofC students only',
    maxAttendeeLimit: 80,
    numberOfAttendees: 31,
  },
  {
    eventId: 7,
    eventName: 'Winter Formal',
    eventDescription: 'Dress up, dance and enjoy a late-night snack bar.',
    venueName: 'Engineering Atrium',
    organizerUcid: '30000002',
    organization: 'Students’ Union',
    isOfficial: true,
    dates: [{ calendarDate: inDays(14), startTime: '20:00', endTime: '23:00' }],
    tags: ['social', 'food'],
    fee: 20,
    restriction: '18+',
    maxAttendeeLimit: 200,
    numberOfAttendees: 176,
  },
  {
    eventId: 8,
    eventName: 'Resume Clinic',
    eventDescription: 'Drop in for a one-on-one resume review with career advisors.',
    venueName: 'TFDL Event Room',
    organizerUcid: '30000002',
    organization: 'Students’ Union',
    isOfficial: true,
    dates: [{ calendarDate: inDays(7), startTime: '12:00', endTime: '14:00' }],
    tags: ['career', 'study', 'free'],
    fee: 0,
    restriction: null,
    maxAttendeeLimit: 80,
    numberOfAttendees: 25,
  },
  {
    eventId: 9,
    eventName: 'Smash Bros Tournament',
    eventDescription: 'Bracket-style tournament. Controllers provided.',
    venueName: 'ICT 102',
    organizerUcid: '30000001',
    organization: 'Computer Science Club',
    isOfficial: false,
    dates: [{ calendarDate: inDays(9), startTime: '18:00', endTime: '22:00' }],
    tags: ['games', 'social'],
    fee: 5,
    restriction: null,
    maxAttendeeLimit: 60,
    numberOfAttendees: 37,
  },
  {
    eventId: 10,
    eventName: 'Hot Chocolate Social',
    eventDescription: 'Warm up between classes. Free hot chocolate while it lasts.',
    venueName: 'Engineering Atrium',
    organizerUcid: '30000002',
    organization: 'Students’ Union',
    isOfficial: true,
    dates: [
      { calendarDate: inDays(3), startTime: '11:00', endTime: '13:00' },
      { calendarDate: inDays(4), startTime: '11:00', endTime: '13:00' },
    ],
    tags: ['social', 'food', 'free'],
    fee: 0,
    restriction: null,
    maxAttendeeLimit: 200,
    numberOfAttendees: 64,
  },
  {
    eventId: 11,
    eventName: 'Tech Career Fair',
    eventDescription: 'Meet employers hiring for co-op and full-time roles.',
    venueName: 'MacHall Ballroom',
    organizerUcid: '30000002',
    organization: 'Students’ Union',
    isOfficial: true,
    dates: [{ calendarDate: inDays(21), startTime: '10:00', endTime: '16:00' }],
    tags: ['career', 'tech'],
    fee: 0,
    restriction: 'UofC students only',
    maxAttendeeLimit: 400,
    numberOfAttendees: 210,
  },
  {
    eventId: 12,
    eventName: 'Study Session: Algorithms',
    eventDescription: 'Group problem solving ahead of the final exam.',
    venueName: 'Science A 101',
    organizerUcid: '30000001',
    organization: 'Computer Science Club',
    isOfficial: false,
    dates: [{ calendarDate: inDays(6), startTime: '15:00', endTime: '18:00' }],
    tags: ['study', 'tech'],
    fee: 0,
    restriction: null,
    maxAttendeeLimit: 150,
    numberOfAttendees: 58,
  },
];

// All keywords (tags). Starts as the tags already in use; organizers can add more.
export const keywords = [...new Set(events.flatMap((e) => e.tags))].sort();

// Organizations people can join (the Organization table in Oracle).
// Starts with the organizers' organizations plus a few more to choose from.
export const organizations = [
  ...new Set([
    ...organizers.map((o) => o.organization),
    'Entrepreneurship Club',
    'Outdoors Club',
    'Photography Club',
  ]),
].sort();
