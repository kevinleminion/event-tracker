-- CREATE DATABASE eventTracker;

CREATE TABLE attendee (
    UCID            VARCHAR2(8) NOT NULL,
    email           VARCHAR2(255),
    phoneNumber     VARCHAR2(15),
    accountPassword VARCHAR2(255),
    firstName       VARCHAR2(255),
    lastName        VARCHAR2(255),
    PRIMARY KEY (UCID)
);

CREATE TABLE organizer (
    UCID             VARCHAR2(8) NOT NULL,
    email            VARCHAR2(255),
    phoneNumber      VARCHAR2(15),
    accountPassword  VARCHAR2(255),
    organizationName VARCHAR2(255),
    isOfficial       NUMBER (1,0), /*1 is true, 0 false*/
    firstName        VARCHAR2(255),
    lastName         VARCHAR2(255),
    PRIMARY KEY (UCID)
);

CREATE TABLE venue (
    venueName VARCHAR2(255) NOT NULL,
    address   VARCHAR2(255),
    capacity  NUMBER(10),
    PRIMARY KEY (venueName)
);

CREATE TABLE event (
    eventID          VARCHAR2(255) NOT NULL,
    eventName        VARCHAR2(255),
    eventDescription VARCHAR2(255),
    venueName        VARCHAR2(255),
    PRIMARY KEY (eventID),
    FOREIGN KEY (venueName) REFERENCES venue (venueName)
);

CREATE TABLE keyword (
    tag VARCHAR2(255) NOT NULL,
	creationDate DATE,
    PRIMARY KEY (tag)
);

CREATE TABLE attendee_restriction (
    tag                 VARCHAR2(255) NOT NULL,
    attendeeRestriction VARCHAR2(255),
    PRIMARY KEY (tag),
    FOREIGN KEY (tag) REFERENCES keyword (tag)
);

CREATE TABLE attendance_fee (
    tag     VARCHAR2(255) NOT NULL,
    payment NUMBER(38, 2),
    PRIMARY KEY (tag),
    FOREIGN KEY (tag) REFERENCES keyword (tag)
);

CREATE TABLE event_date (
    calendarDate DATE NOT NULL,
    startTime    DATE NOT NULL,
    endTime      DATE NOT NULL,
    eventID      VARCHAR2(255) NOT NULL,
    -- UNIQUE(eventID), event can occur over multiple dates
    PRIMARY KEY (calendarDate, startTime, endTime, eventID),
    FOREIGN KEY (eventID) REFERENCES event (eventID)
        ON DELETE CASCADE
);

CREATE TABLE member_in_organization (
    UCID             VARCHAR2(8) NOT NULL,
    organizationName VARCHAR2(255),
    PRIMARY KEY (UCID),
    FOREIGN KEY (UCID) REFERENCES attendee (UCID)
);

CREATE TABLE attendee_calendar (
    UCID     VARCHAR2(8) NOT NULL,
    fileName VARCHAR2(255) NOT NULL,
    fileData VARCHAR2(255),
    PRIMARY KEY (UCID, fileName),
    FOREIGN KEY (UCID) REFERENCES attendee (UCID)
);

CREATE TABLE can_filter_by_organizer (
    attendeeUCID  VARCHAR2(8) NOT NULL,
    organizerUCID VARCHAR2(8) NOT NULL,
    PRIMARY KEY (attendeeUCID, organizerUCID),
    FOREIGN KEY (attendeeUCID) REFERENCES attendee (UCID),
    FOREIGN KEY (organizerUCID) REFERENCES organizer (UCID)
);

CREATE TABLE can_filter_by_venue (
    UCID      VARCHAR2(8) NOT NULL,
    venueName VARCHAR2(255) NOT NULL,
    PRIMARY KEY (UCID, venueName),
    FOREIGN KEY (UCID) REFERENCES attendee (UCID),
    FOREIGN KEY (venueName) REFERENCES venue (venueName)
);

CREATE TABLE can_filter_by_keyword (
    UCID VARCHAR2(8) NOT NULL,
    tag  VARCHAR2(255) NOT NULL,
    PRIMARY KEY (UCID, tag),
    FOREIGN KEY (UCID) REFERENCES attendee (UCID),
    FOREIGN KEY (tag) REFERENCES keyword (tag)
);

