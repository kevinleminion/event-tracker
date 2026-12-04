package ca.ucalgary.eventtracker;

import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import jakarta.servlet.http.HttpSession;

// effectively the same as keyword controller
@RestController
public class VenueController {
    public record CreateRequest( String venueName, String address, int capacity) {}
    private final JdbcTemplate jdbcTemplate;

    private final AuthController people;

    public VenueController(JdbcTemplate jdbcTemplate, AuthController people) {
        this.jdbcTemplate = jdbcTemplate;
        this.people = people;
    }

    public record Venue(String venueName, String address, int capacity) {}

    @GetMapping("/api/venues")
    public List<Venue> venues() {
        String sql = "SELECT venueName, address, capacity FROM venue";
        return jdbcTemplate.query(sql, (rs, rowNum) -> new Venue(
                rs.getString("venueName"),
                rs.getString("address"),
                rs.getInt("capacity")
        ));
    }

    @PostMapping("/api/venues")
    public synchronized ResponseEntity<?> addVenue(@RequestBody CreateRequest body, HttpSession session) {
        AuthController.User user = currentUser(session);
        if (user == null) {
            return error(401, "Please log in first.");
        }
        AuthController.Organizer organizer = people.findOrganizer(user.ucid()).orElse(null);
        if (!user.roles().contains("organizer") || organizer == null) {
            return error(403, "Only organizers can create events.");
        }

        String sqlVenues = "SELECT venueName FROM venue";
        List<String> venues = jdbcTemplate.queryForList(sqlVenues, String.class);
        if (venues.contains(body.venueName)) {
            return error(400, "Venue already exists.");
        }

        if (body.venueName().length() > 255) {
            return error(400, "Venue name too long (Max length 255 characters)");
        }

        String sql = "INSERT INTO venue VALUES (?, ?, ?)";
        jdbcTemplate.update(sql, body.venueName(), body.address(), body.capacity());
        return ResponseEntity.noContent().build();
    }

    private AuthController.User currentUser(HttpSession session) {
        return (AuthController.User) session.getAttribute("user");
    }

    private ResponseEntity<?> error(int status, String message) {
        return ResponseEntity.status(status).body(Map.of("message", message));
    }

}
