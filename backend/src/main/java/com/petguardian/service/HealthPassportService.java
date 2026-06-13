package com.petguardian.service;

import com.petguardian.model.dto.AllergyDTO;
import com.petguardian.model.dto.MedicalRecordDTO;
import com.petguardian.model.dto.PetPassportDTO;
import com.petguardian.model.dto.VaccinationDTO;
import com.petguardian.model.entity.Allergy;
import com.petguardian.model.entity.MedicalRecord;
import com.petguardian.model.entity.PetPassport;
import com.petguardian.model.entity.Vaccination;
import com.petguardian.repository.AllergyRepository;
import com.petguardian.repository.MedicalRecordRepository;
import com.petguardian.repository.PetPassportRepository;
import com.petguardian.repository.VaccinationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class HealthPassportService {

    private final PetPassportRepository passportRepository;
    private final VaccinationRepository vaccinationRepository;
    private final AllergyRepository allergyRepository;
    private final MedicalRecordRepository medicalRecordRepository;
    private final com.petguardian.repository.PetRepository petRepository;
    private final com.petguardian.repository.UserRepository userRepository;

    @Transactional(readOnly = true)
    public List<PetPassportDTO> getAllPassports() {
        return passportRepository.findAll().stream()
                .map(this::mapToDTO)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public PetPassportDTO getPassportById(Long id) {
        PetPassport passport = passportRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Passport not found"));
        return mapToDTO(passport);
    }

    @Transactional
    public PetPassportDTO getPassportByPetId(Long petId) {
        return passportRepository.findByPetId(petId)
                .map(this::mapToDTO)
                .orElseGet(() -> {
                    com.petguardian.model.entity.Pet pet = petRepository.findById(petId)
                            .orElseThrow(() -> new RuntimeException("Pet not found with id: " + petId));

                    com.petguardian.model.entity.User owner = null;
                    if (pet.getOwnerId() != null) {
                        owner = userRepository.findById(pet.getOwnerId()).orElse(null);
                    }
                    String ownerName = (owner != null && owner.getFullName() != null
                            && !owner.getFullName().trim().isEmpty())
                                    ? owner.getFullName()
                                    : (owner != null ? owner.getUsername() : "Legacy Owner");

                    PetPassport newPassport = new PetPassport();
                    newPassport.setPetId(petId);
                    newPassport.setPetName(pet.getName());
                    newPassport.setSpecies(pet.getSpecies());
                    newPassport.setBreed(pet.getBreed());
                    newPassport.setDateOfBirth(pet.getDateOfBirth());
                    if (pet.getWeight() != null) {
                        newPassport.setWeight(String.valueOf(pet.getWeight()));
                    }
                    newPassport.setColor(pet.getColor());
                    newPassport.setOwnerName(ownerName);

                    PetPassport saved = passportRepository.save(newPassport);
                    return mapToDTO(saved);
                });
    }

    @Transactional
    public PetPassportDTO createPassport(PetPassportDTO dto) {
        PetPassport passport = new PetPassport();
        mapToEntity(dto, passport);

        // Map initial collections if provided
        if (dto.getVaccinations() != null) {
            dto.getVaccinations().forEach(vDto -> {
                Vaccination v = new Vaccination();
                mapVaccToEntity(vDto, v);
                passport.addVaccination(v);
            });
        }
        if (dto.getAllergies() != null) {
            dto.getAllergies().forEach(aDto -> {
                Allergy a = new Allergy();
                mapAllergyToEntity(aDto, a);
                passport.addAllergy(a);
            });
        }
        if (dto.getMedicalRecords() != null) {
            dto.getMedicalRecords().forEach(mDto -> {
                MedicalRecord m = new MedicalRecord();
                mapMedicalRecordToEntity(mDto, m);
                passport.addMedicalRecord(m);
            });
        }

        PetPassport saved = passportRepository.save(passport);
        return mapToDTO(saved);
    }

    @Transactional
    public PetPassportDTO updatePassport(Long id, PetPassportDTO dto) {
        PetPassport passport = passportRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Passport not found"));
        mapToEntity(dto, passport);
        // Only updates main passport fields, separate methods handle the collections
        PetPassport saved = passportRepository.save(passport);
        return mapToDTO(saved);
    }

    @Transactional
    public void deletePassport(Long id) {
        passportRepository.deleteById(id);
    }

    // --- Sub-resource Operations ---

    @Transactional
    public void addVaccination(Long passportId, VaccinationDTO dto) {
        PetPassport passport = passportRepository.findById(passportId).orElseThrow();
        Vaccination v = new Vaccination();
        mapVaccToEntity(dto, v);
        passport.addVaccination(v);
        passportRepository.save(passport);
    }

    @Transactional
    public void updateVaccination(Long id, VaccinationDTO dto) {
        Vaccination v = vaccinationRepository.findById(id).orElseThrow();
        mapVaccToEntity(dto, v);
        vaccinationRepository.save(v);
    }

    @Transactional
    public void deleteVaccination(Long id) {
        vaccinationRepository.deleteById(id);
    }

    @Transactional
    public void addAllergy(Long passportId, AllergyDTO dto) {
        PetPassport passport = passportRepository.findById(passportId).orElseThrow();
        Allergy a = new Allergy();
        mapAllergyToEntity(dto, a);
        passport.addAllergy(a);
        passportRepository.save(passport);
    }

    @Transactional
    public void updateAllergy(Long id, AllergyDTO dto) {
        Allergy a = allergyRepository.findById(id).orElseThrow();
        mapAllergyToEntity(dto, a);
        allergyRepository.save(a);
    }

    @Transactional
    public void deleteAllergy(Long id) {
        allergyRepository.deleteById(id);
    }

    @Transactional
    public void addMedicalRecord(Long passportId, MedicalRecordDTO dto) {
        PetPassport passport = passportRepository.findById(passportId).orElseThrow();
        MedicalRecord m = new MedicalRecord();
        mapMedicalRecordToEntity(dto, m);
        passport.addMedicalRecord(m);
        passportRepository.save(passport);
    }

    @Transactional
    public void updateMedicalRecord(Long id, MedicalRecordDTO dto) {
        MedicalRecord m = medicalRecordRepository.findById(id).orElseThrow();
        mapMedicalRecordToEntity(dto, m);
        medicalRecordRepository.save(m);
    }

    @Transactional
    public void deleteMedicalRecord(Long id) {
        medicalRecordRepository.deleteById(id);
    }

    // --- Mapping Helpers ---

    private void mapToEntity(PetPassportDTO dto, PetPassport e) {
        if (dto.getPetId() != null) {
            e.setPetId(dto.getPetId());
        }
        if (dto.getPetName() != null)
            e.setPetName(dto.getPetName());
        if (dto.getSpecies() != null)
            e.setSpecies(dto.getSpecies());
        if (dto.getBreed() != null)
            e.setBreed(dto.getBreed());
        if (dto.getDateOfBirth() != null)
            e.setDateOfBirth(dto.getDateOfBirth());
        if (dto.getWeight() != null)
            e.setWeight(dto.getWeight());
        if (dto.getColor() != null)
            e.setColor(dto.getColor());
        if (dto.getOwnerName() != null)
            e.setOwnerName(dto.getOwnerName());
        if (dto.getOwnerPhone() != null)
            e.setOwnerPhone(dto.getOwnerPhone());
        if (dto.getVetName() != null)
            e.setVetName(dto.getVetName());
        if (dto.getVetClinic() != null)
            e.setVetClinic(dto.getVetClinic());
        if (dto.getVetPhone() != null)
            e.setVetPhone(dto.getVetPhone());
        // Emergency mapping
        if (dto.getBloodType() != null)
            e.setBloodType(dto.getBloodType());
        if (dto.getMicrochipId() != null)
            e.setMicrochipId(dto.getMicrochipId());
        if (dto.getKnownDrugAllergies() != null)
            e.setKnownDrugAllergies(dto.getKnownDrugAllergies());
        if (dto.getCurrentMedications() != null)
            e.setCurrentMedications(dto.getCurrentMedications());
        if (dto.getSpecialInstructions() != null)
            e.setSpecialInstructions(dto.getSpecialInstructions());
        if (dto.getEmergencyContact() != null)
            e.setEmergencyContact(dto.getEmergencyContact());
    }

    private PetPassportDTO mapToDTO(PetPassport e) {
        PetPassportDTO dto = new PetPassportDTO();
        dto.setId(e.getId());
        dto.setPetId(e.getPetId());
        dto.setPetName(e.getPetName());
        dto.setSpecies(e.getSpecies());
        dto.setBreed(e.getBreed());
        dto.setDateOfBirth(e.getDateOfBirth());
        dto.setWeight(e.getWeight());
        dto.setColor(e.getColor());
        dto.setOwnerName(e.getOwnerName());
        dto.setOwnerPhone(e.getOwnerPhone());
        dto.setVetName(e.getVetName());
        dto.setVetClinic(e.getVetClinic());
        dto.setVetPhone(e.getVetPhone());
        dto.setBloodType(e.getBloodType());
        dto.setMicrochipId(e.getMicrochipId());
        dto.setKnownDrugAllergies(e.getKnownDrugAllergies());
        dto.setCurrentMedications(e.getCurrentMedications());
        dto.setSpecialInstructions(e.getSpecialInstructions());
        dto.setEmergencyContact(e.getEmergencyContact());

        if (e.getVaccinations() != null) {
            dto.setVaccinations(e.getVaccinations().stream().map(this::mapVaccToDTO).collect(Collectors.toList()));
        }
        if (e.getAllergies() != null) {
            dto.setAllergies(e.getAllergies().stream().map(this::mapAllergyToDTO).collect(Collectors.toList()));
        }
        if (e.getMedicalRecords() != null) {
            dto.setMedicalRecords(
                    e.getMedicalRecords().stream().map(this::mapMedicalRecordToDTO).collect(Collectors.toList()));
        }
        return dto;
    }

    private void mapVaccToEntity(VaccinationDTO dto, Vaccination e) {
        if (dto.getVaccineName() != null)
            e.setVaccineName(dto.getVaccineName());
        if (dto.getAdministeredDate() != null)
            e.setAdministeredDate(dto.getAdministeredDate());
        if (dto.getNextDueDate() != null)
            e.setNextDueDate(dto.getNextDueDate());
        if (dto.getProvider() != null)
            e.setProvider(dto.getProvider());
        if (dto.getBatchNumber() != null)
            e.setBatchNumber(dto.getBatchNumber());
        if (dto.getNotes() != null)
            e.setNotes(dto.getNotes());
        if (dto.getStatus() != null)
            e.setStatus(dto.getStatus());
    }

    private VaccinationDTO mapVaccToDTO(Vaccination e) {
        VaccinationDTO dto = new VaccinationDTO();
        dto.setId(e.getId());
        dto.setVaccineName(e.getVaccineName());
        dto.setAdministeredDate(e.getAdministeredDate());
        dto.setNextDueDate(e.getNextDueDate());
        dto.setProvider(e.getProvider());
        dto.setBatchNumber(e.getBatchNumber());
        dto.setNotes(e.getNotes());
        dto.setStatus(e.getStatus());
        return dto;
    }

    private void mapAllergyToEntity(AllergyDTO dto, Allergy e) {
        if (dto.getType() != null)
            e.setType(dto.getType());
        if (dto.getName() != null)
            e.setName(dto.getName());
        if (dto.getSeverity() != null)
            e.setSeverity(dto.getSeverity());
        if (dto.getNotes() != null)
            e.setNotes(dto.getNotes());
    }

    private AllergyDTO mapAllergyToDTO(Allergy e) {
        AllergyDTO dto = new AllergyDTO();
        dto.setId(e.getId());
        dto.setType(e.getType());
        dto.setName(e.getName());
        dto.setSeverity(e.getSeverity());
        dto.setNotes(e.getNotes());
        return dto;
    }

    private void mapMedicalRecordToEntity(MedicalRecordDTO dto, MedicalRecord e) {
        if (dto.getDate() != null)
            e.setDate(dto.getDate());
        if (dto.getType() != null)
            e.setType(dto.getType());
        if (dto.getTitle() != null)
            e.setTitle(dto.getTitle());
        if (dto.getDescription() != null)
            e.setDescription(dto.getDescription());
        if (dto.getVeterinarian() != null)
            e.setVeterinarian(dto.getVeterinarian());
        if (dto.getMedications() != null)
            e.setMedications(dto.getMedications());
    }

    private MedicalRecordDTO mapMedicalRecordToDTO(MedicalRecord e) {
        MedicalRecordDTO dto = new MedicalRecordDTO();
        dto.setId(e.getId());
        dto.setDate(e.getDate());
        dto.setType(e.getType());
        dto.setTitle(e.getTitle());
        dto.setDescription(e.getDescription());
        dto.setVeterinarian(e.getVeterinarian());
        dto.setMedications(e.getMedications());
        return dto;
    }
}
