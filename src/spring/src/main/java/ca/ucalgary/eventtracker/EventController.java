package ca.ucalgary.eventtracker;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import com.fasterxml.jackson.annotation.JsonProperty;

import ca.ucalgary.eventtracker.EventController.EventDate;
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
        int fee,
        String restriction,
        int maxAttendeeLimit,
        int numberOfAttendees) {}

    // What an organizer sends to create an event.
    public record CreateRequest(String eventName, String eventDescription, String venueName,
                                List<EventDate> dates, List<String> tags,
                                int fee, String restriction) {}

    // What the front end sends to add something to the calendar.
    public record AddRequest(int eventId) {}

    // ucid -> event ids that person has booked / added to their calendar
    // private final Map<String, Set<Integer>> bookings = new HashMap<>(); //**************************************************** */
    // private final Map<String, Set<Integer>> calendars = new HashMap<>();

    // Temporary copy of the venue capacities. Oracle's venue table replaces this later.
    private static final Map<String, Integer> VENUE_CAPACITY = Map.of(
        "ICT 102", 60, "MacHall Ballroom", 400, "Science A 101", 150);

    // All handlers below are "synchronized": one request at a time, so two people
    // can't take the last seat together. Oracle's procedures will do this job later.

    @GetMapping("/api/events")
    public synchronized List<Event> events() {
        // joining all the tables like this is probably bad practice, but it works
        String sql = """
            SELECT 
                event.eventID, 
                event.eventName, 
                event.eventDescription, 
                event.venueName, 
                org.UCID,
                org.organizationName,
                org.isOfficial,
                TO_CHAR(evdate.calendarDate, 'YYYY-MM-DD') as calendarDate,
                TO_CHAR(evdate.startTime, 'HH24:MI') as startTime,
                TO_CHAR(evdate.endTime, 'HH24:MI') as endTime,
                evtag.tag,
                atdres.attendeeRestriction,
                atdfee.payment,
                venue.capacity
            FROM
                event
                JOIN organizer_organizes_event ooe      ON event.eventID = ooe.eventID
                JOIN organizer org                      ON ooe.UCID = org.UCID
                JOIN event_date evdate                  ON event.eventID = evdate.eventID
                LEFT JOIN event_is_tagged_with evtag    ON event.eventID = evtag.eventID
                LEFT JOIN attendee_restriction atdres   ON evtag.tag = atdres.tag
                LEFT JOIN attendance_fee atdfee         ON evtag.tag = atdfee.tag
                JOIN venue                              ON event.venueName = venue.venueName
            """;

        return jdbcTemplate.query(sql, rs -> {
            Map<Integer, Event> eventMap = new LinkedHashMap<>();
            while (rs.next()) {
                
                int eventID = rs.getInt("eventID");
                if (!eventMap.containsKey(eventID)) { //add to entry if it does not exist
                    String sqlAttendees = """
                        SELECT COUNT(*)
                        FROM attendee_can_book_event
                        WHERE eventID = ?
                    """;
                    Integer attendees = jdbcTemplate.queryForObject(sqlAttendees, Integer.class, eventID);

                    Event event = new Event (
                        rs.getInt("eventID"),
                        rs.getString("eventName"),
                        rs.getString("eventDescription"),
                        rs.getString("venueName"),
                        rs.getString("UCID"),
                        rs.getString("organizationName"),
                        rs.getBoolean("isOfficial"),
                        new ArrayList<>(),
                        new ArrayList<>(),
                        rs.getInt("payment"),
                        rs.getString("attendeeRestriction"),
                        rs.getInt("capacity"),
                        attendees
                    );
                    eventMap.put(eventID, event);
                }

                EventDate date = new EventDate(
                    rs.getString("calendarDate"),
                    rs.getString("startTime"),
                    rs.getString("endTime")
                );
                String tag = rs.getString("tag");

                Event event = eventMap.get(eventID);
                event.dates.add(date);
                event.tags.add(tag);
                eventMap.replace(eventID, event);
            }
            
            List<Event> events = new ArrayList<>(eventMap.values());
            return events;
        });
    }

    @PostMapping("/api/events")
    public synchronized ResponseEntity<?> create(@RequestBody CreateRequest body,
                                                 HttpSession session) {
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
        Integer capacity = VENUE_CAPACITY.get(body.venueName());
        if (capacity == null) {
            return error(400, "Please choose a venue.");
        }
        if (body.dates() == null || body.dates().isEmpty()) {
            return error(400, "Add at least one date.");
        }

        List<String> tags = body.tags() == null ? List.of() : body.tags();
        String restriction = (body.restriction() == null || body.restriction().isBlank())
            ? null : body.restriction();

        List<EventDate> dates = body.dates();

        String sqlMaxEventId = "SELECT MAX(TO_NUMBER(EventId)) FROM event";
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
            List.copyOf(body.dates()), List.copyOf(tags), body.fee(), restriction, capacity, 0);
        // events.add(created);
       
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
        List<String> bookEvents = jdbcTemplate.query(sql, (rs, rowNum) -> {
            return rs.getString("eventID");
        }, user.ucid());

        return ResponseEntity.ok(bookEvents);
        // return ResponseEntity.ok(List.copyOf(bookings.getOrDefault(user.ucid(), Set.of())));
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
        // Set<Integer> mine = bookings.computeIfAbsent(user.ucid(), k -> new HashSet<>());
        // if (mine.contains(id)) {
        //     return error(409, "You already booked this event.");
        // }
        if (booked) {
            return error(409, "You already booked this event.");
        }
        if (event.numberOfAttendees() >= event.maxAttendeeLimit()) {
            return error(409, "Sorry, this event is full.");
        }
        // mine.add(id);

        String sql = "INSERT INTO attendee_can_book_event VALUES (?, ?)";
        jdbcTemplate.update(sql, user.ucid(), id);

        // raiseAttendeeCount(id);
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
            WHERE UCID = ? AND fileName = ?
        """;
        List<String> keptEvents = jdbcTemplate.query(sql, (rs, rowNum) -> {
            return rs.getString("eventID");
        }, user.ucid(), fileName);

        return ResponseEntity.ok(keptEvents);
        // return ResponseEntity.ok(List.copyOf(calendars.getOrDefault(user.ucid(), Set.of())));
    }

    @PostMapping("/api/calendar")
    public synchronized ResponseEntity<?> addToCalendar(@RequestBody AddRequest body,
                                                        HttpSession session) {
        AuthController.User user = currentUser(session);
        if (user == null) {
            return error(401, "Please log in first.");
        }

        Event event = find(body.eventId());
        if (event == null) {
            return error(404, "Event not found.");
        }
        
        boolean booked = hasBooked(user.ucid(), body.eventId());
        // boolean booked = bookings.getOrDefault(user.ucid(), Set.of()).contains(body.eventId());
        boolean organizesIt = event.organizerUcid().equals(user.ucid());

        if (!booked && !organizesIt) {
            return error(409, "Book this event before adding it to your calendar.");
        }
        // calendars.computeIfAbsent(user.ucid(), k -> new HashSet<>()).add(body.eventId());
        
            String sql = "INSERT INTO attendee_calendar_can_keep_event (UCID, fileName, eventID) VALUES (?, ?, ?)";
            jdbcTemplate.update(sql, user.ucid(),fileName, body.eventId());
      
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

    // private boolean hasSaved(String UCID, int eventID) {
    //     String sql = """
    //         SELECT COUNT(*)
    //         FROM attendee_calendar_can_keep_event
    //         WHERE UCID = ? AND eventID = ?
    //     """;
    //     Integer count = jdbcTemplate.queryForObject(sql, Integer.class, UCID, eventID);
    //     return count != null && count > 0;
    // }

    private boolean getIsMember(String UCID, String orgName){
        String sql = """
            SELECT COUNT(*)
            FROM member_of_organization
            WHERE UCID = ? AND organizationName = ?
        """;
        Integer count = jdbcTemplate.queryForObject(sql, Integer.class, UCID, orgName);
        return count != null && count > 0;
    }
    /*
    public synchronized ResponseEntity<?> removeFromOrganization(@RequestBody AddRequest body, //TODO FIX THIS TYPE
                                                        HttpSession session) {
        AuthController.User user = currentUser(session);
        if (user == null) {
            return error(401, "Please log in first.");
        }
        
        boolean isMember = getIsMember(user.ucid(), body.organizationName());
        // boolean booked = bookings.getOrDefault(user.ucid(), Set.of()).contains(body.eventId());

        if (!isMember) {
            return error(-1, "not a part of this organization."); //TODO: needs error code
        }

        String sql = """
            DELETE FROM member_in_organization 
            WHERE UCID = ? AND organizationName = ?
            """;
        int deleted = jdbcTemplate.update(sql, user.ucid(), body.organizationName());

        if(deleted == 0){
            return error(-1, "Failed to delete(?).");
        }
        return ResponseEntity.noContent().build();
    } 
    
    public synchronized ResponseEntity<?> addToOrganization(@RequestBody AddRequest body, //TODO fix this type
                                                        HttpSession session) {
        AuthController.User user = currentUser(session);
        if (user == null) {
            return error(401, "Please log in first.");
        }
        
        boolean isMember = getIsMember(user.ucid(), body.organizationName());
        // boolean booked = bookings.getOrDefault(user.ucid(), Set.of()).contains(body.eventId());

        if (isMember) {
            return error(-1, "Already part of this organization."); //TODO: needs error code
        }

        String sql = "INSERT INTO member_in_organization (UCID, organizationName) VALUES (?, ?)";
        jdbcTemplate.update(sql, user.ucid(), body.organizationName());

        return ResponseEntity.noContent().build();
    } 
*/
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
        List<EventDate> dateInfo = jdbcTemplate.query(sqlDates, (rs, rowNUm) -> {
            EventDate date = new EventDate(
                    rs.getString("calendarDate"),
                    rs.getString("startTime"),
                    rs.getString("endTime")
                );
            return date;
        }, eventId);

        String sqlKeywords = """
            SELECT tag
            FROM event_is_tagged_with
            WHERE eventID = ?
        """;
        List<String> keywords = jdbcTemplate.query(sqlKeywords, (rs, rowNum) -> {
            return rs.getString("tag");
        }, eventId);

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
                0,
                "",
                rs.getInt("capacity"),
                attendees
            );
            return event;
        }, eventId);

        return foundEvent;
    }

    // Below code should not be needed anymore since we just count the number of attendees from attendee_can_book_event

    // Records can't be edited, so we swap in a copy with the count raised by one.
    // private void raiseAttendeeCount(int eventId) {
    //     String sqlSize = "SELECT COUNT(*) FROM event";
    //     Integer size = jdbcTemplate.queryForObject(sqlSize, Integer.class);

    //     for (int i = 0; i < size; i++) {
    //         Event e = events.get(i);
    //         if (e.eventId() == eventId) {
    //             events.set(i, new Event(e.eventId(), e.eventName(), e.eventDescription(),
    //                 e.venueName(), e.organizerUcid(), e.organization(), e.isOfficial(),
    //                 e.dates(), e.tags(), e.fee(), e.restriction(),
    //                 e.maxAttendeeLimit(), e.numberOfAttendees() + 1));
    //         }
    //     }
    // }

    private ResponseEntity<?> error(int status, String message) {
        return ResponseEntity.status(status).body(Map.of("message", message));
    }
}