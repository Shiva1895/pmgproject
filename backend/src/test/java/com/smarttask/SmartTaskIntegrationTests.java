package com.smarttask;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SmartTaskIntegrationTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    private String loginAndGetToken(String email) throws Exception {
        String body = """
            {"emailOrUsername":"%s","password":"SmartTask@2026"}
        """.formatted(email);
        MvcResult res = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.accessToken").isNotEmpty())
                .andReturn();
        JsonNode root = objectMapper.readTree(res.getResponse().getContentAsString());
        return root.path("data").path("accessToken").asText();
    }

    @Test
    void unauthenticatedRequestsAreRejected() throws Exception {
        mockMvc.perform(get("/api/v1/projects"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void ceoCanCreateProjectAndDeveloperCannot() throws Exception {
        String devToken = loginAndGetToken("dev@smarttask.dev");
        String projectBody = """
            {
              "projectKey": "TEST-SEC-1",
              "name": "Unauthorized Project",
              "description": "Developer must not be allowed to create projects",
              "priority": "HIGH"
            }
        """;
        mockMvc.perform(post("/api/v1/projects")
                        .header("Authorization", "Bearer " + devToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(projectBody))
                .andExpect(status().isForbidden());

        String ceoToken = loginAndGetToken("ceo@smarttask.dev");
        mockMvc.perform(post("/api/v1/projects")
                        .header("Authorization", "Bearer " + ceoToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(projectBody.replace("Unauthorized Project", "Executive Approved Project")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.projectKey").value("TEST-SEC-1"));
    }

    @Test
    void refreshTokenRotationWorks() throws Exception {
        String loginBody = """
            {"emailOrUsername":"pm@smarttask.dev","password":"SmartTask@2026"}
        """;
        MvcResult res = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginBody))
                .andExpect(status().isOk())
                .andReturn();
        String refreshToken = objectMapper.readTree(res.getResponse().getContentAsString())
                .path("data").path("refreshToken").asText();

        mockMvc.perform(post("/api/v1/auth/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"refreshToken\":\"" + refreshToken + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.accessToken").isNotEmpty());

        // Reusing rotated refresh token must fail
        mockMvc.perform(post("/api/v1/auth/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"refreshToken\":\"" + refreshToken + "\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void aiFallbackAndCsvReportWorkWithRealData() throws Exception {
        String pmToken = loginAndGetToken("pm@smarttask.dev");

        MvcResult aiRes = mockMvc.perform(get("/api/v1/ai/risks")
                        .header("Authorization", "Bearer " + pmToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.fallback").value(true))
                .andReturn();
        assertThat(aiRes.getResponse().getContentAsString()).contains("analyzedTaskCount");

        mockMvc.perform(get("/api/v1/reports/tasks/csv")
                        .header("Authorization", "Bearer " + pmToken))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", org.hamcrest.Matchers.containsString("text/csv")));
    }
}
