package com.gymapp.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import com.gymapp.model.Gender;

public record UserRequest(
        @NotBlank @Size(max = 100) String name,
        @NotBlank @Size(max = 100) String surname,
        @NotNull Gender gender,
        @NotNull Double weight,
        @NotNull @Min(1) @Max(7) Integer gymDaysPerWeek,
        @NotNull Long userLevelId) {
}
