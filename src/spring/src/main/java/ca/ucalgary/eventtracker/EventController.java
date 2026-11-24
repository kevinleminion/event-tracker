package ca.ucalgary.eventtracker;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import com.fasterxml.jackson.annotation.JsonProperty;

import ca.ucalgary.eventtracker.EventController.AddRequest;
import ca.ucalgary.eventtracker.EventController.CreateRequest;
import ca.ucalgary.eventtracker.EventController.EventDate;
import jakarta.servlet.http.HttpSession;

@RestController
public class EventController {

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

    // Replaces hardcoded event data with database
    // private List<Event> events = events();
    private final List<Event> events = new ArrayList<>(List.of(
        new Event(1, "Hackathon Kickoff",
            "Meet your team, pick a challenge and start building.",
            "ICT 102", "30000001", "Computer Science Club", false,
            List.of(new EventDate("2026-11-20", "18:00", "20:00")),
            List.of("tech", "food"), 0, "UofC students only", 60, 42),

        new Event(2, "Winter Welcome Fair",
            "Booths from clubs and services across campus.",
            "MacHall Ballroom", "30000002", "Students' Union", true,
            List.of(new EventDate("2026-11-24", "10:00", "15:00"),
                    new EventDate("2026-11-25", "10:00", "15:00")),
            List.of("social", "free"), 0, null, 400, 120),

        new Event(3, "Study Jam: Databases",
            "Bring your ER diagrams. Snacks provided.",
            "Science A 101", "30000001", "Computer Science Club", false,
            List.of(new EventDate("2026-11-22", "13:00", "16:00")),
            List.of("tech", "study", "food"), 5, null, 150, 150),

        new Event(4, "Board Game Night",
            "Casual games, all skill levels.",
            "ICT 102", "30000001", "Computer Science Club", false,
            List.of(new EventDate("2026-11-27", "19:00", "22:00")),
            List.of("social", "games"), 0, "18+", 40, 12),

        new Event(5, "Career Panel",
            "Alumni talk about getting started in tech.",
            "MacHall Ballroom", "30000002", "Students' Union", true,
            List.of(new EventDate("2026-12-02", "17:30", "19:00")),
            List.of("tech", "career"), 0, null, 300, 88)
    ));


    // ucid -> event ids that person has booked / added to their calendar
    private final Map<String, Set<Integer>> bookings = new HashMap<>();
    private final Map<String, Set<Integer>> calendars = new HashMap<>();

    // Temporary copy of the venue capacities. Oracle's venue table replaces this later.
    private static final Map<String, Integer> VENUE_CAPACITY = Map.of(
        "ICT 102", 60, "MacHall Ballroom", 400, "Science A 101", 150);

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
                evdate.calendarDate,
                evdate.startTime,
                evdate.endTime,
                evtag.tag,
                atdfee.attendeeRestriction,
                atdres.payment,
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
                        rs.getInt("capacity")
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
            // return new ArrayList<>(eventMap.values());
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

        int newId = events.stream().mapToInt(Event::eventId).max().orElse(0) + 1;
        // The venue's capacity becomes the event's attendee limit.
        Event created = new Event(newId, body.eventName(), body.eventDescription(),
            body.venueName(), organizer.ucid(), organizer.organization(), organizer.isOfficial(),
            List.copyOf(body.dates()), List.copyOf(tags), body.fee(), restriction, capacity, 0);
        events.add(created);
        return ResponseEntity.ok(created);
    }

    @GetMapping("/api/bookings")
    public synchronized ResponseEntity<?> myBookings(HttpSession session) {
        AuthController.User user = currentUser(session);
        if (user == null) {
            return error(401, "Please log in first.");
        }
        return ResponseEntity.ok(List.copyOf(bookings.getOrDefault(user.ucid(), Set.of())));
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
        Set<Integer> mine = bookings.computeIfAbsent(user.ucid(), k -> new HashSet<>());
        if (mine.contains(id)) {
            return error(409, "You already booked this event.");
        }
        if (event.numberOfAttendees() >= event.maxAttendeeLimit()) {
            return error(409, "Sorry, this event is full.");
        }
        mine.add(id);
        raiseAttendeeCount(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/api/calendar")
    public synchronized ResponseEntity<?> myCalendar(HttpSession session) {
        AuthController.User user = currentUser(session);
        if (user == null) {
            return error(401, "Please log in first.");
        }
        return ResponseEntity.ok(List.copyOf(calendars.getOrDefault(user.ucid(), Set.of())));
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
        boolean booked = bookings.getOrDefault(user.ucid(), Set.of()).contains(body.eventId());
        boolean organizesIt = event.organizerUcid().equals(user.ucid());
        if (!booked && !organizesIt) {
            return error(409, "Book this event before adding it to your calendar.");
        }
        calendars.computeIfAbsent(user.ucid(), k -> new HashSet<>()).add(body.eventId());
        return ResponseEntity.noContent().build();
    }

    // ---- small helpers ----

    private AuthController.User currentUser(HttpSession session) {
        return (AuthController.User) session.getAttribute("user");
    }

    private Event find(int eventId) {
        for (Event e : events) {
            if (e.eventId() == eventId) {
                return e;
            }
        }
        return null;
    }

    // Records can't be edited, so we swap in a copy with the count raised by one.
    private void raiseAttendeeCount(int eventId) {
        for (int i = 0; i < events.size(); i++) {
            Event e = events.get(i);
            if (e.eventId() == eventId) {
                events.set(i, new Event(e.eventId(), e.eventName(), e.eventDescription(),
                    e.venueName(), e.organizerUcid(), e.organization(), e.isOfficial(),
                    e.dates(), e.tags(), e.fee(), e.restriction(),
                    e.maxAttendeeLimit(), e.numberOfAttendees() + 1));
            }
        }
    }

    private ResponseEntity<?> error(int status, String message) {
        return ResponseEntity.status(status).body(Map.of("message", message));
    }
}