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

@RestController
public class OrganizationController {

    private final JdbcTemplate jdbcTemplate;

    public OrganizationController(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @GetMapping("/api/organizations")
    public List<String> getOrganizations() {
        String sql = """
        SELECT DISTINCT organizationName
        FROM organizer
        """;
        return jdbcTemplate.queryForList(sql, String.class);
    }

    @GetMapping("/api/organizations/mine")
    public List<String> myOrganizations(HttpSession session) {
        AuthController.User user = currentUser(session);
        if (user == null) {
            return List.of();
        }

        String sql = """
        SELECT organizationName
        FROM member_in_organization
        WHERE UCID = ?
        """;
        return jdbcTemplate.queryForList(sql, String.class, user.ucid());
    }

    public record modifyMemberOrganizationsRequest(String organizationName) {}
    @PostMapping("/api/organizations/join")
    public ResponseEntity<?> joinOrganization(@RequestBody modifyMemberOrganizationsRequest body, HttpSession session) {
        AuthController.User user = currentUser(session);
        if (user == null) {
            return error(401, "Please log in first.");
        }

        String sql = "INSERT INTO member_in_organization VALUES (?, ?)";
        jdbcTemplate.update(sql, user.ucid(), body.organizationName);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/api/organizations/leave")
    public ResponseEntity<?> leaveOrganization(@RequestBody modifyMemberOrganizationsRequest body, HttpSession session) {
        AuthController.User user = currentUser(session);
        if (user == null) {
            return error(401, "Please log in first.");
        }

        String sql = """
        DELETE FROM member_in_organization
        WHERE UCID = ? AND organizationName = ?
        """;
        jdbcTemplate.update(sql, user.ucid(), body.organizationName);
        return ResponseEntity.noContent().build();
    }


    private AuthController.User currentUser(HttpSession session) {
        return (AuthController.User) session.getAttribute("user");
    }

    private ResponseEntity<?> error(int status, String message) {
        return ResponseEntity.status(status).body(Map.of("message", message));
    }
}
