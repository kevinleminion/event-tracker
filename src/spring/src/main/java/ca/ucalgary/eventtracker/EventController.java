package ca.ucalgary.eventtracker;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class EventController {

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

    @GetMapping("/api/events")
    public List<Event> events() {
        return List.of(
            new Event(1, "Hackathon Kickoff (From Spring)",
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
        );
    }
}
