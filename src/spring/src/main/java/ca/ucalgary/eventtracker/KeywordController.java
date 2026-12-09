package ca.ucalgary.eventtracker;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Locale;
import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import jakarta.servlet.http.HttpSession;

@RestController // tells Spring that this class answers web requests
public class KeywordController {
    public record CreateRequest(String tag, LocalDateTime createdAt, BigDecimal payment, String restriction) {}
    public record FeeOption(String tag, BigDecimal payment) {}
    public record RestrictionOption(String tag, String restriction) {}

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
    
    // Specialized keywords are used by the Cost and Open to dropdowns.
    @GetMapping("/api/fees")
    public List<FeeOption> fees() {
        String sql = "SELECT tag, payment FROM attendance_fee WHERE payment IS NOT NULL ORDER BY payment, tag";
        return jdbcTemplate.query(sql, (rs, rowNum) ->
            new FeeOption(rs.getString("tag"), rs.getBigDecimal("payment")));
    }

    @GetMapping("/api/restrictions")
    public List<RestrictionOption> restrictions() {
        String sql = "SELECT tag, attendeeRestriction FROM attendee_restriction WHERE attendeeRestriction IS NOT NULL ORDER BY tag";
        return jdbcTemplate.query(sql, (rs, rowNum) ->
            new RestrictionOption(rs.getString("tag"), rs.getString("attendeeRestriction")));
    }

    @PostMapping("/api/keywords")
    @Transactional // the keyword and its specialized rows are added together
    public synchronized ResponseEntity<?> addKeyword(@RequestBody CreateRequest body, HttpSession session) {
        AuthController.User user = currentUser(session);
        if (user == null) {
            return error(401, "Please log in first.");
        }
        AuthController.Organizer organizer = people.findOrganizer(user.ucid()).orElse(null);
        if (!user.roles().contains("organizer") || organizer == null) {
            return error(403, "Only organizers can create keywords.");
        }

        if (body.tag() == null || body.tag().isBlank()) {
            return error(400, "Please type a keyword.");
        }
        String tag = body.tag().trim().toLowerCase(Locale.ROOT);
        if (tag.length() > 255) {
            return error(400, "Keyword too long (Max length 255 characters)");
        }
        BigDecimal payment = body.payment();
        if (payment != null && (payment.signum() < 0 || payment.stripTrailingZeros().scale() > 2
                || payment.compareTo(BigDecimal.TEN.pow(36)) >= 0)) {
            return error(400, "Cost must be non-negative and have at most two decimal places.");
        }
        String restriction = body.restriction() == null ? "" : body.restriction().trim();
        if (restriction.length() > 255) {
            return error(400, "Restriction too long (Max length 255 characters)");
        }

        String sqlTags = "SELECT COUNT(*) FROM keyword WHERE LOWER(tag) = ?";
        if (jdbcTemplate.queryForObject(sqlTags, Integer.class, tag) > 0) {
            return error(400, "Keyword already exists.");
        }

        String sql = "INSERT INTO keyword VALUES (?, ?)";
        jdbcTemplate.update(sql, tag, LocalDateTime.now());
        // A keyword can have a fee, a restriction, both, or neither.
        if (payment != null) {
            jdbcTemplate.update("INSERT INTO attendance_fee (tag, payment) VALUES (?, ?)", tag, payment);
        }
        if (!restriction.isEmpty()) {
            jdbcTemplate.update("INSERT INTO attendee_restriction (tag, attendeeRestriction) VALUES (?, ?)", tag, restriction);
        }
        return ResponseEntity.noContent().build();
    }

    private AuthController.User currentUser(HttpSession session) {
        return (AuthController.User) session.getAttribute("user");
    }

    private ResponseEntity<?> error(int status, String message) {
        return ResponseEntity.status(status).body(Map.of("message", message));
    }


}