CREATE TABLE event_is_tagged_with (
    eventID VARCHAR2(255) NOT NULL,
    tag     VARCHAR2(255) NOT NULL,
    PRIMARY KEY (eventID, tag),
    FOREIGN KEY (tag) REFERENCES keyword (tag),
    FOREIGN KEY (eventID) REFERENCES event (eventID)
        ON DELETE CASCADE
);

CREATE TABLE can_filter_by_date (
    UCID         VARCHAR2(8) NOT NULL,
    calendarDate DATE NOT NULL,
    startTime    DATE,
    endTime      DATE,
    eventID      VARCHAR2(255) NOT NULL,
    PRIMARY KEY (UCID, calendarDate, startTime, endTime),
    FOREIGN KEY (UCID) REFERENCES attendee (UCID),
    FOREIGN KEY (calendarDate, startTime, endTime, eventID) REFERENCES event_date (calendarDate, startTime, endTime, eventID)
        ON DELETE CASCADE
);

CREATE TABLE attendee_can_book_event (
    UCID    VARCHAR2(8) NOT NULL,
    eventID VARCHAR2(255) NOT NULL,
    PRIMARY KEY (UCID, eventID),
    FOREIGN KEY (UCID) REFERENCES attendee (UCID)
        ON DELETE CASCADE, /*in case of potential implementation of account deletion*/
    FOREIGN KEY (eventID) REFERENCES event (eventID)
        ON DELETE CASCADE
);

CREATE TABLE attendee_calendar_can_keep_event (
    UCID    VARCHAR2(8) NOT NULL,
    eventID VARCHAR2(255) NOT NULL,
    fileName VARCHAR2(255) NOT NULL,
    PRIMARY KEY (UCID, fileName, eventID),
    FOREIGN KEY (UCID) REFERENCES attendee (UCID),
    FOREIGN KEY (UCID, fileName) REFERENCES attendee_calendar (UCID, fileName),
    FOREIGN KEY (eventID) REFERENCES event (eventID)
        ON DELETE CASCADE
);

CREATE TABLE organizer_calendar_can_keep_event (
    UCID    VARCHAR2(8) NOT NULL,
    eventID VARCHAR2(255) NOT NULL,
    fileName VARCHAR2(255) NOT NULL,
    PRIMARY KEY (UCID, fileName, eventID),
    FOREIGN KEY (UCID) REFERENCES organizer (UCID),
    FOREIGN KEY (UCID, fileName) REFERENCES organizer_calendar (UCID, fileName),
    FOREIGN KEY (eventID) REFERENCES event (eventID)
        ON DELETE CASCADE
);

CREATE TABLE organizer_organizes_event (
    UCID    VARCHAR2(8) NOT NULL,
    eventID VARCHAR2(255) NOT NULL,
    PRIMARY KEY (UCID, eventID),
    FOREIGN KEY (UCID) REFERENCES organizer (UCID),
    FOREIGN KEY (eventID) REFERENCES event (eventID)
        ON DELETE CASCADE
);

CREATE TABLE organizer_calendar (
    UCID     VARCHAR2(8) NOT NULL,
    fileName VARCHAR2(255) NOT NULL,
    fileData VARCHAR2(255),
    PRIMARY KEY (UCID, fileName),
    FOREIGN KEY (UCID) REFERENCES organizer (UCID)
);

-- /*Statements */
-- /*Create an Attendee Account:*/
-- INSERT INTO attendee (UCID, email, phoneNumber, accountPassword, firstName, lastName) 
-- VALUES (:UCID, :email, :phoneNumber, :accountPassword, :firstName, :lastName);

-- /*Filter events by venue*/
-- SELECT e.eventID
-- FROM can_filter_by_venue filt
-- JOIN event e ON e.venueName = filt.venueName
-- WHERE filt.UCID= :UCID AND filt.venueName = :venueName;

-- /*Filter events by Date */
-- SELECT e.eventID
-- FROM can_filter_by_date filt
-- JOIN event_date ed ON ed.calendarDate=filt.calendarDate AND ed.startTime = filt.startTime AND ed.endTime = filt.endTime AND ed.eventID=filt.eventID
-- JOIN event e ON e.eventID=ed.eventID
-- WHERE filt.UCID= :UCID AND ed.calendarDate = :calendarDate;

