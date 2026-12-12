package com.smarttask.security;

import com.smarttask.users.UserEntity;
import com.smarttask.users.UserRepository;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
public class CustomUserDetailsService implements UserDetailsService {
    private final UserRepository userRepository;

    public CustomUserDetailsService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    public UserDetails loadUserByUsername(String emailOrUsername) throws UsernameNotFoundException {
        UserEntity user = userRepository.findByEmailIgnoreCase(emailOrUsername)
                .or(() -> userRepository.findByUsernameIgnoreCase(emailOrUsername))
                .orElseThrow(() -> new UsernameNotFoundException("User not found: " + emailOrUsername));
        return new UserPrincipal(user);
    }

    public UserPrincipal loadById(Long id) {
        UserEntity user = userRepository.findById(id)
                .orElseThrow(() -> new UsernameNotFoundException("User not found: " + id));
        return new UserPrincipal(user);
    }
}
