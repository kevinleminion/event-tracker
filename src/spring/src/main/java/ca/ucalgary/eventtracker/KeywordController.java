package ca.ucalgary.eventtracker;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import jakarta.servlet.http.HttpSession;

@RestController // tells Spring that this class answers web requests
public class KeywordController {
public record CreateRequest( String tag, LocalDateTime createdAt) {}

    private final JdbcTemplate jdbcTemplate;

    private final AuthController people;

    public KeywordController(JdbcTemplate jdbcTemplate, AuthController people) {
        this.jdbcTemplate = jdbcTemplate;
        this.people = people;
    }

    @GetMapping("/api/keywords") // whenever this address is requested run the method below
    public List<String> keywords() {
        String sql = "SELECT tag FROM keyword";
        return jdbcTemplate.queryForList(sql, String.class);
    }
    
    @PostMapping("/api/keywords")
    public synchronized ResponseEntity<?> addKeyword(@RequestBody CreateRequest body, HttpSession session) {
        AuthController.User user = currentUser(session);
        if (user == null) {
            return error(401, "Please log in first.");
        }
        AuthController.Organizer organizer = people.findOrganizer(user.ucid()).orElse(null);
        if (!user.roles().contains("organizer") || organizer == null) {
            return error(403, "Only organizers can create events.");
        }

        String sqlTags = "SELECT tag FROM keyword";
        List<String> tags = jdbcTemplate.queryForList(sqlTags, String.class);
        if (tags.contains(body.tag())) {
            return error(400, "Keyword already exists.");
        }

        if (body.tag().length() > 255) {
            return error(400, "keyword too long (Max length 255 characters)");
        }

        String sql = "INSERT INTO keyword VALUES (?, ?)";
        jdbcTemplate.update(sql, body.tag(), LocalDateTime.now());
        
        // String sqlFee = "INSERT INTO attendance_fee VALUES (?, ?)";
        // jdbcTemplate.update(sqlFee, body.tag(), body.payment());
        // String sqlRes = "INSERT INTO attendee_restriction (?, ?)";
        // jdbcTemplate.update(sqlFee, body.tag(), body.attendeeRestriction());

        return ResponseEntity.noContent().build();
    }

    private AuthController.User currentUser(HttpSession session) {
        return (AuthController.User) session.getAttribute("user");
    }

    private ResponseEntity<?> error(int status, String message) {
        return ResponseEntity.status(status).body(Map.of("message", message));
    }


}
