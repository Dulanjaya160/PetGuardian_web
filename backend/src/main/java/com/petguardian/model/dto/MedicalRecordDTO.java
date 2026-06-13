package com.petguardian.model.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Size;
import lombok.Data;
import java.time.LocalDate;
import java.util.List;

@Data
public class MedicalRecordDTO {
    private Long id;

    @PastOrPresent(message = "Medical record date cannot be in the future")
    private LocalDate date;

    private String type; // checkup, surgery, illness, injury

    @NotBlank(message = "Title is required")
    @Size(max = 200, message = "Title must be less than 200 characters")
    private String title;

    @Size(max = 2000, message = "Description must be less than 2000 characters")
    private String description;

    private String veterinarian;
    private List<String> medications;
}
