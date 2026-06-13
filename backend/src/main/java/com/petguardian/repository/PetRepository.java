package com.petguardian.repository;

import com.petguardian.model.entity.Pet;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface PetRepository extends JpaRepository<Pet, Long> {
    List<Pet> findByOwnerId(Long ownerId);
    List<Pet> findByOwnerIdAndIsActiveTrue(Long ownerId);
    Optional<Pet> findByQrCode(String qrCode);
}
