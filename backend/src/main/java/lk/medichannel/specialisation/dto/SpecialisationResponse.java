
package lk.medichannel.specialisation.dto;

import java.time.OffsetDateTime;

public class SpecialisationResponse {

    private Long id;
    private String name;
    private String description;
    private boolean active;
    private OffsetDateTime createdAt;

    public SpecialisationResponse() {
    }

    public SpecialisationResponse(
            Long id,
            String name,
            String description,
            boolean active,
            OffsetDateTime createdAt) {

        this.id = id;
        this.name = name;
        this.description = description;
        this.active = active;
        this.createdAt = createdAt;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(OffsetDateTime createdAt) {
        this.createdAt = createdAt;
    }
}
