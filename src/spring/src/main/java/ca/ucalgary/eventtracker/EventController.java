package ca.ucalgary.eventtracker;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import com.fasterxml.jackson.annotation.JsonProperty;

import jakarta.servlet.http.HttpSession;

@RestController
public class EventController {
    private final String fileName = "eventTracker1"; //fileName is for calendars; in intended build each user only has 1 atendeeCalendar and may have 1 organizerCalendar
                                              //exists for future development regarding multiple calendars and/or downloading calendars.
    private final JdbcTemplate jdbcTemplate;

    private final AuthController people;

    public EventController(JdbcTemplate jdbcTemplate, AuthController people) {
        this.people = people;
        this.jdbcTemplate = jdbcTemplate;
    }

    public record EventDate(String calendarDate, String startTime, String endTime) {}

    public record Event(
        int eventId,
        String eventName,
        String eventDescription,
        String venueName,
        String organizerUcid,
        String organization,
        @JsonProperty("isOfficial") boolean isOfficial,
        List<EventDate> dates,
        List<String> tags,
        BigDecimal fee,
        String restriction,
        int maxAttendeeLimit,
        int numberOfAttendees) {}

    // What an organizer sends to create an event.
    public record CreateRequest(String eventName, String eventDescription, String venueName,
                                List<EventDate> dates, List<String> tags,
                                BigDecimal fee, String restriction) {}

    // What the front end sends to add something to the calendar.
    public record AddRequest(int eventId) {}

    // All handlers below are "synchronized": one request at a time, so two people
    // can't take the last seat together. Oracle's procedures will do this job later.

    @GetMapping("/api/events")
    public synchronized List<Event> events() {
        String sql = """
            SELECT 
                event.eventID, 
                event.eventName, 
                event.eventDescription, 
                event.venueName, 
                org.UCID,
                org.organizationName,
                org.isOfficial,
                venue.capacity
            FROM
                event
                JOIN organizer_organizes_event ooe      ON event.eventID = ooe.eventID
                JOIN organizer org                      ON ooe.UCID = org.UCID
                JOIN venue                              ON event.venueName = venue.venueName
            """;

        return jdbcTemplate.query(sql, (rs, N) -> {
            int eventID = rs.getInt("eventID");

            String sqlAttendees = """
                SELECT COUNT(*)
                FROM attendee_can_book_event
                WHERE eventID = ?
            """;
            Integer attendees = jdbcTemplate.queryForObject(sqlAttendees, Integer.class, eventID);

            String sqlDates = """
                SELECT
                    TO_CHAR(calendarDate, 'YYYY-MM-DD') as calendarDate,
                    TO_CHAR(startTime, 'HH24:MI') as startTime,
                    TO_CHAR(endTime, 'HH24:MI') as endTime
                FROM event_date
                WHERE eventId = ?
            """;
            List<EventDate> dateInfo = jdbcTemplate.query(sqlDates, (rs1, N1) -> {
                EventDate date = new EventDate(
                        rs1.getString("calendarDate"),
                        rs1.getString("startTime"),
                        rs1.getString("endTime")
                    );
                return date;
            }, eventID);

            String sqlKeywords = """
                SELECT evtag.tag, atdres.attendeeRestriction, atdfee.payment
                FROM event_is_tagged_with evtag
                    LEFT JOIN attendee_restriction atdres   ON evtag.tag = atdres.tag
                    LEFT JOIN attendance_fee atdfee         ON evtag.tag = atdfee.tag
                WHERE eventID = ?
            """;
            List<List<String>> tags = jdbcTemplate.query(sqlKeywords, (rs1, N1) -> {
                return Arrays.asList(
                    rs1.getString("tag"),
                    rs1.getString("attendeeRestriction"),
                    rs1.getString("payment")
                );
            }, eventID);

            List<String> keywords = new ArrayList<>();
            BigDecimal fee = BigDecimal.ZERO;
            String restriction = "";
            for (List<String> tag : tags) {
                keywords.add(tag.get(0));
                if (tag.get(1) != null && !tag.get(1).equals("null")) {
                    restriction = tag.get(1);
                }
                if (tag.get(2) != null && !tag.get(2).equals("null")) {
                    fee = new BigDecimal(tag.get(2));
                }
            }
            
            Event event = new Event (
                rs.getInt("eventID"),
                rs.getString("eventName"),
                rs.getString("eventDescription"),
                rs.getString("venueName"),
                rs.getString("UCID"),
                rs.getString("organizationName"),
                rs.getBoolean("isOfficial"),
                dateInfo,
                keywords,
                fee,
                restriction,
                rs.getInt("capacity"),
                attendees
            );
            return event;
        });
    }

