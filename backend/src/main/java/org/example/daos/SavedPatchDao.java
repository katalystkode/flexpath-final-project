package org.example.daos;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.example.exceptions.DaoException;
import org.example.models.SavedPatch;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;

@Component
public class SavedPatchDao {
    private static final ObjectMapper OBJECT_MAPPER = new ObjectMapper();
    private final JdbcTemplate jdbcTemplate;

    public SavedPatchDao(DataSource dataSource) {
        this.jdbcTemplate = new JdbcTemplate(dataSource);
    }

    // Get all saved patches from all users ADMIN ONLY
    public List<SavedPatch> getAllSavedPatches() {
        return jdbcTemplate.query("SELECT * FROM saved_patches ORDER BY username", this::mapToSavedPatch);
    }

    // Get all public saved patches for Patch Vault
    public List<SavedPatch> getAllPublicSavedPatches() {
        return jdbcTemplate.query("SELECT * FROM saved_patches WHERE is_public = true", this:: mapToSavedPatch);
    }

    // Get saved patches by username
    public List<SavedPatch> getSavedPatchesByUsername(String username) {
        String sql = "SELECT * FROM saved_patches WHERE username = ?";
        return jdbcTemplate.query(sql, this::mapToSavedPatch, username);
    }

    // Get saved patch by ID
    public SavedPatch getSavedPatchById(String id) {
        String sql = "SELECT * FROM saved_patches WHERE id = ?";
        try {
            return jdbcTemplate.queryForObject(sql, this::mapToSavedPatch, id);
        } catch (EmptyResultDataAccessException e) {
            return null;
        }
    }

    // Create saved patch
    public SavedPatch createSavedPatch(SavedPatch savedPatch) {
        String sql = "INSERT INTO saved_patches (id, username, name, is_public, patch_data) VALUES (?, ?, ?, ?, ?)";
        // Converts patchData JsonNode into JSON string so JDBC can write to SQL
        String patchDataJson = toJsonString(savedPatch.getPatchData());
        jdbcTemplate.update(sql, savedPatch.getId(), savedPatch.getUsername(), savedPatch.getName(), savedPatch.getIsPublic(), patchDataJson);
        return savedPatch;
    }

    // Update a saved patch
    public SavedPatch updateSavedPatch(String id, SavedPatch savedPatch) {
        String sql = "UPDATE saved_patches SET name = ?, is_public = ?, patch_data = ? WHERE id = ?";
        // Converts patchData JsonNode into JSON string so JDBC can write to SQL
        String patchDataJson = toJsonString(savedPatch.getPatchData());
        int rowsAffected = jdbcTemplate.update(sql, savedPatch.getName(), savedPatch.getIsPublic(), patchDataJson, id);
        if (rowsAffected == 0) {
            throw new DaoException("Zero rows affected, expected at least one.");
        } else {
            return getSavedPatchById(id);
        }
    }

    // Delete a saved patch
    public int deleteSavedPatch(String id) {
        return jdbcTemplate.update("DELETE FROM saved_patches WHERE ID = ?", id);
    }

    // Helper for converting JsonNode to JSON string
    private String toJsonString(JsonNode patchData) {
        return patchData != null ? patchData.toString() : null;
    }

    // Helper for converting ResultSet string to JsonNode
    private JsonNode parsePatchData(String rawJson) {
        if (rawJson == null || rawJson.isBlank()) {
            return null;
        }
        try {
            JsonNode node = OBJECT_MAPPER.readTree(rawJson);
            // Edge case if somehow "patchData": null is sent over
            return node.isNull() ? null : node;
        } catch (JsonProcessingException e) {
            throw new DaoException("Failed to parse calibration JSON");
        }
    }

    // Helper for result set mapping
    private SavedPatch mapToSavedPatch(ResultSet resultSet, int rowNum) throws SQLException {
        String id = resultSet.getString("id");
        String username = resultSet.getString("username");
        String name = resultSet.getString("name");
        boolean isPublic = resultSet.getBoolean("is_public");
        JsonNode patchData = parsePatchData(resultSet.getString("patch_data"));

        return new SavedPatch(id, username, name, isPublic, patchData);
    }
}
