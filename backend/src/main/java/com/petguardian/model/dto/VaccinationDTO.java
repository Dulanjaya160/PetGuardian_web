package com.petguardian.model.dto;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.PastOrPresent;
import lombok.Data;
import java.time.LocalDate;

@Data
public class VaccinationDTO {
    private Long id;

    @NotBlank(message = "Vaccine name is required")
    private String vaccineName;

    @PastOrPresent(message = "Administered date cannot be in the future")
    private LocalDate administeredDate;

    private LocalDate nextDueDate;

    private String provider;
    private String batchNumber;
    private String notes;
    private String status;

    @AssertTrue(message = "Next due date must be after the administered date")
    public boolean isNextDueDateValid() {
        if (administeredDate == null || nextDueDate == null) return true;
        return nextDueDate.isAfter(administeredDate);
    }
}