    @PostMapping("/api/events")
    @Transactional // the event, dates, tags and calendar entry are added together
    public synchronized ResponseEntity<?> create(@RequestBody CreateRequest body, HttpSession session) {
        AuthController.User user = currentUser(session);
        if (user == null) {
            return error(401, "Please log in first.");
        }
        AuthController.Organizer organizer = people.findOrganizer(user.ucid()).orElse(null);
        if (!user.roles().contains("organizer") || organizer == null) {
            return error(403, "Only organizers can create events.");
        }
        if (body.eventName() == null || body.eventName().isBlank()) {
            return error(400, "Please enter an event name.");
        }
        if (body.eventName().length() > 255) {
            return error(400, "Event name too long (Max length 255 characters)");
        }
        if (body.eventDescription().length() > 255) {
            return error(400, "Description too long (Max length 255 characters)");
        }

        if (body.venueName() == null) {
            return error(400, "Please choose a venue.");
        }
        String sqlVenue = "SELECT capacity FROM venue WHERE venueName = ? ";
        Integer capacity = jdbcTemplate.queryForObject(sqlVenue, Integer.class, body.venueName());

        if (body.dates() == null || body.dates().isEmpty()) {
            return error(400, "Add at least one date.");
        } 

        List<String> tags = body.tags() == null ? List.of() : new ArrayList<>(new LinkedHashSet<>(body.tags()));
        BigDecimal fee = BigDecimal.ZERO;
        String restriction = null;
        boolean hasFee = false;
        // The fee and restriction come from the selected keywords, not the values sent by React.
        String sqlTag = """
            SELECT k.tag, f.payment, r.attendeeRestriction
            FROM keyword k
                LEFT JOIN attendance_fee f ON k.tag = f.tag
                LEFT JOIN attendee_restriction r ON k.tag = r.tag
            WHERE k.tag = ?
        """;
        record TagDetails(BigDecimal payment, String restriction) {}
        for (String tag : tags) {
            List<TagDetails> found = jdbcTemplate.query(sqlTag,
                (rs, rowNum) -> new TagDetails(rs.getBigDecimal("payment"), rs.getString("attendeeRestriction")), tag);
            if (found.isEmpty()) {
                return error(400, "Unknown keyword: " + tag);
            }
            BigDecimal payment = found.get(0).payment();
            String selectedRestriction = found.get(0).restriction();
            if (payment != null) {
                if (hasFee) return error(400, "Choose only one attendance fee.");
                fee = payment;
                hasFee = true;
            }
            if (selectedRestriction != null) {
                if (restriction != null) return error(400, "Choose only one attendee restriction.");
                restriction = selectedRestriction;
            }
        }

        List<EventDate> dates = body.dates();
        //check if any date for a specific eventID is identical (not allowed)
        HashSet<EventDate> uniqueDates = new HashSet<>();
        if(dates.stream().anyMatch(d -> !uniqueDates.add(d))){
            return error(400, "Do not have identical dates.");
        }

        String sqlMaxEventId = "SELECT NVL(MAX(TO_NUMBER(EventId)), 0) FROM event";
        int newId = jdbcTemplate.queryForObject(sqlMaxEventId, Integer.class) + 1;
        // int newId = events.stream().mapToInt(Event::eventId).max().orElse(0) + 1;
        // The venue's capacity becomes the event's attendee limit.

        String sqlEvent = "INSERT INTO event VALUES (?, ?, ?, ?)";
        jdbcTemplate.update(sqlEvent, newId, body.eventName(), body.eventDescription(), body.venueName());

        String sqlOOE = "INSERT INTO organizer_organizes_event VALUES (?, ?)";
        jdbcTemplate.update(sqlOOE, organizer.ucid(), newId);

        String sqlTagged = "INSERT INTO event_is_tagged_with VALUES (?, ?)";
        List<Object[]> tagsAndId = tags.stream().map(tag -> new Object[]{newId, tag}).toList();
        jdbcTemplate.batchUpdate(sqlTagged, tagsAndId);

        String sqlDates = "INSERT INTO event_date VALUES (TO_DATE(?, 'YYYY-MM-DD'), TO_DATE(?, 'HH24:MI'), TO_DATE(?, 'HH24:MI'), ?)";
        List<Object[]> datesAndId = dates.stream().map(date -> new Object[]{date.calendarDate(), date.startTime(), date.endTime(), newId}).toList();
        jdbcTemplate.batchUpdate(sqlDates, datesAndId);

        Event created = new Event(newId, body.eventName(), body.eventDescription(),
            body.venueName(), organizer.ucid(), organizer.organization(), organizer.isOfficial(),
            List.copyOf(body.dates()), List.copyOf(tags), fee, restriction, capacity, 0);
        
        String sqlOCCKE = "INSERT INTO organizer_calendar_can_keep_event ( UCID, eventID, fileName ) VALUES (?, ?, ?)";
        jdbcTemplate.update(sqlOCCKE, organizer.ucid(), newId, fileName );

        return ResponseEntity.ok(created);
    }


