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