import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.example.SpringBootApplication;
import org.example.daos.UserDao;
import org.example.models.SavedPatch;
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
public class SavedPatchEndpointTests {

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
    @DisplayName("Unauthenticated request to /api/saved-patches/user/user should return 401 Unauthorized")
    public void getByUsernameShouldReturnUnauthorizedWhenUnauthenticated() {
        ResponseEntity<String> result = restTemplate.exchange(
                "/api/saved-patches/user/user",
                HttpMethod.GET,
                HttpEntity.EMPTY,
                String.class
        );

        assertEquals(HttpStatus.UNAUTHORIZED, result.getStatusCode());
    }

    @Test
    @DisplayName("GET /api/saved-patches as ADMIN should return all saved patches")
    public void getAllShouldReturnAllSavedPatchesForAdmin() {
        ResponseEntity<SavedPatch[]> result = restTemplate.exchange(
                "/api/saved-patches",
                HttpMethod.GET,
                authOnly(adminToken),
                SavedPatch[].class
        );
        SavedPatch[] patches = result.getBody();

        assertEquals(HttpStatus.OK, result.getStatusCode());
        assertNotNull(patches);
        assertEquals(3, patches.length);

        Set<String> ids = Arrays.stream(patches)
                .map(SavedPatch::getId)
                .collect(Collectors.toSet());
        assertEquals(Set.of("patch-test1", "patch-test2", "patch-test3"), ids);
    }

    @Test
    @DisplayName("GET /api/saved-patches as non-admin user should return 403 Forbidden")
    public void getAllShouldReturnForbiddenForUser() {
        ResponseEntity<String> result = restTemplate.exchange(
                "/api/saved-patches",
                HttpMethod.GET,
                authOnly(userToken),
                String.class
        );

        assertEquals(HttpStatus.FORBIDDEN, result.getStatusCode());
    }

    @Test
    @DisplayName("GET /api/saved-patches/public should return only public patches without auth")
    public void getAllPublicShouldReturnOnlyPublicPatches() {
        ResponseEntity<SavedPatch[]> result = restTemplate.getForEntity("/api/saved-patches/public", SavedPatch[].class);
        SavedPatch[] patches = result.getBody();

        assertEquals(HttpStatus.OK, result.getStatusCode());
        assertNotNull(patches);
        assertEquals(2, patches.length);

        List<SavedPatch> patchList = Arrays.asList(patches);
        assertTrue(patchList.stream().allMatch(SavedPatch::getIsPublic));
        Set<String> ids = patchList.stream().map(SavedPatch::getId).collect(Collectors.toSet());
        assertEquals(Set.of("patch-test1", "patch-test3"), ids);
    }

    @Test
    @DisplayName("GET /api/saved-patches/user/user should return only that user's patches")
    public void getByUsernameShouldReturnUserPatches() {
        ResponseEntity<SavedPatch[]> result = restTemplate.exchange(
                "/api/saved-patches/user/user",
                HttpMethod.GET,
                authOnly(userToken),
                SavedPatch[].class
        );
        SavedPatch[] patches = result.getBody();

        assertEquals(HttpStatus.OK, result.getStatusCode());
        assertNotNull(patches);
        assertEquals(2, patches.length);

        List<SavedPatch> patchList = Arrays.asList(patches);
        assertTrue(patchList.stream().allMatch(p -> "user".equals(p.getUsername())));
        Set<String> ids = patchList.stream().map(SavedPatch::getId).collect(Collectors.toSet());
        assertEquals(Set.of("patch-test1", "patch-test2"), ids);
    }

    @Test
    @DisplayName("GET /api/saved-patches/user/admin as regular user should return 403 Forbidden")
    public void getByUsernameShouldReturnForbiddenForOtherUser() {
        ResponseEntity<String> result = restTemplate.exchange(
                "/api/saved-patches/user/admin",
                HttpMethod.GET,
                authOnly(userToken),
                String.class
        );

        assertEquals(HttpStatus.FORBIDDEN, result.getStatusCode());
    }

    @Test
    @DisplayName("GET /api/saved-patches/patch-test1 should return Ambient Cloud for owner")
    public void getByIdShouldReturnSavedPatchForOwner() {
        ResponseEntity<SavedPatch> result = restTemplate.exchange(
                "/api/saved-patches/patch-test1",
                HttpMethod.GET,
                authOnly(userToken),
                SavedPatch.class
        );
        SavedPatch patch = result.getBody();

        assertEquals(HttpStatus.OK, result.getStatusCode());
        assertNotNull(patch);
        assertEquals("patch-test1", patch.getId());
        assertEquals("user", patch.getUsername());
        assertEquals("Ambient Cloud", patch.getName());
        assertTrue(patch.getIsPublic());
        assertEquals(120, patch.getPatchData().get("bpm").asInt());
        assertEquals("Test public patch", patch.getPatchData().get("notes").asText());
    }

