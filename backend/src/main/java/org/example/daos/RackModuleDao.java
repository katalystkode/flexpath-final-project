package org.example.daos;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.example.exceptions.DaoException;
import org.example.models.RackModule;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;

@Component
public class RackModuleDao {
    private static final ObjectMapper OBJECT_MAPPER = new ObjectMapper();
    private final JdbcTemplate jdbcTemplate;

    public RackModuleDao(DataSource dataSource) { this.jdbcTemplate = new JdbcTemplate(dataSource); }

    // Get all active rack modules from all users ADMIN ONLY
    public List<RackModule> getAllRackModules() {
        return jdbcTemplate.query("SELECT * FROM rack_modules ORDER BY username", this::mapToRackModule);
    }

    // Gets active rack by username
    public List<RackModule> getRackModulesByUsername(String username) {
        String sql = "SELECT * FROM rack_modules WHERE username = ?";
        return jdbcTemplate.query(sql, this::mapToRackModule, username);
    }

    // Get rack module by instance ID (gets a specific module in an active rack)
    public RackModule getRackModuleByInstanceId(String instanceId) {
        String sql = "SELECT * FROM rack_modules WHERE instance_id = ?";
        try {
            return jdbcTemplate.queryForObject(sql, this::mapToRackModule, instanceId);
        } catch (EmptyResultDataAccessException e) {
            return null;
        }
    }

    /*
    Add rack module to active rack
    Instance ID is generated when add to rack button is clicked
    Empty calibration object is created, which data later populates upon user interaction with UI
    */
    public RackModule addModuleToRackModules(RackModule rackModule) {
        String sql = "INSERT INTO rack_modules (instance_id, username, module_id, calibration) VALUES (?, ?, ?, ?)";
        // Converts calibration JsonNode into JSON string so JDBC can write to SQL
        String calibrationJson = toJsonString(rackModule.getCalibration());
        jdbcTemplate.update(sql, rackModule.getInstanceId(), rackModule.getUsername(), rackModule.getModuleId(), calibrationJson);
        return rackModule;
    }

    // Remove rack module from active rack
    public int deleteModuleFromRackModules(String instanceId) {
        String sql = "DELETE FROM rack_modules WHERE instance_id = ?";
        return jdbcTemplate.update(sql, instanceId);
    }

    // Update rack module calibration (only updates calibration because that is the only thing the user can update)
    public RackModule updateRackModuleCalibration(String instanceId, RackModule rackModule) {
        String sql = "UPDATE rack_modules SET calibration = ? WHERE instance_id = ?";
        // Converts calibration JsonNode into JSON string so JDBC can write to SQL
        String calibrationJson = toJsonString(rackModule.getCalibration());
        int rowsAffected = jdbcTemplate.update(sql, calibrationJson, instanceId);
        if (rowsAffected == 0) {
            throw new DaoException("Zero rows affected, expected at least one.");
        } else {
            return getRackModuleByInstanceId(instanceId);
        }
    }

    // Helper for converting JsonNode to JSON string
    private String toJsonString(JsonNode calibration) {
        return calibration != null ? calibration.toString() : null;
    }

    // Helper for converting ResultSet string to JsonNode
    private JsonNode parseCalibration(String rawJson) {
        if (rawJson == null || rawJson.isBlank()) {
            return null;
        }
        try {
            JsonNode node = OBJECT_MAPPER.readTree(rawJson);
            // Edge case if somehow "calibration": null is sent over
            return node.isNull() ? null : node;
        } catch (JsonProcessingException e) {
            throw new DaoException("Failed to parse calibration JSON");
        }
    }

    // Helper for result set mapping
    private RackModule mapToRackModule(ResultSet resultSet, int rowNum) throws SQLException {
        String instanceId = resultSet.getString("instance_id");
        String username = resultSet.getString("username");
        String moduleId = resultSet.getString("module_id");
        JsonNode calibration = parseCalibration(resultSet.getString("calibration"));

        return new RackModule(instanceId, username, moduleId, calibration);
    }
}
