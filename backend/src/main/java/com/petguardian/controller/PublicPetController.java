package com.petguardian.controller;

import com.petguardian.dto.PetPublicInfoDTO;
import com.petguardian.service.PublicPetService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/public/pets")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class PublicPetController {
    
    private final PublicPetService publicPetService;
    
    @GetMapping("/qr/{qrCode}")
    public ResponseEntity<PetPublicInfoDTO> getPetByQrCode(@PathVariable String qrCode) {
        PetPublicInfoDTO petInfo = publicPetService.getPetPublicInfoByQrCode(qrCode);
        return ResponseEntity.ok(petInfo);
    }
}
