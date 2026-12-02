package org.example.controllers;

import org.example.models.RackModule;
import org.example.daos.RackModuleDao;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@CrossOrigin
@RequestMapping("/api/rack-modules")
@PreAuthorize("isAuthenticated()")
public class RackModuleController {
    @Autowired
    private RackModuleDao rackModuleDao;

    // Get all active rack modules from all users ADMIN ONLY
    @GetMapping
    @PreAuthorize("hasAuthority('ADMIN')")
    public List<RackModule> getAll() { return rackModuleDao.getAllRackModules(); }

    /*
    Gets active rack by username
    Had to add isAuthenticated() guard because when an unauthenticated request hits /api/rack-modules/user/user,
    Spring Security sets principal to the String "anonymousUser" instead of a JwtUser object throwing a 500 error
    instead of denying access with a 401/403
    */
    @PreAuthorize("isAuthenticated() and (hasAuthority('ADMIN') or #username.equalsIgnoreCase(principal.username))")
    @GetMapping("/user/{username}")
    public List<RackModule> getByUsername(@PathVariable String username) {
        return rackModuleDao.getRackModulesByUsername(username);
    }

    // Get rack module by instance ID (gets a specific module in an active rack)
    @GetMapping(path = "/{instanceId}")
    public RackModule getById(@PathVariable String instanceId, Authentication auth) {
        RackModule existing = rackModuleDao.getRackModuleByInstanceId(instanceId);
        if (existing == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Rack module not found");
        }
        if (!isAdminOrOwner(auth, existing.getUsername())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied");
        }
        return existing;
    }

    // Add rack module to active rack
    @ResponseStatus(HttpStatus.CREATED)
    @PostMapping
    public RackModule add(@RequestBody RackModule rackModule, Authentication auth) {
        boolean isAdmin = auth != null && auth.getAuthorities().stream().anyMatch(a -> "ADMIN".equalsIgnoreCase(a.getAuthority()));
        if (!isAdmin && auth != null) {
            rackModule.setUsername(auth.getName());
        }
        return rackModuleDao.addModuleToRackModules(rackModule);
    }

    // Delete rack module from active rack
    @DeleteMapping(path = "/{instanceId}")
    public int delete(@PathVariable String instanceId, Authentication auth) {
        RackModule existing = rackModuleDao.getRackModuleByInstanceId(instanceId);
        if (existing == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Rack module not found");
        }
        if (!isAdminOrOwner(auth, existing.getUsername())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied");
        }
        return rackModuleDao.deleteModuleFromRackModules(instanceId);
    }

    // Update rack module calibration
    @PutMapping(path = "/{instanceId}")
    public RackModule calibrate(@PathVariable String instanceId, @RequestBody RackModule rackModule, Authentication auth) {
        RackModule existing = rackModuleDao.getRackModuleByInstanceId(instanceId);
        if (existing == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Rack module not found");
        }
        if (!isAdminOrOwner(auth, existing.getUsername())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied");
        }
        boolean isAdmin = auth != null && auth.getAuthorities().stream().anyMatch(a -> "ADMIN".equalsIgnoreCase(a.getAuthority()));
        if (!isAdmin) {
            // Sets username in case it is missing or different in the body
            rackModule.setUsername(existing.getUsername());
        }
        // Sets instance ID from URL path in case it is missing or different in the body
        rackModule.setInstanceId(instanceId);
        return rackModuleDao.updateRackModuleCalibration(instanceId, rackModule);
    }

    // Helper function to check if user is admin or owner
    private boolean isAdminOrOwner(Authentication auth, String ownerUsername) {
        if (auth == null || ownerUsername == null) return false;
        boolean isAdmin = auth.getAuthorities().stream()
                .anyMatch(a -> "ADMIN".equalsIgnoreCase(a.getAuthority()));
        return isAdmin || ownerUsername.equalsIgnoreCase(auth.getName());
    }
}
