package ca.ucalgary.eventtracker;

import java.util.List; 

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController // tells Spring that this class answers web requests
public class KeywordController {
    
    private final JdbcTemplate jdbcTemplate;

    public KeywordController(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @GetMapping("/api/keywords") // whenever this address is requested run the method below
    public List<String> keywords() {
        String sql = "SELECT tag FROM keyword";
        return jdbcTemplate.queryForList(sql, String.class);
        // return List.of("tech", "games", "music");
    }
    
}
