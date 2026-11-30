package lk.medichannel.room.controller;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import lk.medichannel.room.entity.Room;
import lk.medichannel.room.repository.RoomRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/rooms")
@Validated
public class RoomController {

    private final RoomRepository rooms;

    public RoomController(RoomRepository rooms) {
        this.rooms = rooms;
    }

    @GetMapping
    public List<Room> getRooms() {
        return rooms.findAll();
    }

    @GetMapping("/active")
    public List<Room> getActiveRooms() {
        return rooms.findByActiveTrue();
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('MANAGER', 'ADMIN')")
    public ResponseEntity<Room> create(@Valid @RequestBody Room request) {
        String name = normalizeName(request.getRoomName());
        if (rooms.existsByRoomNameIgnoreCase(name)) {
            throw new IllegalArgumentException("Room name already exists.");
        }

        request.setId(null);
        request.setRoomName(name);
        request.setActive(true);
        return ResponseEntity.status(HttpStatus.CREATED).body(rooms.save(request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('MANAGER', 'ADMIN')")
    public Room update(
            @Positive @PathVariable Long id,
            @Valid @RequestBody Room request) {

        Room room = rooms.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Room not found with ID: " + id));
        String name = normalizeName(request.getRoomName());

        if (!room.getRoomName().equalsIgnoreCase(name)
                && rooms.existsByRoomNameIgnoreCase(name)) {
            throw new IllegalArgumentException("Room name already exists.");
        }

        room.setRoomName(name);
        room.setLocation(request.getLocation());
        room.setActive(request.isActive());
        return rooms.save(room);
    }

    @PatchMapping("/{id}/active")
    @PreAuthorize("hasAnyRole('MANAGER', 'ADMIN')")
    public Room setActive(
            @Positive @PathVariable Long id,
            @RequestParam boolean value) {

        Room room = rooms.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Room not found with ID: " + id));
        room.setActive(value);
        return rooms.save(room);
    }

    private String normalizeName(String name) {
        if (name == null || name.isBlank()) {
            throw new IllegalArgumentException("Room name is required.");
        }
        return name.trim();
    }
}
