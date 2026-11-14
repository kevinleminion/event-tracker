package ca.ucalgary.eventtracker;

import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController // tells Spring that this class answers web requests
public class KeywordController {
    
    @GetMapping("/api/keywords") // whenever this address is requested run the method below
    public List<String> keywords() {
        return List.of("tech", "games", "music");
    }
}
