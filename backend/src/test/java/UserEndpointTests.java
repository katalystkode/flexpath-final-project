import com.fasterxml.jackson.databind.JsonNode;
import org.example.SpringBootApplication;
import org.example.daos.UserDao;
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
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, classes = SpringBootApplication.class)
@Sql("/test-data.sql")
public class UserEndpointTests {

    @Autowired
    private TestRestTemplate restTemplate;

    @Autowired
    private UserDao userDao;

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
    @DisplayName("Unauthenticated GET /api/users should return 401 Unauthorized")
    public void getAllShouldReturnUnauthorizedWhenUnauthenticated() {
        ResponseEntity<String> result = restTemplate.getForEntity("/api/users", String.class);

        assertEquals(HttpStatus.UNAUTHORIZED, result.getStatusCode());
    }

    @Test
    @DisplayName("GET /api/users as ADMIN should return all users")
    public void getAllShouldReturnAllUsersForAdmin() {
        ResponseEntity<User[]> result = restTemplate.exchange(
                "/api/users",
                HttpMethod.GET,
                authOnly(adminToken),
                User[].class
        );
        User[] users = result.getBody();

        assertEquals(HttpStatus.OK, result.getStatusCode());
        assertNotNull(users);
        assertEquals(2, users.length);

        Set<String> usernames = Arrays.stream(users)
                .map(User::getUsername)
                .collect(Collectors.toSet());
        assertEquals(Set.of("admin", "user"), usernames);
    }

    @Test
    @DisplayName("GET /api/users as non-admin user should return 403 Forbidden")
    public void getAllShouldReturnForbiddenForUser() {
        ResponseEntity<String> result = restTemplate.exchange(
                "/api/users",
                HttpMethod.GET,
                authOnly(userToken),
                String.class
        );

        assertEquals(HttpStatus.FORBIDDEN, result.getStatusCode());
    }

    @Test
    @DisplayName("GET /api/users/user as ADMIN should return user")
    public void getShouldReturnUserByUsernameForAdmin() {
        ResponseEntity<User> result = restTemplate.exchange(
                "/api/users/user",
                HttpMethod.GET,
                authOnly(adminToken),
                User.class
        );
        User user = result.getBody();

        assertEquals(HttpStatus.OK, result.getStatusCode());
        assertNotNull(user);
        assertEquals("user", user.getUsername());
    }

    @Test
    @DisplayName("POST /api/users should create a new user without prior auth")
    public void createShouldAddNewUser() {
        User newUser = new User("newuser", "password123");

        ResponseEntity<User> result = restTemplate.postForEntity("/api/users", newUser, User.class);
        User created = result.getBody();

        assertEquals(HttpStatus.CREATED, result.getStatusCode());
        assertNotNull(created);
        assertEquals("newuser", created.getUsername());
    }

    @Test
    @DisplayName("PUT /api/users/user/password as owner should update user password")
    public void updatePasswordShouldModifyPasswordForOwner() {
        ResponseEntity<User> result = restTemplate.exchange(
                "/api/users/user/password",
                HttpMethod.PUT,
                authEntity("newSecretPassword", userToken),
                User.class
        );
        User updated = result.getBody();

        assertEquals(HttpStatus.OK, result.getStatusCode());
        assertNotNull(updated);
        assertEquals("user", updated.getUsername());
    }

    @Test
    @DisplayName("PUT /api/users/admin/password as non-owner user should return 403 Forbidden")
    public void updatePasswordShouldReturnForbiddenForOtherUser() {
        ResponseEntity<String> result = restTemplate.exchange(
                "/api/users/admin/password",
                HttpMethod.PUT,
                authEntity("newSecretPassword", userToken),
                String.class
        );

        assertEquals(HttpStatus.FORBIDDEN, result.getStatusCode());
    }

    @Test
    @DisplayName("PUT /api/users/ghost/password as ADMIN should return 404")
    public void updatePasswordShouldReturn404ForMissingUser() {
        ResponseEntity<String> result = restTemplate.exchange(
                "/api/users/ghost/password",
                HttpMethod.PUT,
                authEntity("newSecretPassword", adminToken),
                String.class
        );

        assertEquals(HttpStatus.NOT_FOUND, result.getStatusCode());
    }

    @Test
    @DisplayName("DELETE /api/users/user as owner should delete the user")
    public void deleteShouldRemoveUserForOwner() {
        ResponseEntity<Integer> result = restTemplate.exchange(
                "/api/users/user",
                HttpMethod.DELETE,
                authOnly(userToken),
                Integer.class
        );

        assertEquals(HttpStatus.OK, result.getStatusCode());
        assertEquals(1, result.getBody());
    }

    @Test
    @DisplayName("GET /api/users/user/roles as owner should return user's roles")
    public void getRolesShouldReturnUserRolesForOwner() {
        ResponseEntity<String[]> result = restTemplate.exchange(
                "/api/users/user/roles",
                HttpMethod.GET,
                authOnly(userToken),
                String[].class
        );
        String[] roles = result.getBody();

        assertEquals(HttpStatus.OK, result.getStatusCode());
        assertNotNull(roles);
        assertEquals(1, roles.length);
        assertEquals("USER", roles[0]);
    }

    @Test
    @DisplayName("POST /api/users/user/roles as ADMIN should add a role to user")
    public void addRoleShouldAddNewRoleForAdmin() {
        ResponseEntity<String[]> result = restTemplate.exchange(
                "/api/users/user/roles",
                HttpMethod.POST,
                authEntity("admin", adminToken),
                String[].class
        );
        String[] roles = result.getBody();

        assertEquals(HttpStatus.OK, result.getStatusCode());
        assertNotNull(roles);
        assertEquals(2, roles.length);
    }

    @Test
    @DisplayName("POST /api/users/user/roles as non-admin user should return 403 Forbidden")
    public void addRoleShouldReturnForbiddenForUser() {
        ResponseEntity<String> result = restTemplate.exchange(
                "/api/users/user/roles",
                HttpMethod.POST,
                authEntity("admin", userToken),
                String.class
        );

        assertEquals(HttpStatus.FORBIDDEN, result.getStatusCode());
    }

    @Test
    @DisplayName("DELETE /api/users/user/roles/USER as ADMIN should delete the role")
    public void deleteRoleShouldRemoveRoleForAdmin() {
        ResponseEntity<Integer> result = restTemplate.exchange(
                "/api/users/user/roles/USER",
                HttpMethod.DELETE,
                authOnly(adminToken),
                Integer.class
        );

        assertEquals(HttpStatus.OK, result.getStatusCode());
        assertEquals(1, result.getBody());
    }

    @Test
    @DisplayName("DELETE /api/users/user/roles/FAKE as ADMIN should return 404")
    public void deleteRoleShouldReturn404ForMissingRole() {
        ResponseEntity<String> result = restTemplate.exchange(
                "/api/users/user/roles/FAKE",
                HttpMethod.DELETE,
                authOnly(adminToken),
                String.class
        );

        assertEquals(HttpStatus.NOT_FOUND, result.getStatusCode());
    }
}