    @GetMapping("/api/bookings")
    public synchronized ResponseEntity<?> myBookings(HttpSession session) {
        AuthController.User user = currentUser(session);
        if (user == null) {
            return error(401, "Please log in first.");
        }

        String sql = """
            SELECT eventID
            FROM attendee_can_book_event
            WHERE UCID = ?
        """;
        List<Integer> bookEvents = jdbcTemplate.query(sql, (rs, rowNum) -> {
            return rs.getInt("eventID");
        }, user.ucid());

        return ResponseEntity.ok(bookEvents);
    }

    @PostMapping("/api/events/{id}/book")
    public synchronized ResponseEntity<?> book(@PathVariable("id") int id, HttpSession session) {
        AuthController.User user = currentUser(session);
        if (user == null) {
            return error(401, "Please log in first.");
        }
        if (!user.roles().contains("attendee")) {
            return error(409, "Only attendee accounts can book events.");
        }
        Event event = find(id);
        if (event == null) {
            return error(404, "Event not found.");
        }
        boolean booked = hasBooked(user.ucid(), id);
        if (booked) {
            return error(409, "You already booked this event.");
        }
        if (event.numberOfAttendees() >= event.maxAttendeeLimit()) {
            return error(409, "Sorry, this event is full.");
        }

        String sql = "INSERT INTO attendee_can_book_event VALUES (?, ?)";
        jdbcTemplate.update(sql, user.ucid(), id);

        return ResponseEntity.noContent().build();
    }

    @GetMapping("/api/calendar")
    public synchronized ResponseEntity<?> myCalendar(HttpSession session) {
        AuthController.User user = currentUser(session);
        if (user == null) {
            return error(401, "Please log in first.");
        }

        String sql = """
            SELECT eventID
            FROM attendee_calendar_can_keep_event
            WHERE UCID = ?
        """;
        List<Integer> keptEvents = jdbcTemplate.query(sql, (rs, rowNum) -> {
            return rs.getInt("eventID");
        }, user.ucid());

        return ResponseEntity.ok(keptEvents);
    }

