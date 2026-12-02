package org.example.daos;

import org.example.models.Module;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;

/*
Only including read operations as this is all I deemed necessary
Write operations to the database will be done via SQL directly
*/

// Get all modules and get module by id
@Component
public class ModuleDao {
    private final JdbcTemplate jdbcTemplate;

    public ModuleDao(DataSource dataSource) { this.jdbcTemplate = new JdbcTemplate(dataSource); }

    // Get all modules
    public List<Module> getModules() {
        return jdbcTemplate.query("SELECT * FROM modules ORDER BY id", this::mapToModule);
    }

    // Search modules with LIKE matches
    public List<Module> searchModules(String nameQuery, String type) {
        String sql = "SELECT * FROM modules " +
                "WHERE (? IS NULL OR ? = '' OR name LIKE ? OR brand LIKE ?) " +
                "AND (? IS NULL OR ? = '' OR type = ?) " +
                "ORDER BY name ASC";

        String trimmedQuery = nameQuery == null ? "" : nameQuery.trim();
        String pattern = "%" + trimmedQuery + "%";
        String trimmedType = type == null ? "" : type.trim();

        return jdbcTemplate.query(
                sql,
                this::mapToModule,
                trimmedQuery, trimmedQuery, pattern, pattern,
                trimmedType, trimmedType, trimmedType
        );
    }

    // Get module by ID
    public Module getModule(String id) {
        String sql = "SELECT * FROM modules WHERE id = ?";
        try {
            return jdbcTemplate.queryForObject(sql, this::mapToModule, id);
        } catch (EmptyResultDataAccessException e) {
            return null;
        }
    }

    // Helper for result set mapping
    private Module mapToModule(ResultSet resultSet, int rowNum) throws SQLException {
        String id = resultSet.getString("id");
        String name = resultSet.getString("name");
        String brand = resultSet.getString("brand");
        int hp = resultSet.getInt("hp");
        int u = resultSet.getInt("u");
        String type = resultSet.getString("type");
        String image = resultSet.getString("image");

        return new Module(id, name, brand, hp, u, type, image);
    }
}
