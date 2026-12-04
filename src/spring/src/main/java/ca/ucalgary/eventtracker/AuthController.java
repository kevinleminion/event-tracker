package ca.ucalgary.eventtracker;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.dao.DataAccessException;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import com.fasterxml.jackson.annotation.JsonProperty;

import jakarta.servlet.http.HttpSession;

@RestController
public class AuthController {
    private final String fileName = "eventTracker1"; //fileName is for calendars; in intended build each user only has 1 atendeeCalendar and may have 1 organizerCalendar
                                              //exists for future development regarding multiple calendars and/or downloading calendars.

    public record User(String ucid, String name, List<String> roles) {}

    public record Organizer(String ucid, String organization,
                            @JsonProperty("isOfficial") boolean isOfficial) {}

    // Everything we know about a person. For plain attendees, organization is null.
    // private record Account(String ucid, String name, String password, List<String> roles,
    //                        String organization, boolean isOfficial) {}

    public record LoginRequest(String ucid, String password) {}

    public record RegisterRequest(String ucid, String firstName, String lastName, String email,
                                  String phone, String password,
                                  @JsonProperty("isOrganizer") boolean isOrganizer,
                                  String organization) {}

    // private final List<Account> accounts = new CopyOnWriteArrayList<>(List.of(
    //     new Account("30000010", "Sam Lee", "pass", List.of("attendee"), null, false),
    //     new Account("30000001", "Alex Chen", "pass", List.of("attendee", "organizer"),
    //                 "Computer Science Club", false),
    //     new Account("30000002", "SU Events", "pass", List.of("organizer"),
    //                 "Students' Union", true)
    // ));

    private final JdbcTemplate jdbc;