    @PostMapping("/api/calendar")
    public synchronized ResponseEntity<?> addToCalendar(@RequestBody AddRequest body, HttpSession session) {
        AuthController.User user = currentUser(session);
        if (user == null) {
            return error(401, "Please log in first.");
        }
        Event event = find(body.eventId());
        if (event == null) {
            return error(404, "Event not found.");
        }
        
        boolean booked = hasBooked(user.ucid(), body.eventId());
        boolean organizesIt = event.organizerUcid().equals(user.ucid());

        if (!booked && !organizesIt) {
            return error(409, "Book this event before adding it to your calendar.");
        }

        String sql = "INSERT INTO attendee_calendar_can_keep_event (UCID, fileName, eventID) VALUES (?, ?, ?)";
        jdbcTemplate.update(sql, user.ucid(),fileName, body.eventId());

        return ResponseEntity.noContent().build();
    }
    
    @DeleteMapping("/api/calendar/{eventId}")
    public synchronized ResponseEntity<?> removeFromCalendar(@PathVariable("eventId") int eventId, HttpSession session) {
        AuthController.User user = currentUser(session);
        if (user == null) {
            return error(401, "Please log in first.");
        }
        Event event = find(eventId);
        if (event == null) {
            return error(404, "Event not found.");
        }
        
       // boolean booked = hasBooked(user.ucid(), eventId);
     //   boolean organizesIt = event.organizerUcid().equals(user.ucid());
      //  if (!organizeIt) {
     //       return error(409, "event is in Organizer alendar");
     //   }

        String sql = """
        DELETE FROM attendee_calendar_can_keep_event
        WHERE UCID = ? AND fileName = ? AND eventID = ?
        """;
        jdbcTemplate.update(sql, user.ucid(), fileName, eventId);
        
        return ResponseEntity.noContent().build();
    }
   @GetMapping("/api/download-organizer-calendar")
    public synchronized ResponseEntity<?> createOrganizerCalendarICS(HttpSession session) {
        AuthController.User user = currentUser(session);
        if (user == null) {
            return error(401, "Please log in first.");
        }
        if (!user.roles().contains("organizer")){
            return error(401, "Please become a organizer first.");
        }
        String fileData = updateOrganizerICS(user.ucid(), fileName);

        return ResponseEntity.ok().contentType(org.springframework.http.MediaType.parseMediaType("text/calendar; charset=UTF-8"))
            .header(org.springframework.http.HttpHeaders.CONTENT_DISPOSITION,
                "attachment; filename=\"organizer_calendar.ics\""
            ).body(fileData.getBytes(java.nio.charset.StandardCharsets.UTF_8));
    }

    @GetMapping("/api/download-attendee-calendar")
    public synchronized ResponseEntity<?> createAttendeeCalendarICS(HttpSession session) {
        AuthController.User user = currentUser(session);
        if (user == null) {
            return error(401, "Please log in first.");
        }
        String fileData = updateAttendeeICS(user.ucid(), fileName);

        return ResponseEntity.ok().contentType(org.springframework.http.MediaType.parseMediaType("text/calendar; charset=UTF-8"))
            .header(org.springframework.http.HttpHeaders.CONTENT_DISPOSITION,
                "attachment; filename=\"attendee_calendar.ics\""
            ).body(fileData.getBytes(java.nio.charset.StandardCharsets.UTF_8));
    }

