package ca.ucalgary.eventtracker;

import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

import jakarta.servlet.http.HttpSession;

public class OrganizationController {

    private final JdbcTemplate jdbcTemplate;

    public OrganizationController(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @GetMapping("/api/organizations/mine")
    public ResponseEntity<?> myOrganizations() {
        String sql = """
        """;
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/api/organizations/join")
    public ResponseEntity<?> joinOrganization(@RequestBody String OrganizationName, HttpSession session) {
        String sql = """
        """;
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/api/organizations/leave")
    public ResponseEntity<?> leaveOrganization(@RequestBody String OrganizationName, HttpSession session) {
        String sql = """
        """;
        return ResponseEntity.noContent().build();
    }

    private ResponseEntity<?> error(int status, String message) {
        return ResponseEntity.status(status).body(Map.of("message", message));
    }
}
