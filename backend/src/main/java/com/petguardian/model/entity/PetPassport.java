package com.petguardian.model.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "pet_passports")
@Getter
@Setter
public class PetPassport {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "pet_id")
    private Long petId;

    @NotBlank
    @Column(name = "pet_name", nullable = false, length = 100)
    private String petName;

    @Column(name = "species", length = 50)
    private String species;

    @Column(name = "breed", length = 100)
    private String breed;

    @Column(name = "date_of_birth")
    private LocalDate dateOfBirth;

    @Column(name = "weight", length = 20)
    private String weight;

    @Column(name = "color", length = 100)
    private String color;

    @NotBlank
    @Column(name = "owner_name", nullable = false, length = 150)
    private String ownerName;

    @Column(name = "owner_phone", length = 50)
    private String ownerPhone;

    @Column(name = "vet_name", length = 150)
    private String vetName;

    @Column(name = "vet_clinic", length = 150)
    private String vetClinic;

    @Column(name = "vet_phone", length = 50)
    private String vetPhone;

    // Emergency Info flattened
    @Column(name = "blood_type", length = 20)
    private String bloodType;

    @Column(name = "microchip_id", length = 100)
    private String microchipId;

    @Column(name = "known_drug_allergies", length = 1000)
    private String knownDrugAllergies;

    @Column(name = "current_medications", length = 1000)
    private String currentMedications;

    @Lob
    @Column(name = "special_instructions", columnDefinition = "LONGTEXT")
    private String specialInstructions;

    @Column(name = "emergency_contact", length = 150)
    private String emergencyContact;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }

    @OneToMany(mappedBy = "petPassport", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Vaccination> vaccinations = new ArrayList<>();

    @OneToMany(mappedBy = "petPassport", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Allergy> allergies = new ArrayList<>();

    @OneToMany(mappedBy = "petPassport", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<MedicalRecord> medicalRecords = new ArrayList<>();

    public void addVaccination(Vaccination vaccination) {
        vaccinations.add(vaccination);
        vaccination.setPetPassport(this);
    }

    public void addAllergy(Allergy allergy) {
        allergies.add(allergy);
        allergy.setPetPassport(this);
    }

    public void addMedicalRecord(MedicalRecord record) {
        medicalRecords.add(record);
        record.setPetPassport(this);
    }
}
