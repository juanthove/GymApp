package com.gymapp.dto.request;

import com.gymapp.model.ExerciseMode;
import com.gymapp.model.ExerciseType;
import com.gymapp.model.MuscleType;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ExerciseRequest(
        @NotBlank @Size(max = 100) String name,
        @Size(max = 1000) String description,
        @NotNull MuscleType muscle,
        @NotNull ExerciseType type,
        ExerciseMode mode,
        @NotNull @DecimalMin("0.0") @DecimalMax("1.0") Double bodyWeightFactor) {
}