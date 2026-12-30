package cn.jaybox;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:prod-contract;MODE=MySQL;DATABASE_TO_LOWER=TRUE",
        "spring.datasource.driver-class-name=org.h2.Driver", "spring.datasource.username=sa",
        "spring.datasource.password=", "spring.sql.init.mode=always"
})
@ActiveProfiles({"test", "production"})
@AutoConfigureMockMvc
class ProductionApiTest {
    @Autowired MockMvc mvc;

    @Test
    void productionKeepsPublicCatalogAndExcludesPlayerRoutesAndDocs() throws Exception {
        mvc.perform(get("/api/rules").header("X-User-Id", "local-demo"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].title").value("遮眼指人"))
                .andExpect(jsonPath("$.data[11].title").value("右边喝"));
        mvc.perform(get("/api/records").header("X-User-Id", "local-demo"))
                .andExpect(status().isNotFound()).andExpect(jsonPath("$.code").value(404));
        mvc.perform(post("/api/records").header("X-User-Id", "local-demo").contentType(MediaType.APPLICATION_JSON)
                .content("{\"game\":\"dice\",\"result\":\"done\"}")).andExpect(status().isNotFound());
        mvc.perform(put("/api/rules/A").contentType(MediaType.APPLICATION_JSON)
                .content("{\"title\":\"test\",\"description\":\"test\"}")).andExpect(status().isNotFound());
        mvc.perform(get("/v3/api-docs")).andExpect(status().isNotFound());
        mvc.perform(get("/doc.html")).andExpect(status().isNotFound());
    }
}
