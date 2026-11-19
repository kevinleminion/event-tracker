package ca.ucalgary.eventtracker;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class OrganizerController {

    public record Organizer(String ucid, String organization,
                            @JsonProperty("isOfficial") boolean isOfficial) {}

    @GetMapping("/api/organizers")
    public List<Organizer> organizers() {
        return List.of(
            new Organizer("30000001", "Computer Science Club", false),
            new Organizer("30000002", "Students' Union", true)
        );
    }
}