-- /*Filter events by keyword*/
-- SELECT e.eventID
-- FROM can_filter_by_keyword filt
-- JOIN event_is_tagged_with etw ON etw.tag=filt.tag
-- JOIN event e ON e.eventID=etw.eventID
-- WHERE filt.UCID= :UCID AND filt.tag = :tag;

-- /*Filter events by Organizer*/
-- SELECT e.eventID
-- FROM can_filter_by_organizer filt
-- JOIN organizer_organizes_event ooe ON ooe.UCID = filt.organizerUCID
-- JOIN event e ON e.eventID = ooe.eventID
-- WHERE filt.attendeeUCID = :attendeeUCID and filt.organizerUCID = :organizerUCID;


-- /*Create organizer account*/
-- INSERT INTO organizer (UCID, email, phoneNumber, accountPassword, organizationName, isOfficial, firstName, lastName) VALUES (:UCID, :email, :phoneNumber, :accountPassword, :organizationName, :isOfficial, :firstName, :lastName);

-- /*create an event*/
-- INSERT INTO event (eventID, eventName, eventDescription, venueName) VALUES (:eventID, :eventName, :eventDescription, :venueName);

-- /*update event venue*/
-- UPDATE event
-- SET venueName = :venueName 
-- WHERE eventID = :eventID;
-- COMMIT;

-- /*Add date and time to event*/
-- INSERT INTO event_date (calendarDate, startTime, endTime, eventID) VALUES(:calendarDate, TO_DATE(:startTime, 'HH24:MI'),  TO_DATE(:endTime, 'HH24:MI'),:eventID);

-- /*add a keyword to an event*/
-- INSERT INTO event_is_tagged_with (eventID, tag)
-- VALUES (:eventID, :tag);

-- /*create new keyword*/
-- INSERT INTO keyword (tag, creationDate)
-- VALUES(:tag, SYSDATE);

-- /*delete old unused keywords*/
-- DELETE FROM keyword k
-- WHERE k.creationDate <= SYS_DATE - INTERVAL '30' DAY
-- 	AND NOT EXISTS (SELECT 1
-- 					FROM attendee_restriction a_r 
-- 					WHERE a_r.tag=k.tag)
-- 	AND NOT EXISTS (SELECT 1
-- 					FROM attendance_fee a_f
-- 					WHERE a_f.tag=k.tag)
-- 	AND NOT EXISTS (SELECT 1
-- 					FROM can_filter_by_keyword filt
-- 					WHERE filt.tag=k.tag)
-- 	AND NOT EXISTS (SELECT 1
-- 					FROM event_is_tagged_with etagged
-- 					WHERE etagged.tag=k.tag
-- );
-- COMMIT;	

-- /* add event to attendee calendar */
-- INSERT INTO attendee_calendar_can_keep_event (UCID, eventID)
-- VALUES (:UCID, :eventID);

-- /*book an event*/
-- INSERT INTO attendee_can_book_event (UCID, eventID)
-- VALUES(:UCID, :eventID);
-- /*Cancel Booking*/
-- DELETE FROM attendee_can_book_event
-- WHERE UCID = :UCID AND eventID = :eventID;
-- COMMIT;
-- /*insert into organizer calendar*/
-- INSERT INTO organizer_calendar_can_keep_event (UCID, eventID)
-- VALUES (:UCID, :eventID);

-- /*reschedule event*/
-- UPDATE event_date
-- SET calendarDate = :calendarDate,
--     startTime = :startTime,
--     endTime = :endTime
-- WHERE eventID = :eventID;

-- UPDATE can_filter_by_date
-- SET calendarDate = :calendarDate,
--     startTime = :startTime,
--     endTime = :endTime
-- WHERE eventID = :eventID;

-- COMMIT;

-- /*Cancel event*/
-- DELETE FROM event
-- WHERE eventID = :eventID;
-- COMMIT;

-- /*delete event that is completed (send an email with event details before running this and removing it from database) */
-- DELETE FROM event e
-- WHERE EXISTS (
--     SELECT 1
--     FROM event_date ed
--     WHERE ed.eventID = e.eventID
-- ) AND NOT EXISTS (
--     SELECT 1
--     FROM event_date ed
--     WHERE ed.eventID = e.eventID
--         AND ed.calendarDate +(ed.endTime - TRUNC(ed.endTime)) > SYSDATE

-- );
-- COMMIT;