package ca.ucalgary.eventtracker;

import java.util.List;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fasterxml.jackson.annotation.JsonProperty;

@RestController
public class OrganizerController {

    private final JdbcTemplate jdbcTemplate;

    public OrganizerController(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public record Organizer(String ucid, String organization,
                            @JsonProperty("isOfficial") boolean isOfficial) {}

    @GetMapping("/api/organizers")
    public List<Organizer> organizers() {
        String sql = "SELECT UCID, organizationName, isOfficial FROM organizer";
        return jdbcTemplate.query(sql, (rs, rowNum) -> new Organizer(
                rs.getString("UCID"),
                rs.getString("organizationName"),
                rs.getBoolean("isOfficial")
        ));
    }
}