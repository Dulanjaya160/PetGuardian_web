package com.petguardian.dto;

import lombok.Data;

@Data
public class PetPublicInfoDTO {
    private Long id;
    private String name;
    private String species;
    private String breed;
    private Integer age;
    private String gender;
    private String bloodType;
    private String imageUrl;
    
    // Owner information
    private String ownerName;
    private String ownerPhone;
    private String ownerAddress;
}
