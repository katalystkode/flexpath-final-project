import org.example.SpringBootApplication;
import org.example.models.Module;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.test.context.jdbc.Sql;

import java.util.Arrays;
import java.util.Set;
import java.util.stream.Collectors;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, classes = SpringBootApplication.class)
@Sql("/test-data.sql")
public class ModuleEndpointTests {

    @Autowired
    private TestRestTemplate restTemplate;

    @Test
    @DisplayName("GET /api/modules should return all modules")
    public void getModulesShouldReturnAllModules() {
        var result = restTemplate.getForEntity("/api/modules", Module[].class);
        var modules = result.getBody();

        assertEquals(HttpStatus.OK, result.getStatusCode());
        assertNotNull(modules);
        assertEquals(4, modules.length);
        assertEquals("intellijel-buff-mult-1u", modules[0].getId());
        assertEquals("mutable-instruments-beads", modules[1].getId());
        assertEquals("mutable-instruments-plaits", modules[2].getId());
        assertEquals("plum-audio-roved", modules[3].getId());
    }

    @Test
    @DisplayName("GET /api/modules?query=mutable should return matching modules via LIKE search")
    public void searchModulesShouldMatchPartialQuery() {
        var result = restTemplate.getForEntity("/api/modules?query=mutable", Module[].class);
        var modules = result.getBody();

        assertEquals(HttpStatus.OK, result.getStatusCode());
        assertNotNull(modules);
        assertEquals(2, modules.length);

        Set<String> ids = Arrays.stream(modules)
                .map(Module::getId)
                .collect(Collectors.toSet());
        assertEquals(Set.of("mutable-instruments-beads", "mutable-instruments-plaits"), ids);
    }

    @Test
    @DisplayName("GET /api/modules?query=pla&type=Oscillator should filter by LIKE query and type")
    public void searchModulesShouldCombineQueryAndTypeFilters() {
        var result = restTemplate.getForEntity("/api/modules?query=pla&type=Oscillator", Module[].class);
        var modules = result.getBody();

        assertEquals(HttpStatus.OK, result.getStatusCode());
        assertNotNull(modules);
        assertEquals(1, modules.length);
        assertEquals("mutable-instruments-plaits", modules[0].getId());
        assertEquals("Oscillator", modules[0].getType());
        assertTrue(modules[0].getName().toLowerCase().contains("pla"));
    }

    @Test
    @DisplayName("GET /api/modules/mutable-instruments-beads should return Beads")
    public void getModuleShouldReturnBeads() {
        var result = restTemplate.getForEntity("/api/modules/mutable-instruments-beads", Module.class);
        var module = result.getBody();

        assertEquals(HttpStatus.OK, result.getStatusCode());
        assertNotNull(module);
        assertEquals("mutable-instruments-beads", module.getId());
        assertEquals("Beads", module.getName());
        assertEquals("Mutable Instruments", module.getBrand());
        assertEquals(14, module.getHp());
        assertEquals(3, module.getU());
        assertEquals("Effect", module.getType());
        assertEquals("/images/modules/beads.webp", module.getImage());
    }

    @Test
    @DisplayName("GET /api/modules/non-existent-module should return 404")
    public void getModuleShouldReturn404() {
        var result = restTemplate.getForEntity("/api/modules/non-existent-module", Module.class);

        assertEquals(HttpStatus.NOT_FOUND, result.getStatusCode());
    }
}