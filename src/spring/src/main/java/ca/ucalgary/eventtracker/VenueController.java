package ca.ucalgary.eventtracker;

import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

// effectively the same as keyword controller
@RestController
public class VenueController {

    record Venue(String venueName, String address, int capacity) {}
    
    @GetMapping("/api/venues")
    public List<Venue> venues() {
        return List.of(
            new Venue("ICT 102", "ICT Building", 60),
            new Venue("MacHall Ballroom", "MacEwan Hall", 400),
            new Venue("Science A 101", "Science A", 150)
        );
    }
}