    //PRECONDITION UCID exists, and fileName is a/the calendar associated with it 
    private String updateAttendeeICS(String UCID, String fileName){
          String sql = """
          SELECT accke.eventID,
                 TO_CHAR(d.calendarDate, 'YYYYMMDD') AS eventDate,
                 TO_CHAR(d.startTime, 'HH24MISS') AS startTime,
                 TO_CHAR(d.endTime, 'HH24MISS') AS endTime,
                 e.eventName,
                 e.eventDescription,
                 e.venueName
        FROM attendee_calendar_can_keep_event accke
        JOIN event e ON e.eventID = accke.eventID
        JOIN event_date d ON d.eventID = e.eventID
        WHERE accke.UCID = ? AND accke.fileName = ?
        ORDER BY d.calendarDate, d.startTime
        """;
        List<String> eventLines = jdbcTemplate.query( sql,
            (rs, rowNum) -> {
                String eventId = rs.getString("eventID");
                String date = rs.getString("eventDate");
                String start = rs.getString("startTime");
                String end = rs.getString("endTime");

                return String.join("\r\n",
                    "BEGIN:VEVENT",
                    "UID:" + escapeIcs(eventId + "-" + date + "-" + start + "-" + end) + "@eventtracker",
                    "DTSTAMP:" + java.time.format.DateTimeFormatter
                        .ofPattern("yyyyMMdd'T'HHmmss'Z'")
                        .withZone(java.time.ZoneOffset.UTC)
                        .format(java.time.Instant.now()),
                    "DTSTART:" + date + "T" + start,
                    "DTEND:" + date + "T" + end,
                    "SUMMARY:" + escapeIcs(rs.getString("eventName")),
                    "DESCRIPTION:" + escapeIcs(rs.getString("eventDescription")),
                    "LOCATION:" + escapeIcs(rs.getString("venueName")),
                    "END:VEVENT");
                },UCID, fileName);

        String fileData = "BEGIN:VCALENDAR\r\n"
            + "VERSION:2.0\r\n"
            + "PRODID:-//Example App//Events//EN\r\n"
            + (eventLines.isEmpty() ? "" : String.join("\r\n", eventLines) + "\r\n")
            + "END:VCALENDAR\r\n";

        String updateSql = """
            UPDATE attendee_calendar
            SET fileData = ?
            WHERE UCID = ? AND fileName = ?
            """;
        
        jdbcTemplate.update(updateSql, fileData, UCID, fileName);
        return fileData;
    }
     //PRECONDITION UCID exists, and fileName is a/the calendar associated with it 
    private String updateOrganizerICS(String UCID, String fileName){
          String sql = """
          SELECT occke.eventID,
                 TO_CHAR(d.calendarDate, 'YYYYMMDD') AS eventDate,
                 TO_CHAR(d.startTime, 'HH24MISS') AS startTime,
                 TO_CHAR(d.endTime, 'HH24MISS') AS endTime,
                 e.eventName,
                 e.eventDescription,
                 e.venueName
        FROM organizer_calendar_can_keep_event occke
        JOIN event e ON e.eventID = occke.eventID
        JOIN event_date d ON d.eventID = e.eventID
        WHERE occke.UCID = ? AND occke.fileName = ?
        ORDER BY d.calendarDate, d.startTime
        """;
        List<String> eventLines = jdbcTemplate.query( sql,
            (rs, rowNum) -> {
                String eventId = rs.getString("eventID");
                String date = rs.getString("eventDate");
                String start = rs.getString("startTime");
                String end = rs.getString("endTime");

                return String.join("\r\n",
                    "BEGIN:VEVENT",
                    "UID:" + escapeIcs(eventId + "-" + date + "-" + start + "-" + end) + "@eventtracker",
                    "DTSTAMP:" + java.time.format.DateTimeFormatter
                        .ofPattern("yyyyMMdd'T'HHmmss'Z'")
                        .withZone(java.time.ZoneOffset.UTC)
                        .format(java.time.Instant.now()),
                    "DTSTART:" + date + "T" + start,
                    "DTEND:" + date + "T" + end,
                    "SUMMARY:" + escapeIcs(rs.getString("eventName")),
                    "DESCRIPTION:" + escapeIcs(rs.getString("eventDescription")),
                    "LOCATION:" + escapeIcs(rs.getString("venueName")),
                    "END:VEVENT");
                },UCID, fileName);

        String fileData = "BEGIN:VCALENDAR\r\n"
            + "VERSION:2.0\r\n"
            + "PRODID:-//Example App//Events//EN\r\n"
            + (eventLines.isEmpty() ? "" : String.join("\r\n", eventLines) + "\r\n")
            + "END:VCALENDAR\r\n";

        String updateSql = """
            UPDATE organizer_calendar
            SET fileData = ?
            WHERE UCID = ? AND fileName = ?
            """;
        
        jdbcTemplate.update(updateSql, fileData, UCID, fileName);
        return fileData;
    }
    
