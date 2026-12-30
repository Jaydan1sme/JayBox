package cn.jaybox.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RuleRequest(
        @NotBlank @Size(max = 16) String title,
        @NotBlank @Size(max = 160) String description) {}

