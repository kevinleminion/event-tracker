CREATE DATABASE eventTracker_db_12;
USE eventTracker_db_12;
    #create tables
    
CREATE TABLE attendee(
UCID varchar(8) NOT NULL,
Email varchar(255),
PhoneNumber varchar(15),
accountPassword varchar(255),
firstName varchar(255),
lastName varchar(255),
PRIMARY KEY (UCID)
);

CREATE TABLE organizer(
UCID varchar(8) NOT NULL,
Email varchar(255),
PhoneNumber varchar(15),
accountPassword varchar(255),
organizationName varchar(255),
isOfficial BOOL,
firstName varchar(255),
lastName varchar(255),
PRIMARY KEY (UCID)
);

CREATE TABLE venue(
venueName varchar(255) NOT NULL,
address varchar(255),
capacity INT,
PRIMARY KEY (venueName)
);

CREATE TABLE event(
eventID varchar(255) NOT NULL,
eventName varchar(255),
eventDescription varchar(255),
venueName varchar(255),
PRIMARY KEY (EventID),
FOREIGN KEY (venueName) REFERENCES venue(venueName)
);

CREATE TABLE keyword(
tag varchar(255) NOT NULL,
PRIMARY KEY (tag)
);


CREATE TABLE attendee_restriction(
tag varchar(255) NOT NULL,
attendeeRestriction varchar(255),
PRIMARY KEY (tag),
FOREIGN KEY (tag) REFERENCES keyword(tag)
);

CREATE TABLE attendance_fee(
tag varchar(255) NOT NULL,
payment DECIMAL(65, 2), #--(9.99...)*10^63 is the max fee rn, (maybe rename to something else)  
PRIMARY KEY (tag),
FOREIGN KEY (tag) REFERENCES keyword(tag)
);

CREATE TABLE event_date(
calendarDate Date NOT NULL,
startTime Time NOT NULL,
endTime Time NOT NULL,
eventID varchar(255) NOT NULL,
PRIMARY KEY (calendarDate, startTime, endTime, eventID),
FOREIGN KEY (eventID) REFERENCES event(eventID)
);

CREATE TABLE member_in_organization(
UCID varchar(8) NOT NULL,
OrganizationName varchar(255),
PRIMARY KEY (UCID),
FOREIGN KEY (UCID) REFERENCES attendee(UCID)
);

CREATE TABLE attendee_calendar(
UCID varchar(8) NOT NULL,
fileName varchar(255) NOT NULL,
fileData varchar(255),
PRIMARY KEY (UCID, fileName),
FOREIGN KEY (UCID) REFERENCES attendee(UCID)
);

CREATE TABLE can_filter_by_organizer(
attendeeUCID varchar(8) NOT NULL,
organizerUCID varchar(8) NOT NULL,
PRIMARY KEY (attendeeUCID, organizerUCID),
FOREIGN KEY (attendeeUCID) REFERENCES attendee(UCID),
FOREIGN KEY (organizerUCID) REFERENCES organizer(UCID)
);
CREATE TABLE can_filter_by_venue(
UCID varchar(8) NOT NULL,
venueName varchar(255) NOT NULL,
PRIMARY KEY (UCID, venueName),
FOREIGN KEY (UCID) REFERENCES attendee(UCID),
FOREIGN KEY (venueName) REFERENCES venue(venueName)
);
CREATE TABLE can_filter_by_keyword(
UCID varchar(8) NOT NULL,
tag varchar(255) NOT NULL,
PRIMARY KEY (UCID, tag),
FOREIGN KEY (UCID) REFERENCES attendee(UCID),
FOREIGN KEY (tag) REFERENCES keyword(tag)
);
CREATE TABLE event_is_tagged_with(
eventID varchar(255) NOT NULL,
tag varchar(255) NOT NULL,
PRIMARY KEY (eventID, tag),
FOREIGN KEY (eventID) REFERENCES event(eventID),
FOREIGN KEY (tag) REFERENCES keyword(tag)
);

CREATE TABLE can_filter_by_date(
UCID varchar(8) NOT NULL,
calendarDate Date,
startTime Time,
endTime Time,
eventID varchar(255),
PRIMARY KEY (UCID, calendarDate, startTime, endTime),
FOREIGN KEY (UCID) REFERENCES attendee(UCID),
FOREIGN KEY (calendarDate, startTime, endTime, eventID) REFERENCES event_date(calendarDate, startTime, endTime, eventID)
);
CREATE TABLE attendee_can_book_event(
UCID varchar(8) NOT NULL,
eventID varchar(255) NOT NULL,
PRIMARY KEY (UCID, eventID),
FOREIGN KEY (UCID) REFERENCES attendee(UCID),
FOREIGN KEY (eventID) REFERENCES event(eventID)
);

CREATE TABLE attendee_calendar_can_keep_event(
UCID varchar(8) NOT NULL,
eventID varchar(255) NOT NULL,
PRIMARY KEY (UCID, eventID),
FOREIGN KEY (UCID) REFERENCES attendee(UCID),
FOREIGN KEY (eventID) REFERENCES event(eventID)
);
CREATE TABLE organizer_calendar_can_keep_event(
UCID varchar(8) NOT NULL,
eventID varchar(255) NOT NULL,
PRIMARY KEY (UCID, eventID),
FOREIGN KEY (UCID) REFERENCES organizer(UCID),
FOREIGN KEY (eventID) REFERENCES event(eventID)
);
CREATE TABLE organizer_organizes_event(
UCID varchar(8) NOT NULL,
eventID varchar(255) NOT NULL,
PRIMARY KEY (UCID, eventID),
FOREIGN KEY (UCID) REFERENCES organizer(UCID),
FOREIGN KEY (eventID) REFERENCES event(eventID)
);

CREATE TABLE organizer_calendar(
UCID varchar(8) NOT NULL,
fileName varchar(255) NOT NULL,
fileData varchar(255),
PRIMARY KEY (UCID, fileName),
FOREIGN KEY (UCID) REFERENCES organizer(UCID)
);

