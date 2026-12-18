package com.gymapp.dto.request.templates;

import com.gymapp.model.WorkoutType;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.NotNull;

public record WorkoutTemplateRequest(
        @NotBlank @Size(max = 100) String name,
        @Size(max = 500) String description,
        @NotNull WorkoutType type,
        @NotNull boolean superserie) {
}
