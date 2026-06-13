package com.petguardian.service;

import com.petguardian.dto.PetPublicInfoDTO;
import com.petguardian.model.entity.Pet;
import com.petguardian.model.entity.User;
import com.petguardian.repository.PetRepository;
import com.petguardian.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class PublicPetService {
    
    private final PetRepository petRepository;
    private final UserRepository userRepository;
    
    @Transactional(readOnly = true)
    public PetPublicInfoDTO getPetPublicInfoByQrCode(String qrCode) {
        Pet pet = petRepository.findByQrCode(qrCode)
                .orElseThrow(() -> new RuntimeException("Pet not found with QR code: " + qrCode));
        
        User owner = userRepository.findById(pet.getOwnerId())
                .orElseThrow(() -> new RuntimeException("Owner not found"));
        
        PetPublicInfoDTO dto = new PetPublicInfoDTO();
        dto.setId(pet.getId());
        dto.setName(pet.getName());
        dto.setSpecies(pet.getSpecies());
        dto.setBreed(pet.getBreed());
        dto.setAge(pet.getAge());
        dto.setGender(pet.getGender() != null ? pet.getGender().toString() : "UNKNOWN");
        dto.setBloodType(pet.getBloodType());
        dto.setImageUrl(pet.getImageUrl());
        
        // Owner information
        dto.setOwnerName(owner.getFullName() != null && !owner.getFullName().trim().isEmpty() 
                ? owner.getFullName() : owner.getUsername());
        dto.setOwnerPhone(owner.getPhoneNumber());
        dto.setOwnerAddress(owner.getAddress() != null ? owner.getAddress() : "Not provided");
        
        return dto;
    }
}
