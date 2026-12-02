package org.example.controllers;

import org.example.models.SavedPatch;
import org.example.daos.SavedPatchDao;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@CrossOrigin
@RequestMapping("/api/saved-patches")
@PreAuthorize("isAuthenticated()")
public class SavedPatchController {
    @Autowired
    private SavedPatchDao savedPatchDao;

    // Get all saved patches from all users ADMIN ONLY
    @PreAuthorize("hasAuthority('ADMIN')")
    @GetMapping
    public List<SavedPatch> getAll() { return savedPatchDao.getAllSavedPatches(); }

    @PreAuthorize("permitAll()")
    // Get all public saved patches for Patch Vault
    @GetMapping(path = "/public")
    public List<SavedPatch> getAllPublic() { return savedPatchDao.getAllPublicSavedPatches(); }

    /*
    Get saved patches by username
    Had to add isAuthenticated() guard because when an unauthenticated request hits /api/saved-patches/user/user,
    Spring Security sets principal to the String "anonymousUser" instead of a JwtUser object throwing a 500 error
    instead of denying access with a 401/403
    */
    @PreAuthorize("isAuthenticated() and (hasAuthority('ADMIN') or #username.equalsIgnoreCase(principal.username))")
    @GetMapping(path = "/user/{username}")
    public List<SavedPatch> getByUsername(@PathVariable String username) {
        return savedPatchDao.getSavedPatchesByUsername(username);
    }

    // Get saved patch by ID
    @GetMapping(path = "/{id}")
    public SavedPatch getById(@PathVariable String id, Authentication auth) {
        SavedPatch existing = savedPatchDao.getSavedPatchById(id);
        if (existing == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Saved patch not found");
        }
        if (!isAdminOrOwner(auth, existing.getUsername())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied");
        }
        return existing;
    }

    // Save a patch
    @ResponseStatus(HttpStatus.CREATED)
    @PostMapping
    public SavedPatch save(@RequestBody SavedPatch savedPatch, Authentication auth) {
        boolean isAdmin = auth != null && auth.getAuthorities().stream().anyMatch(a -> "ADMIN".equalsIgnoreCase(a.getAuthority()));
        if (!isAdmin && auth != null) {
            savedPatch.setUsername(auth.getName());
        }
        return savedPatchDao.createSavedPatch((savedPatch));
    }

    // Update a saved patch
    @PutMapping(path = "/{id}")
    public SavedPatch update(@PathVariable String id, @RequestBody SavedPatch savedPatch, Authentication auth) {
        SavedPatch existing = savedPatchDao.getSavedPatchById(id);
        if (existing == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Saved patch not found");
        }
        if (!isAdminOrOwner(auth, existing.getUsername())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied");
        }
        boolean isAdmin = auth != null && auth.getAuthorities().stream().anyMatch(a -> "ADMIN".equalsIgnoreCase(a.getAuthority()));
        if (!isAdmin) {
            // Sets username in case it is missing or different in the body
            savedPatch.setUsername(existing.getUsername());
        }
        // Sets ID from URL path in case it is missing or different in the body
        savedPatch.setId(id);
        return savedPatchDao.updateSavedPatch(id, savedPatch);
    }

    // Delete a saved patch
    @DeleteMapping(path = "/{id}")
    public int delete(@PathVariable String id, Authentication auth) {
        SavedPatch existing = savedPatchDao.getSavedPatchById(id);
        if (existing == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Saved patch not found");
        }
        if (!isAdminOrOwner(auth, existing.getUsername())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied");
        }
        return savedPatchDao.deleteSavedPatch((id));
    }

    // Helper function to check if user is admin or owner
    private boolean isAdminOrOwner(Authentication auth, String ownerUsername) {
        if (auth == null || ownerUsername == null) return false;
        boolean isAdmin = auth.getAuthorities().stream()
                .anyMatch(a -> "ADMIN".equalsIgnoreCase(a.getAuthority()));
        return isAdmin || ownerUsername.equalsIgnoreCase(auth.getName());
    }
}