    private String escapeIcs(String value) {
        if (value == null) return "";
        return value.replace("\\", "\\\\")
                    .replace("\r\n", "\\n")
                    .replace("\n", "\\n")
                    .replace("\r", "\\n")
                    .replace(",", "\\,")
                    .replace(";", "\\;");
    }

    @DeleteMapping("/api/events/{id}/book")
    public synchronized ResponseEntity<?> cancelBooking(@PathVariable("id") int id, HttpSession session) {
        AuthController.User user = currentUser(session);
        if (user == null) {
            return error(401, "Please log in first.");
        }
        if (!user.roles().contains("attendee")) {
            return error(409, "Only attendee accounts can unbook events.");
        }
        Event event = find(id);
        if (event == null) {
            return error(404, "Event not found.");
        }
        boolean booked = hasBooked(user.ucid(), id);
        // Set<Integer> mine = bookings.computeIfAbsent(user.ucid(), k -> new HashSet<>());
        // if (mine.contains(id)) {
        //     return error(409, "You already booked this event.");
        // }
        if (!booked) {
            return error(409, "You have not booked this event.");
        }
        // mine.add(id);

        String sql = """
        DELETE FROM attendee_can_book_event
        WHERE UCID = ? AND eventID = ? 
         """;
        jdbcTemplate.update(sql, user.ucid(), id);
        //if a booking is deleted and it is in the calendar, delete it from calendar
        //if it is in the calendar, otherwise delete will delete nothing
        sql = """ 
        DELETE FROM attendee_calendar_can_keep_event
        WHERE UCID = ? AND fileName = ? AND eventID = ?
        """;
        jdbcTemplate.update(sql, user.ucid(), fileName, id);
    
        // raiseAttendeeCount(id);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/api/events/{eventId}")
    public synchronized ResponseEntity<?> cancelEvent(@PathVariable("eventId") int eventID, HttpSession session) {
        AuthController.User user = currentUser(session);
        if (user == null) {
            return error(401, "Please log in first.");
        }
        Event event = find(eventID);
        if (event == null) {
            return error(404, "Event not found.");
        }

        String sql = """
            DELETE
            FROM event
            WHERE eventID = ?
        """;
        jdbcTemplate.update(sql, eventID);
        return ResponseEntity.noContent().build();
    }



    // ---- small helpers ----

    private AuthController.User currentUser(HttpSession session) {
        return (AuthController.User) session.getAttribute("user");
    }

    private boolean hasBooked(String UCID, int eventID) {
        String sql = """
            SELECT COUNT(*)
            FROM attendee_can_book_event
            WHERE UCID = ? AND eventID = ?
        """;
        Integer count = jdbcTemplate.queryForObject(sql, Integer.class, UCID, eventID);
        return count != null && count > 0;
    }

    private boolean getIsMember(String UCID, String orgName){
        String sql = """
            SELECT COUNT(*)
            FROM member_of_organization
            WHERE UCID = ? AND organizationName = ?
        """;
        Integer count = jdbcTemplate.queryForObject(sql, Integer.class, UCID, orgName);
        return count != null && count > 0;
    }

    // private boolean hasSaved(String UCID, int eventID) {
    //     String sql = """
    //         SELECT COUNT(*)
    //         FROM attendee_calendar_can_keep_event
    //         WHERE UCID = ? AND eventID = ?
    //     """;
    //     Integer count = jdbcTemplate.queryForObject(sql, Integer.class, UCID, eventID);
    //     return count != null && count > 0;
    // }

    private Event find(int eventId) {
        String sqlOrganizer = """
            SELECT *
            FROM organizer_organizes_event ooe
                 JOIN organizer org ON ooe.UCID = org.UCID
            WHERE eventId = ?
        """;
        var organizerInfo = jdbcTemplate.queryForObject(sqlOrganizer, (rs, rowNum) -> {
            Map<String, Object> map = new HashMap<>();
            map.put("organizerUcid", rs.getString("UCID"));
            map.put("organizationName", rs.getString("organizationName"));
            map.put("isOfficial", rs.getBoolean("isOfficial"));
            return map;
        }, eventId);

        String sqlDates = """
            SELECT
                TO_CHAR(calendarDate, 'YYYY-MM-DD') as calendarDate,
                TO_CHAR(startTime, 'HH24:MI') as startTime,
                TO_CHAR(endTime, 'HH24:MI') as endTime
            FROM event_date
            WHERE eventId = ?
        """;
        List<EventDate> dateInfo = jdbcTemplate.query(sqlDates, (rs, rowNum) -> {
            EventDate date = new EventDate(
                    rs.getString("calendarDate"),
                    rs.getString("startTime"),
                    rs.getString("endTime")
                );
            return date;
        }, eventId);

        String sqlKeywords = """
            SELECT evtag.tag, atdres.attendeeRestriction, atdfee.payment
            FROM event_is_tagged_with evtag
                LEFT JOIN attendee_restriction atdres   ON evtag.tag = atdres.tag
                LEFT JOIN attendance_fee atdfee         ON evtag.tag = atdfee.tag
            WHERE eventID = ?
        """;
        List<List<String>> tags = jdbcTemplate.query(sqlKeywords, (rs, rowNum) -> {
            return Arrays.asList(
                String.valueOf(rs.getString("tag")),
                String.valueOf(rs.getString("attendeeRestriction")),
                String.valueOf(rs.getString("payment"))
            );
        }, eventId);

        List<String> keywords = new ArrayList<>();
        BigDecimal fee = BigDecimal.ZERO;
        String restriction = "";
        for (List<String> tag : tags) {
            keywords.add(tag.get(0));
            if (tag.get(1) != null && !tag.get(1).equals("null")) {
                restriction = tag.get(1);
            }
            if (tag.get(2) != null && !tag.get(2).equals("null")) {
                fee = new BigDecimal(tag.get(2));
            }
        }
        // make effectively final so it can go in lambda function
        BigDecimal i = fee;
        String s = restriction;

        String sqlAttendees = """
            SELECT COUNT(*)
            FROM attendee_can_book_event
            WHERE eventID = ?
        """;
        Integer attendees = jdbcTemplate.queryForObject(sqlAttendees, Integer.class, eventId);

        String sqlEvent = """
            SELECT *
            FROM event
                 JOIN venue ON event.venueName = venue.venueName
            WHERE eventId = ?
        """;
        Event foundEvent = jdbcTemplate.queryForObject(sqlEvent, (rs, rowNum) -> {
            Event event = new Event (
                rs.getInt("eventID"),
                rs.getString("eventName"),
                rs.getString("eventDescription"),
                rs.getString("venueName"),
                (String) organizerInfo.get("organizerUcid"),
                (String) organizerInfo.get("organizationName"),
                (boolean) organizerInfo.get("isOfficial"),
                dateInfo,
                keywords,
                i,
                s,
                rs.getInt("capacity"),
                attendees
            );
            return event;
        }, eventId);

        return foundEvent;
    }

    private ResponseEntity<?> error(int status, String message) {
        return ResponseEntity.status(status).body(Map.of("message", message));
    }

}