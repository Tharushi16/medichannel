
package lk.medichannel.room.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

@Entity
@Table(name = "rooms")
public class Room {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank(message = "Room name is required")
    @Size(max = 100, message = "Room name cannot exceed 100 characters")
    @Column(name = "room_name", nullable = false, unique = true, length = 100)
    private String roomName;

    @Size(max = 150, message = "Room location cannot exceed 150 characters")
    @Column(name = "location", length = 150)
    private String location;

    @Column(name = "is_active", nullable = false)
    private boolean active = true;

    public Room() {
    }

    public Room(String roomName, String location, boolean active) {
        this.roomName = roomName;
        this.location = location;
        this.active = active;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getRoomName() {
        return roomName;
    }

    public void setRoomName(String roomName) {
        this.roomName = roomName;
    }

    public String getLocation() {
        return location;
    }

    public void setLocation(String location) {
        this.location = location;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }
}
