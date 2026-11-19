INSERT INTO attendee (UCID, firstName, lastName, accountPassword) VALUES
('31000001', 'Sam', 'Lee', 'pass'),
('30000001', 'Alex', 'Chen', 'pass'),
('30000002', 'Gabe', 'Doe', 'pass')
ON CONFLICT DO NOTHING;

INSERT INTO organizer (UCID, firstName, lastName, accountPassword, organizationName, isOfficial) VALUES
('30000002', 'Gabe', 'Doe', 'pass' 'Students\' Union', 1),
('30000001', 'Alex', 'Chen', 'pass', 'Computer Science Club', 0)
ON CONFLICT DO NOTHING;

INSERT INTO venue VALUES
('ICT 102', '2500 University Dr NW', 60,),
('MacHall Ballroom', '2500 University Dr NW', 400),
('Science A 101', '2500 University Dr NW', 150)
ON CONFLICT DO NOTHING;

INSERT INTO event VALUES
('1', 'Hackathon Kickoff', 'Meet your team, pick a challenge and start building.', 'ICT 102'),
('2', 'Winter Welcome Fair', 'Booths from clubs and services across campus.', 'MacHall Ballroom'),
('3', 'Study Jam: Databases', 'Bring your ER diagrams. Snacks provided.', 'Science A 101'),
('4', 'Board Game Night', 'Casual games, all skill levels.', 'ICT 102'),
('5', 'Career Panel', 'Alumni talk about getting started in tech.', 'MacHall Ballroom')
ON CONFLICT DO NOTHING;

INSERT INTO keyword (tag) VALUES
('career'),
('food'),
('free'),
('games'),
('social'),
('study'),
('tech'),
('free'),
('$5'),
('UofC students only'),
('18+')
ON CONFLICT DO NOTHING;

INSERT INTO attendee_restriction VALUES
('UofC students only', 'Must be a student of the University')
('18+', 'Adults only; Must be 18 or older')
ON CONFLICT DO NOTHING;

INSERT INTO attendance_fee VALUES
('free', 0),
('$5', 5)
ON CONFLICT DO NOTHING;

INSERT INTO event_date VALUES
('2026-11-20', '18:00', '20:00', '1'),
('2026-11-24', '10:00', '15:00', '2'),
('2026-11-25', '10:00', '15:00', '2'),
('2026-11-22', '13:00', '16:00', '3'),
('2026-11-27', '19:00', '22:00', '4'),
('2026-12-02', '17:30', '19:00', '5')
ON CONFLICT DO NOTHING;

INSERT INTO event_is_tagged_with VALUES
('1', 'tech'),
('1', 'food'),
('1', 'UofC students only')
('1', 'free')
('2', 'social'),
('2', 'free'),
('3', 'tech'),
('3', 'study'),
('3', 'food'),
('3', '$5'),
('4', 'social'),
('4', 'games'),
('4', '18+'),
('5', 'tech'),
('5', 'career')
ON CONFLICT DO NOTHING;

INSERT INTO organizer_organizes_event VALUES
('30000001', '1'),
('30000002', '2'),
('30000001', '3'),
('30000001', '4'),
('30000002', '5')
ON CONFLICT DO NOTHING;
