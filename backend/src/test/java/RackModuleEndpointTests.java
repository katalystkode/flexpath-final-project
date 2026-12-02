import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.example.SpringBootApplication;
import org.example.daos.UserDao;
import org.example.models.RackModule;
import org.example.models.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.*;
import org.springframework.test.context.jdbc.Sql;

import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, classes = SpringBootApplication.class)
@Sql("/test-data.sql")
public class RackModuleEndpointTests {

    @Autowired
    private TestRestTemplate restTemplate;

    @Autowired
    private UserDao userDao;

    private final ObjectMapper objectMapper = new ObjectMapper();

    private String adminToken;
    private String userToken;

    @BeforeEach
    public void setUpTokens() {
        // Re-encode test passwords using the application's PasswordEncoder bean after @Sql runs
        userDao.updatePassword(new User("admin", "password"));
        userDao.updatePassword(new User("user", "password"));

        adminToken = obtainToken("admin", "password");
        userToken = obtainToken("user", "password");
    }

    private String obtainToken(String username, String password) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);

        Map<String, String> loginBody = Map.of(
                "username", username,
                "password", password
        );

        ResponseEntity<JsonNode> response = restTemplate.postForEntity(
                "/auth/login",
                new HttpEntity<>(loginBody, headers),
                JsonNode.class
        );

        assertEquals(HttpStatus.OK, response.getStatusCode(), "Login should succeed for " + username);
        assertNotNull(response.getBody());

        JsonNode body = response.getBody();
        String token = null;

        if (body.hasNonNull("token")) {
            JsonNode tokenNode = body.get("token");
            token = tokenNode.isTextual() ? tokenNode.asText() : tokenNode.path("token").asText(null);
        } else if (body.hasNonNull("accessToken")) {
            JsonNode accessNode = body.get("accessToken");
            token = accessNode.isTextual() ? accessNode.asText() : accessNode.path("token").asText(null);
        }

        assertNotNull(token, "JWT token should be returned on login for " + username + ". Response: " + body);
        return token;
    }

    private <T> HttpEntity<T> authEntity(T body, String token) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.setBearerAuth(token);
        return new HttpEntity<>(body, headers);
    }

    private HttpEntity<Void> authOnly(String token) {
        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(token);
        return new HttpEntity<>(headers);
    }

    @Test
    @DisplayName("Unauthenticated request to /api/rack-modules/user/user should return 401 Unauthorized")
    public void getByUsernameShouldReturnUnauthorizedWhenUnauthenticated() {
        ResponseEntity<String> result = restTemplate.exchange(
                "/api/rack-modules/user/user",
                HttpMethod.GET,
                HttpEntity.EMPTY,
                String.class
        );

        assertEquals(HttpStatus.UNAUTHORIZED, result.getStatusCode());
    }

    @Test
    @DisplayName("GET /api/rack-modules as ADMIN should return all rack modules")
    public void getAllShouldReturnAllRackModulesForAdmin() {
        ResponseEntity<RackModule[]> result = restTemplate.exchange(
                "/api/rack-modules",
                HttpMethod.GET,
                authOnly(adminToken),
                RackModule[].class
        );
        RackModule[] rackModules = result.getBody();

        assertEquals(HttpStatus.OK, result.getStatusCode());
        assertNotNull(rackModules);
        assertEquals(3, rackModules.length);

        Set<String> ids = Arrays.stream(rackModules)
                .map(RackModule::getInstanceId)
                .collect(Collectors.toSet());
        assertEquals(Set.of("roved-test3", "beads-test1", "plaits-test2"), ids);
    }

    @Test
    @DisplayName("GET /api/rack-modules as non-admin user should return 403 Forbidden")
    public void getAllShouldReturnForbiddenForUser() {
        ResponseEntity<String> result = restTemplate.exchange(
                "/api/rack-modules",
                HttpMethod.GET,
                authOnly(userToken),
                String.class
        );

        assertEquals(HttpStatus.FORBIDDEN, result.getStatusCode());
    }

    @Test
    @DisplayName("GET /api/rack-modules/user/user should return only that user's rack modules")
    public void getByUsernameShouldReturnUserRackModules() {
        ResponseEntity<RackModule[]> result = restTemplate.exchange(
                "/api/rack-modules/user/user",
                HttpMethod.GET,
                authOnly(userToken),
                RackModule[].class
        );
        RackModule[] rackModules = result.getBody();

        assertEquals(HttpStatus.OK, result.getStatusCode());
        assertNotNull(rackModules);
        assertEquals(2, rackModules.length);

        List<RackModule> moduleList = Arrays.asList(rackModules);
        assertTrue(moduleList.stream().allMatch(m -> "user".equals(m.getUsername())));
        Set<String> ids = moduleList.stream().map(RackModule::getInstanceId).collect(Collectors.toSet());
        assertEquals(Set.of("beads-test1", "plaits-test2"), ids);
    }

    @Test
    @DisplayName("GET /api/rack-modules/user/admin as regular user should return 403 Forbidden")
    public void getByUsernameShouldReturnForbiddenForOtherUser() {
        ResponseEntity<String> result = restTemplate.exchange(
                "/api/rack-modules/user/admin",
                HttpMethod.GET,
                authOnly(userToken),
                String.class
        );

        assertEquals(HttpStatus.FORBIDDEN, result.getStatusCode());
    }

    @Test
    @DisplayName("GET /api/rack-modules/plaits-test2 should return the specific rack module for owner")
    public void getByIdShouldReturnRackModuleForOwner() {
        ResponseEntity<RackModule> result = restTemplate.exchange(
                "/api/rack-modules/plaits-test2",
                HttpMethod.GET,
                authOnly(userToken),
                RackModule.class
        );
        RackModule rackModule = result.getBody();

        assertEquals(HttpStatus.OK, result.getStatusCode());
        assertNotNull(rackModule);
        assertEquals("plaits-test2", rackModule.getInstanceId());
        assertEquals("user", rackModule.getUsername());
        assertEquals("mutable-instruments-plaits", rackModule.getModuleId());
        assertTrue(rackModule.getCalibration().get("isLocked").asBoolean());
        assertEquals("OUT", rackModule.getCalibration().get("jacks").get(0).get("name").asText());
    }

    @Test
    @DisplayName("GET /api/rack-modules/roved-test3 as non-owner user should return 403 Forbidden")
    public void getByIdShouldReturnForbiddenForNonOwner() {
        ResponseEntity<String> result = restTemplate.exchange(
                "/api/rack-modules/roved-test3",
                HttpMethod.GET,
                authOnly(userToken),
                String.class
        );

        assertEquals(HttpStatus.FORBIDDEN, result.getStatusCode());
    }

    @Test
    @DisplayName("GET /api/rack-modules/nonexistent-id should return 404 Not Found")
    public void getByIdShouldReturnNotFoundWhenMissing() {
        ResponseEntity<String> result = restTemplate.exchange(
                "/api/rack-modules/nonexistent-id",
                HttpMethod.GET,
                authOnly(userToken),
                String.class
        );

        assertEquals(HttpStatus.NOT_FOUND, result.getStatusCode());
    }

    @Test
    @DisplayName("POST /api/rack-modules should add a new rack module for authenticated user")
    public void addShouldCreateRackModule() throws Exception {
        JsonNode calibration = objectMapper.readTree("{\"isLocked\": false, \"jacks\": [], \"customControls\": []}");
        RackModule newModule = new RackModule("buff-test4", "user", "intellijel-buff-mult-1u", calibration);

        ResponseEntity<RackModule> result = restTemplate.exchange(
                "/api/rack-modules",
                HttpMethod.POST,
                authEntity(newModule, userToken),
                RackModule.class
        );
        RackModule created = result.getBody();

        assertEquals(HttpStatus.CREATED, result.getStatusCode());
        assertNotNull(created);
        assertEquals("buff-test4", created.getInstanceId());
        assertEquals("user", created.getUsername());
        assertEquals("intellijel-buff-mult-1u", created.getModuleId());
        assertFalse(created.getCalibration().get("isLocked").asBoolean());
    }

    @Test
    @DisplayName("PUT /api/rack-modules/beads-test1 should update calibration for owner")
    public void calibrateShouldUpdateRackModuleCalibration() throws Exception {
        JsonNode updatedCalibration = objectMapper.readTree("{\"isLocked\": true, \"jacks\": [], \"customControls\": []}");
        RackModule updatePayload = new RackModule("beads-test1", "user", "mutable-instruments-beads", updatedCalibration);

        ResponseEntity<RackModule> result = restTemplate.exchange(
                "/api/rack-modules/beads-test1",
                HttpMethod.PUT,
                authEntity(updatePayload, userToken),
                RackModule.class
        );
        RackModule updated = result.getBody();

        assertEquals(HttpStatus.OK, result.getStatusCode());
        assertNotNull(updated);
        assertEquals("beads-test1", updated.getInstanceId());
        assertTrue(updated.getCalibration().get("isLocked").asBoolean());
    }

    @Test
    @DisplayName("PUT /api/rack-modules/roved-test3 as non-owner user should return 403 Forbidden")
    public void calibrateShouldReturnForbiddenForNonOwner() throws Exception {
        JsonNode updatedCalibration = objectMapper.readTree("{\"isLocked\": true, \"jacks\": [], \"customControls\": []}");
        RackModule updatePayload = new RackModule("roved-test3", "admin", "plum-audio-roved", updatedCalibration);

        ResponseEntity<String> result = restTemplate.exchange(
                "/api/rack-modules/roved-test3",
                HttpMethod.PUT,
                authEntity(updatePayload, userToken),
                String.class
        );

        assertEquals(HttpStatus.FORBIDDEN, result.getStatusCode());
    }

    @Test
    @DisplayName("DELETE /api/rack-modules/beads-test1 should delete the rack module for owner")
    public void deleteShouldRemoveRackModule() {
        ResponseEntity<Integer> result = restTemplate.exchange(
                "/api/rack-modules/beads-test1",
                HttpMethod.DELETE,
                authOnly(userToken),
                Integer.class
        );

        assertEquals(HttpStatus.OK, result.getStatusCode());
        assertEquals(1, result.getBody());
    }

    @Test
    @DisplayName("DELETE /api/rack-modules/roved-test3 as non-owner user should return 403 Forbidden")
    public void deleteShouldReturnForbiddenForNonOwner() {
        ResponseEntity<String> result = restTemplate.exchange(
                "/api/rack-modules/roved-test3",
                HttpMethod.DELETE,
                authOnly(userToken),
                String.class
        );

        assertEquals(HttpStatus.FORBIDDEN, result.getStatusCode());
    }
}