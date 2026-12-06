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
    organizationName VARCHAR2(255) NOT NULL,
    PRIMARY KEY (UCID, organizationName),
    FOREIGN KEY (UCID) REFERENCES attendee (UCID)
);

CREATE TABLE attendee_calendar (
    UCID     VARCHAR2(8) NOT NULL,
    fileName VARCHAR2(255) NOT NULL,
    fileData CLOB,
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
    fileData CLOB,
    PRIMARY KEY (UCID, fileName),
    FOREIGN KEY (UCID) REFERENCES organizer (UCID)
);
