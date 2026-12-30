package cn.jaybox;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc
@Transactional
class DemoApiTest {
    @Autowired MockMvc mvc;

    @Test
    void healthConfigsAndOrderedRules() throws Exception {
        mvc.perform(get("/api/health")).andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(0)).andExpect(jsonPath("$.data.status").value("UP"));
        mvc.perform(get("/api/configs")).andExpect(jsonPath("$.data.games.length()").value(3))
                .andExpect(jsonPath("$.data.games[0]").value("mines"));
        mvc.perform(get("/api/rules")).andExpect(jsonPath("$.data.length()").value(13))
                .andExpect(jsonPath("$.data[0].rank").value("A")).andExpect(jsonPath("$.data[12].rank").value("K"));
    }

    @Test
    void ruleReplacementCanBeRetried() throws Exception {
        for (String title : new String[]{"First", "Second", "Second"}) {
            mvc.perform(put("/api/rules/Q").contentType(MediaType.APPLICATION_JSON)
                    .content("{\"title\":\"" + title + "\",\"description\":\"My rule\"}"))
                    .andExpect(status().isOk()).andExpect(jsonPath("$.data.title").value(title));
        }
        mvc.perform(get("/api/rules")).andExpect(jsonPath("$.data.length()").value(13))
                .andExpect(jsonPath("$.data[11].title").value("Second"));
    }

    @Test
    void createThenFilterRecentRecords() throws Exception {
        for (String game : new String[]{"dice", "mines", "dice"}) {
            mvc.perform(post("/api/records").contentType(MediaType.APPLICATION_JSON)
                    .content("{\"game\":\"" + game + "\",\"result\":\"  completed  \"}"))
                    .andExpect(status().isCreated()).andExpect(jsonPath("$.data.id").isNumber())
                    .andExpect(jsonPath("$.data.createdAt").isString()).andExpect(jsonPath("$.data.result").value("completed"));
        }
        mvc.perform(get("/api/records").param("game", "mines")).andExpect(jsonPath("$.data.length()").value(1))
                .andExpect(jsonPath("$.data[0].game").value("mines"));
        mvc.perform(get("/api/records").param("limit", "2")).andExpect(jsonPath("$.data.length()").value(2))
                .andExpect(jsonPath("$.data[0].game").value("dice")).andExpect(jsonPath("$.data[1].game").value("mines"));
    }

    @Test
    void validationAndMalformedJsonShareErrorEnvelope() throws Exception {
        for (String body : new String[]{"{", "{}", "{\"game\":\"dice\",\"result\":\"  \"}",
                "{\"game\":\"chess\",\"result\":\"done\"}", "{\"game\":\"dice\",\"result\":\"done\",\"ownerId\":\"alice\"}"}) {
            mvc.perform(post("/api/records").contentType(MediaType.APPLICATION_JSON).content(body))
                    .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value(400))
                    .andExpect(jsonPath("$.message").isString()).andExpect(jsonPath("$.data").isEmpty());
        }
        mvc.perform(get("/api/records").param("limit", "101")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/records").param("game", "chess")).andExpect(status().isBadRequest());
        mvc.perform(put("/api/rules/joker").contentType(MediaType.APPLICATION_JSON)
                .content("{\"title\":\"Test\",\"description\":\"Test\"}")).andExpect(status().isBadRequest());
    }
}
