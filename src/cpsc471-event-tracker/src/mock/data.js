// FAKE DATA for building the UI before Spring/Oracle exist.
// Event objects are shaped like the result of a JOIN (Event + Organizer + Venue),
// using the same names as the ERD, so swapping in real endpoints later is easy.

export const venues = [
  { venueName: 'ICT 102', address: '2500 University Dr NW', capacity: 60 },
  { venueName: 'MacHall Ballroom', address: '2500 University Dr NW', capacity: 400 },
  { venueName: 'Science A 101', address: '2500 University Dr NW', capacity: 150 },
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

export const events = [
  {
    eventId: 1,
    eventName: 'Hackathon Kickoff',
    eventDescription: 'Meet your team, pick a challenge and start building.',
    venueName: 'ICT 102',
    organizerUcid: '30000001',
    organization: 'Computer Science Club',
    isOfficial: false,
    dates: [{ calendarDate: '2026-11-20', startTime: '18:00', endTime: '20:00' }],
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
      { calendarDate: '2026-11-24', startTime: '10:00', endTime: '15:00' },
      { calendarDate: '2026-11-25', startTime: '10:00', endTime: '15:00' },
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
    dates: [{ calendarDate: '2026-11-22', startTime: '13:00', endTime: '16:00' }],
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
    dates: [{ calendarDate: '2026-11-27', startTime: '19:00', endTime: '22:00' }],
    tags: ['social', 'games'],
    fee: 0,
    restriction: '18+',
    maxAttendeeLimit: 40,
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
    dates: [{ calendarDate: '2026-12-02', startTime: '17:30', endTime: '19:00' }],
    tags: ['tech', 'career'],
    fee: 0,
    restriction: null,
    maxAttendeeLimit: 300,
    numberOfAttendees: 88,
  },
  
];

export const keywords = [...new Set(events.flatMap((e) => e.tags))].sort();
