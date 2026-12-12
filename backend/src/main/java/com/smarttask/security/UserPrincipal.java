package com.smarttask.security;

import com.smarttask.common.Enums.RoleName;
import com.smarttask.users.UserEntity;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;
import java.util.HashSet;
import java.util.Set;

public class UserPrincipal implements UserDetails {
    private final Long id;
    private final String email;
    private final String username;
    private final String password;
    private final boolean active;
    private final boolean suspended;
    private final Set<String> roleNames;
    private final Set<GrantedAuthority> authorities;

    public UserPrincipal(UserEntity user) {
        this.id = user.getId();
        this.email = user.getEmail();
        this.username = user.getUsername();
        this.password = user.getPasswordHash();
        this.active = user.isActive();
        this.suspended = user.isSuspended();
        this.roleNames = new HashSet<>();
        this.authorities = new HashSet<>();
        user.getRoles().forEach(role -> {
            roleNames.add(role.getName());
            authorities.add(new SimpleGrantedAuthority("ROLE_" + role.getName()));
            role.getPermissions().forEach(p -> authorities.add(new SimpleGrantedAuthority(p.getCode())));
        });
    }

    public Long getId() { return id; }
    public String getEmail() { return email; }
    public Set<String> getRoleNames() { return roleNames; }
    public boolean hasRole(RoleName role) { return roleNames.contains(role.name()); }
    public boolean isSuspended() { return suspended; }

    @Override public Collection<? extends GrantedAuthority> getAuthorities() { return authorities; }
    @Override public String getPassword() { return password; }
    @Override public String getUsername() { return email; }
    @Override public boolean isAccountNonExpired() { return true; }
    @Override public boolean isAccountNonLocked() { return !suspended; }
    @Override public boolean isCredentialsNonExpired() { return true; }
    @Override public boolean isEnabled() { return active && !suspended; }
}
