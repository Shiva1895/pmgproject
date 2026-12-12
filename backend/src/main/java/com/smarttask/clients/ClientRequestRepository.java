package com.smarttask.clients;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ClientRequestRepository extends JpaRepository<ClientRequestEntity, Long> {
    List<ClientRequestEntity> findByClientIdOrderByCreatedAtDesc(Long clientId);
    List<ClientRequestEntity> findAllByOrderByCreatedAtDesc();
}
