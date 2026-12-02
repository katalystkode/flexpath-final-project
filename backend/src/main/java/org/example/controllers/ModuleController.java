package org.example.controllers;

import org.example.models.Module;
import org.example.daos.ModuleDao;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.security.access.prepost.PreAuthorize;

import java.util.List;

@RestController
@CrossOrigin
@RequestMapping("/api/modules")
@PreAuthorize("permitAll()")
public class ModuleController {
    @Autowired
    private ModuleDao moduleDao;

    // Get all modules
    @GetMapping
    public List<Module> getAll(
            @RequestParam(required = false) String query,
            @RequestParam(required = false) String type
    ) {
        boolean hasQuery = query != null && !query.isBlank();
        boolean hasType = type != null && !type.isBlank();
        if (hasQuery || hasType) {
            return moduleDao.searchModules(query, type);
        }
        return moduleDao.getModules();
    }

    // Get module by ID
    @GetMapping(path = "/{id}")
    public Module get(@PathVariable String id) {
        Module module = moduleDao.getModule(id);
        if (module == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Module not found");
        }
        return module;
    }
}
