package ca.ucalgary.eventtracker;

import java.util.List;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

// effectively the same as keyword controller
@RestController
public class VenueController {

    private final JdbcTemplate jdbcTemplate;

    public VenueController(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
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
}
