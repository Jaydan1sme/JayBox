package cn.jaybox.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record RecordRequest(
        @NotBlank @Pattern(regexp = "mines|dice|cards") String game,
        @NotBlank @Size(max = 160) String result) {}

