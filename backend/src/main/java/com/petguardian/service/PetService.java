package com.petguardian.service;

import com.petguardian.model.entity.Pet;
import com.petguardian.repository.PetRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class PetService {

    private final PetRepository petRepository;
    private final com.petguardian.repository.UserRepository userRepository;
    private final HealthPassportService healthPassportService;

    @Transactional(readOnly = true)
    public List<Pet> getAllPets() {
        return petRepository.findAll();
    }

    @Transactional(readOnly = true)
    public Optional<Pet> getPetById(Long id) {
        return petRepository.findById(id);
    }

    @Transactional(readOnly = true)
    public List<Pet> getPetsByOwnerId(Long ownerId) {
        return petRepository.findByOwnerIdAndIsActiveTrue(ownerId);
    }

    @Transactional
    public Pet createPet(Pet pet) {
        if (pet.getOwnerId() == null) {
            throw new RuntimeException("Owner ID is required");
        }
        
        // Validate gender is provided
        if (pet.getGender() == null) {
            throw new RuntimeException("Gender is required");
        }
        
        // Validate date of birth is not in the future
        if (pet.getDateOfBirth() != null && pet.getDateOfBirth().isAfter(java.time.LocalDate.now())) {
            throw new RuntimeException("Date of birth cannot be in the future");
        }
        
        // Generate unique QR code
        String qrCode = generateUniqueQrCode();
        pet.setQrCode(qrCode);
        
        com.petguardian.model.entity.User owner = userRepository.findById(pet.getOwnerId())
            .orElseThrow(() -> new RuntimeException("Owner not found with id: " + pet.getOwnerId()));
            
        Pet savedPet = petRepository.save(pet);

        // Auto-create a Health Passport for this pet immediately
        com.petguardian.model.dto.PetPassportDTO passportDTO = new com.petguardian.model.dto.PetPassportDTO();
        passportDTO.setPetId(savedPet.getId());
        passportDTO.setPetName(savedPet.getName());
        passportDTO.setSpecies(savedPet.getSpecies());
        passportDTO.setBreed(savedPet.getBreed());
        passportDTO.setDateOfBirth(savedPet.getDateOfBirth());
        if (savedPet.getWeight() != null) {
            passportDTO.setWeight(String.valueOf(savedPet.getWeight()));
        }
        passportDTO.setColor(savedPet.getColor());
        passportDTO.setOwnerName(owner.getFullName() != null && !owner.getFullName().trim().isEmpty() ? owner.getFullName() : owner.getUsername());
        
        // Copy emergency information to passport
        passportDTO.setBloodType(savedPet.getBloodType());
        passportDTO.setKnownDrugAllergies(savedPet.getAllergies());
        passportDTO.setSpecialInstructions(savedPet.getEmergencyNotes());
        passportDTO.setEmergencyContact(savedPet.getEmergencyContact());
        
        healthPassportService.createPassport(passportDTO);

        return savedPet;
    }

    @Transactional
    public Pet updatePet(Long id, Pet petDetails) {
        Pet pet = petRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Pet not found with id: " + id));

        if (petDetails.getName() != null) pet.setName(petDetails.getName());
        if (petDetails.getSpecies() != null) pet.setSpecies(petDetails.getSpecies());
        if (petDetails.getBreed() != null) pet.setBreed(petDetails.getBreed());
        if (petDetails.getDateOfBirth() != null) {
            // Validate date of birth is not in the future
            if (petDetails.getDateOfBirth().isAfter(java.time.LocalDate.now())) {
                throw new RuntimeException("Date of birth cannot be in the future");
            }
            pet.setDateOfBirth(petDetails.getDateOfBirth());
        }
        if (petDetails.getAge() != null) pet.setAge(petDetails.getAge());
        if (petDetails.getGender() != null) pet.setGender(petDetails.getGender());
        if (petDetails.getBloodType() != null) pet.setBloodType(petDetails.getBloodType());
        if (petDetails.getWeight() != null) pet.setWeight(petDetails.getWeight());
        if (petDetails.getColor() != null) pet.setColor(petDetails.getColor());
        if (petDetails.getMicrochipNumber() != null) pet.setMicrochipNumber(petDetails.getMicrochipNumber());
        if (petDetails.getImageUrl() != null) pet.setImageUrl(petDetails.getImageUrl());
        if (petDetails.getStatus() != null) pet.setStatus(petDetails.getStatus());
        if (petDetails.getAllergies() != null) pet.setAllergies(petDetails.getAllergies());
        if (petDetails.getEmergencyNotes() != null) pet.setEmergencyNotes(petDetails.getEmergencyNotes());
        if (petDetails.getEmergencyContact() != null) pet.setEmergencyContact(petDetails.getEmergencyContact());

        return petRepository.save(pet);
    }

    @Transactional
    public void deletePet(Long id) {
        Pet pet = petRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Pet not found with id: " + id));
        pet.setIsActive(false);
        petRepository.save(pet);
    }
    
    @Transactional
    public Pet generateQrCodeForPet(Long id) {
        Pet pet = petRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Pet not found with id: " + id));
        
        if (pet.getQrCode() == null || pet.getQrCode().isEmpty()) {
            String qrCode = generateUniqueQrCode();
            pet.setQrCode(qrCode);
            return petRepository.save(pet);
        }
        
        return pet;
    }
    
    private String generateUniqueQrCode() {
        String qrCode;
        do {
            qrCode = java.util.UUID.randomUUID().toString().replace("-", "").substring(0, 16);
        } while (petRepository.findByQrCode(qrCode).isPresent());
        return qrCode;
    }
}