    @Test
    @DisplayName("GET /api/saved-patches/patch-test3 as non-owner user should return 403 Forbidden")
    public void getByIdShouldReturnForbiddenForNonOwner() {
        ResponseEntity<String> result = restTemplate.exchange(
                "/api/saved-patches/patch-test3",
                HttpMethod.GET,
                authOnly(userToken),
                String.class
        );

        assertEquals(HttpStatus.FORBIDDEN, result.getStatusCode());
    }

    @Test
    @DisplayName("GET /api/saved-patches/nonexistent-id should return 404 Not Found")
    public void getByIdShouldReturnNotFoundWhenMissing() {
        ResponseEntity<String> result = restTemplate.exchange(
                "/api/saved-patches/nonexistent-id",
                HttpMethod.GET,
                authOnly(userToken),
                String.class
        );

        assertEquals(HttpStatus.NOT_FOUND, result.getStatusCode());
    }

    @Test
    @DisplayName("POST /api/saved-patches should create a new saved patch for authenticated user")
    public void saveShouldCreateSavedPatch() throws Exception {
        JsonNode patchData = objectMapper.readTree("{\"bpm\": 128, \"caseHp\": 104, \"notes\": \"New test patch\", \"favorite\": false, \"patchRack\": [], \"connections\": []}");
        SavedPatch newPatch = new SavedPatch("patch-test4", "user", "Acid Squelch", true, patchData);

        ResponseEntity<SavedPatch> result = restTemplate.exchange(
                "/api/saved-patches",
                HttpMethod.POST,
                authEntity(newPatch, userToken),
                SavedPatch.class
        );
        SavedPatch created = result.getBody();

        assertEquals(HttpStatus.CREATED, result.getStatusCode());
        assertNotNull(created);
        assertEquals("patch-test4", created.getId());
        assertEquals("user", created.getUsername());
        assertEquals("Acid Squelch", created.getName());
        assertTrue(created.getIsPublic());
        assertEquals(128, created.getPatchData().get("bpm").asInt());
    }

    @Test
    @DisplayName("PUT /api/saved-patches/patch-test2 should update the saved patch for owner")
    public void updateShouldModifySavedPatch() throws Exception {
        JsonNode updatedData = objectMapper.readTree("{\"bpm\": 145, \"caseHp\": 84, \"notes\": \"Updated bassline\", \"favorite\": true, \"patchRack\": [], \"connections\": []}");
        SavedPatch updatePayload = new SavedPatch("patch-test2", "user", "Public Bassline", true, updatedData);

        ResponseEntity<SavedPatch> result = restTemplate.exchange(
                "/api/saved-patches/patch-test2",
                HttpMethod.PUT,
                authEntity(updatePayload, userToken),
                SavedPatch.class
        );
        SavedPatch updated = result.getBody();

        assertEquals(HttpStatus.OK, result.getStatusCode());
        assertNotNull(updated);
        assertEquals("patch-test2", updated.getId());
        assertEquals("Public Bassline", updated.getName());
        assertTrue(updated.getIsPublic());
        assertEquals(145, updated.getPatchData().get("bpm").asInt());
    }

    @Test
    @DisplayName("PUT /api/saved-patches/patch-test3 as non-owner user should return 403 Forbidden")
    public void updateShouldReturnForbiddenForNonOwner() throws Exception {
        JsonNode updatedData = objectMapper.readTree("{\"bpm\": 145, \"caseHp\": 84, \"notes\": \"Updated bassline\", \"favorite\": true, \"patchRack\": [], \"connections\": []}");
        SavedPatch updatePayload = new SavedPatch("patch-test3", "admin", "Admin Patch", true, updatedData);

        ResponseEntity<String> result = restTemplate.exchange(
                "/api/saved-patches/patch-test3",
                HttpMethod.PUT,
                authEntity(updatePayload, userToken),
                String.class
        );

        assertEquals(HttpStatus.FORBIDDEN, result.getStatusCode());
    }

    @Test
    @DisplayName("DELETE /api/saved-patches/patch-test1 should delete the saved patch for owner")
    public void deleteShouldRemoveSavedPatch() {
        ResponseEntity<Integer> result = restTemplate.exchange(
                "/api/saved-patches/patch-test1",
                HttpMethod.DELETE,
                authOnly(userToken),
                Integer.class
        );

        assertEquals(HttpStatus.OK, result.getStatusCode());
        assertEquals(1, result.getBody());
    }

    @Test
    @DisplayName("DELETE /api/saved-patches/patch-test3 as non-owner user should return 403 Forbidden")
    public void deleteShouldReturnForbiddenForNonOwner() {
        ResponseEntity<String> result = restTemplate.exchange(
                "/api/saved-patches/patch-test3",
                HttpMethod.DELETE,
                authOnly(userToken),
                String.class
        );

        assertEquals(HttpStatus.FORBIDDEN, result.getStatusCode());
    }
}