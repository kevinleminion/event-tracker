INSERT INTO attendee (UCID, firstName, lastName, accountPassword) VALUES
('30000010', 'Sam', 'Lee', 'pass');
INSERT INTO attendee (UCID, firstName, lastName, accountPassword) VALUES
('30000001', 'Alex', 'Chen', 'pass');
INSERT INTO attendee (UCID, firstName, lastName, accountPassword) VALUES
('30000002', 'Gabe', 'Doe', 'pass');

INSERT INTO attendee_calendar(UCID, fileName) VALUES 
('30000010', 'eventTracker1');
INSERT INTO attendee_calendar(UCID, fileName) VALUES 
('30000001', 'eventTracker1');
INSERT INTO attendee_calendar(UCID, fileName) VALUES 
('30000002', 'eventTracker1');

INSERT INTO organizer (UCID, firstName, lastName, accountPassword, organizationName, isOfficial) VALUES
('30000002', 'Gabe', 'Doe', 'pass', 'Students'' Union', 1);
INSERT INTO organizer (UCID, firstName, lastName, accountPassword, organizationName, isOfficial) VALUES
('30000001', 'Alex', 'Chen', 'pass', 'Computer Science Club', 0);

INSERT INTO organizer_calendar(UCID, fileName) VALUES 
('30000002', 'eventTracker1');
INSERT INTO organizer_calendar(UCID, fileName) VALUES 
('30000001', 'eventTracker1');

INSERT INTO venue VALUES
('ICT 102', '2500 University Dr NW', 60);
INSERT INTO venue VALUES
('MacHall Ballroom', '2500 University Dr NW', 400);
INSERT INTO venue VALUES
('Science A 101', '2500 University Dr NW', 150);

INSERT INTO event VALUES
('1', 'Hackathon Kickoff', 'Meet your team, pick a challenge and start building.', 'ICT 102');
INSERT INTO event VALUES
('2', 'Winter Welcome Fair', 'Booths from clubs and services across campus.', 'MacHall Ballroom');
INSERT INTO event VALUES
('3', 'Study Jam: Databases', 'Bring your ER diagrams. Snacks provided.', 'Science A 101');
INSERT INTO event VALUES
('4', 'Board Game Night', 'Casual games, all skill levels.', 'ICT 102');
INSERT INTO event VALUES
('5', 'Career Panel', 'Alumni talk about getting started in tech.', 'MacHall Ballroom');

INSERT INTO keyword (tag) VALUES ('career');
INSERT INTO keyword (tag) VALUES ('food');
INSERT INTO keyword (tag) VALUES ('free');
INSERT INTO keyword (tag) VALUES ('games');
INSERT INTO keyword (tag) VALUES ('social');
INSERT INTO keyword (tag) VALUES ('study');
INSERT INTO keyword (tag) VALUES ('tech');
INSERT INTO keyword (tag) VALUES ('$5');
INSERT INTO keyword (tag) VALUES ('UofC students only');
INSERT INTO keyword (tag) VALUES ('18+');

INSERT INTO attendee_restriction VALUES
('UofC students only', 'Must be a student of the University');
INSERT INTO attendee_restriction VALUES
('18+', 'Adults only; Must be 18 or older');

INSERT INTO attendance_fee VALUES
('free', 0);
INSERT INTO attendance_fee VALUES
('$5', 5);

INSERT INTO event_date VALUES
(TO_DATE('2026-11-20', 'YYYY-MM-DD'), TO_DATE('18:00', 'HH24:MI'), TO_DATE('20:00', 'HH24:MI'), '1');
INSERT INTO event_date VALUES
(TO_DATE('2026-11-24', 'YYYY-MM-DD'), TO_DATE('10:00', 'HH24:MI'), TO_DATE('15:00', 'HH24:MI'), '2');
INSERT INTO event_date VALUES
(TO_DATE('2026-11-25', 'YYYY-MM-DD'), TO_DATE('10:00', 'HH24:MI'), TO_DATE('15:00', 'HH24:MI'), '2');
INSERT INTO event_date VALUES
(TO_DATE('2026-11-22', 'YYYY-MM-DD'), TO_DATE('13:00', 'HH24:MI'), TO_DATE('16:00', 'HH24:MI'), '3');
INSERT INTO event_date VALUES
(TO_DATE('2026-11-27', 'YYYY-MM-DD'), TO_DATE('19:00', 'HH24:MI'), TO_DATE('22:00', 'HH24:MI'), '4');
INSERT INTO event_date VALUES
(TO_DATE('2026-12-02', 'YYYY-MM-DD'), TO_DATE('17:30', 'HH24:MI'), TO_DATE('19:00', 'HH24:MI'), '5');

INSERT INTO event_is_tagged_with VALUES ('1', 'tech');
INSERT INTO event_is_tagged_with VALUES ('1', 'food');
INSERT INTO event_is_tagged_with VALUES ('1', 'UofC students only');
INSERT INTO event_is_tagged_with VALUES ('1', 'free');
INSERT INTO event_is_tagged_with VALUES ('2', 'social');
INSERT INTO event_is_tagged_with VALUES ('2', 'free');
INSERT INTO event_is_tagged_with VALUES ('3', 'tech');
INSERT INTO event_is_tagged_with VALUES ('3', 'study');
INSERT INTO event_is_tagged_with VALUES ('3', 'food');
INSERT INTO event_is_tagged_with VALUES ('3', '$5');
INSERT INTO event_is_tagged_with VALUES ('4', 'social');
INSERT INTO event_is_tagged_with VALUES ('4', 'games');
INSERT INTO event_is_tagged_with VALUES ('4', '18+');
INSERT INTO event_is_tagged_with VALUES ('5', 'tech');
INSERT INTO event_is_tagged_with VALUES ('5', 'career');

INSERT INTO organizer_organizes_event VALUES
('30000001', '1');
INSERT INTO organizer_organizes_event VALUES
('30000002', '2');
INSERT INTO organizer_organizes_event VALUES
('30000001', '3');
INSERT INTO organizer_organizes_event VALUES
('30000001', '4');
INSERT INTO organizer_organizes_event VALUES
('30000002', '5');

INSERT INTO member_in_organization values
('30000001', 'Computer Science Club');
INSERT INTO member_in_organization values
('30000002', 'Students'' Union');

COMMIT;
