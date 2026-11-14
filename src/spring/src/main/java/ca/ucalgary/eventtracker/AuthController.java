package ca.ucalgary.eventtracker;

import jakarta.servlet.http.HttpSession;
import java.util.List;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class AuthController {

    // what gets sent to the frontend
    public record User(String ucid, String name, List<String> roles) {}

    // What we keep privately for now. Oracle will replace this later.
    private record Account(String ucid, String name, String password, List<String> roles) {}

    // What the front end sends when logging in: {"ucid": "...", "password": "..."}
    public record LoginRequest(String ucid, String password) {}

    // Test data
    private final List<Account> accounts = List.of(
        new Account("30000010", "Sam Lee", "pass", List.of("attendee")),
        new Account("30000001", "Alex Chen", "pass", List.of("attendee", "organizer")),
        new Account("30000002", "SU Events", "pass", List.of("organizer"))
    );

    // runs this function when requested
    @PostMapping("/api/auth/login")
    // returns a ResponseEntity, allowing for custom HTTP codes
    public ResponseEntity<?> login(@RequestBody LoginRequest body, HttpSession session) {
        // see if what the user entered matches a recorded account
        for (Account a : accounts) {
            if (a.ucid().equals(body.ucid()) && a.password().equals(body.password())) {
                // make a user object (exluding the password)
                User user = new User(a.ucid(), a.name(), a.roles());
                session.setAttribute("user", user);   // remember them on the server
                // return an "ok" with the user as the body
                return ResponseEntity.ok(user);
            }
        }
        // doesnt match any recorded information
        return ResponseEntity.status(401).body(Map.of("message", "Invalid UCID or password."));
    }

    // READ method to ask if a user is already logged in
    @GetMapping("/api/auth/me")
    public ResponseEntity<?> me(HttpSession session) {
        // returns a user attribute if logged in
        User user = (User) session.getAttribute("user");
        if (user == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Not logged in"));
        }
        return ResponseEntity.ok(user);
    }

    @PostMapping("/api/auth/logout")
    public ResponseEntity<Void> logout(HttpSession session) {
        session.invalidate();                          // forget them
        return ResponseEntity.noContent().build();     // 204: done, nothing to send back
    }
}