    public AuthController(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @PostMapping("/api/auth/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest body, HttpSession session) {
        // Each query returns the person's full name if the UCID and password match a row,
        // and nothing if they don't. The two ? are filled with the UCID and password.
        List<String> attendeeNames = jdbc.queryForList( // query and turn results into a list
            "SELECT TRIM(firstName || ' ' || lastName) FROM attendee "
                + "WHERE UCID = ? AND accountPassword = ?", // concatenate a first and last name together with a space into a string
            String.class, body.ucid(), body.password()); // return a string, grab the ucid and password
        List<String> organizerNames = jdbc.queryForList(
            "SELECT TRIM(firstName || ' ' || lastName) FROM organizer "
                + "WHERE UCID = ? AND accountPassword = ?",
            String.class, body.ucid(), body.password());

        // Roles come from which tables had a match.
        List<String> roles = new ArrayList<>();
        if (!attendeeNames.isEmpty()) {
            roles.add("attendee"); 
        }
        // basically just assigning a role to the user
        if (!organizerNames.isEmpty()) {
            roles.add("organizer");
        }

        if (roles.isEmpty()) {
            return ResponseEntity.status(401).body(Map.of("message", "Invalid UCID or password."));
        } // failed login, a user needs a role

        String name = !attendeeNames.isEmpty() ? attendeeNames.get(0) : organizerNames.get(0); // grabs the display name based on role. ? : is shorthand for an if/else
        User user = new User(body.ucid(), name, roles); // creates a new session for the matching user
        session.setAttribute("user", user);
        return ResponseEntity.ok(user);
    }


    @PostMapping("/api/auth/register")
    public ResponseEntity<?> register(@RequestBody RegisterRequest body, HttpSession session) {
        // invalid inputs, i.e invalid UCID or lack of organization
        if (body.ucid() == null || !body.ucid().matches("\\d{8}")) {
            return ResponseEntity.status(400).body(Map.of("message", "UCID must be 8 digits."));
        }
        if (body.isOrganizer()
                && (body.organization() == null || body.organization().isBlank())) {
            return ResponseEntity.status(400)
                .body(Map.of("message", "Please enter your organization."));
        }

        try {
            // Everyone is an attendee.
            jdbc.update("INSERT INTO attendee (UCID, email, phoneNumber, accountPassword, "
                    + "firstName, lastName) VALUES (?, ?, ?, ?, ?, ?)",
                body.ucid(), body.email(), body.phone(), body.password(),
                body.firstName(), body.lastName());
            //all attendees have the default calendar
            jdbc.update("INSERT INTO attendee_calendar (UCID, fileName) VALUES (?, ?)",
                body.ucid(), "eventTracker1");

            // Organizers get a second row. New organizers are never "official" (isOfficial = 0).
            if (body.isOrganizer()) {
                jdbc.update("INSERT INTO organizer (UCID, email, phoneNumber, accountPassword, "
                        + "organizationName, isOfficial, firstName, lastName) "
                        + "VALUES (?, ?, ?, ?, ?, 0, ?, ?)",
                    body.ucid(), body.email(), body.phone(), body.password(),
                    body.organization().trim(), body.firstName(), body.lastName());
                jdbc.update("INSERT INTO organizer_calendar (UCID, fileName) VALUES (?, ?)",
                    body.ucid(), "eventTracker1");
            }
            // insertion is based on previously written insertion statements
        } catch (DuplicateKeyException e) {
            return ResponseEntity.status(409)
                .body(Map.of("message", "That UCID already has an account."));
        } catch (DataAccessException e) { // error handling
            return ResponseEntity.status(409)
                .body(Map.of("message", "Could not create the account."));
        }

        // registration was successful, create the user session
        List<String> roles = body.isOrganizer()
            ? List.of("attendee", "organizer")
            : List.of("attendee");
        String name = (body.firstName() + " " + body.lastName()).trim();
        User user = new User(body.ucid(), name, roles);
        session.setAttribute("user", user);
        return ResponseEntity.ok(user);
    }

    @GetMapping("/api/auth/me")
    public ResponseEntity<?> me(HttpSession session) {
        User user = (User) session.getAttribute("user");
        if (user == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Not logged in"));
        }
        return ResponseEntity.ok(user);
    }

    @PostMapping("/api/auth/logout")
    public ResponseEntity<Void> logout(HttpSession session) {
        session.invalidate();
        return ResponseEntity.noContent().build();
    }
    
    public record joinOrganizationRequest(String organization) {}
    @PostMapping("/api/auth/become-organizer")
    public ResponseEntity<?> becomeOrganizer(@RequestBody joinOrganizationRequest body, HttpSession session) {
        User user = (User) session.getAttribute("user");
        if (user == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Not logged in"));
        }
        if ((body.organization() == null || body.organization().isBlank())) {
            return ResponseEntity.status(400)
                .body(Map.of("message", "Please enter your organization."));
        }   
    
        try{
            String sql = """
            INSERT INTO organizer
                (UCID, email, phoneNumber, accountPassword,
                organizationName, isOfficial, firstName, lastName)
            SELECT UCID, email, phoneNumber, accountPassword,
                ?, 0, firstName, lastName
            FROM attendee
            WHERE UCID = ?
            """;
            jdbc.update(sql, body.organization().trim(),user.ucid());
            jdbc.update("INSERT INTO organizer_calendar (UCID, fileName) VALUES (?, ?)",
                user.ucid(), "eventTracker1");
             // insertion is based on previously written insertion statements
        } catch (DuplicateKeyException e) {
            return ResponseEntity.status(409)
                .body(Map.of("message", "That UCID already has an account."));
        } catch (DataAccessException e) { // error handling
            return ResponseEntity.status(409)
                .body(Map.of("message", "Could not create the account."));
        }
        List<String> roles = List.of("attendee", "organizer");
        user = new User(user.ucid(), user.name(), roles);
        session.setAttribute("user", user);
        return ResponseEntity.ok(user);
    }
        

    // The filter dropdown uses this. It's every account that has an organization.
    // @GetMapping("/api/organizers")
    // public List<Organizer> organizers() {
    //     List<Organizer> result = new ArrayList<>();
    //     for (Account a : accounts) {
    //         if (a.organization() != null) {
    //             result.add(new Organizer(a.ucid(), a.organization(), a.isOfficial()));
    //         }
    //     }
    //     return result;
    // }

    private List<Organizer> organizers() {
        String sql = "SELECT UCID, organizationName, isOfficial FROM organizer";
        return jdbc.query(sql, (rs, rowNum) -> new Organizer(
                rs.getString("UCID"),
                rs.getString("organizationName"),
                rs.getBoolean("isOfficial")
        ));
    }

    // Not an address. EventController calls this directly.
    public Optional<Organizer> findOrganizer(String ucid) {
        return organizers().stream().filter(o -> o.ucid().equals(ucid)).findFirst();
    }
}