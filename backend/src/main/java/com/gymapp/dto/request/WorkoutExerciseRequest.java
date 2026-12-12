package com.gymapp.dto.request;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

public record WorkoutExerciseRequest(
        @NotNull Long workoutDayId,
        @NotNull Long userExerciseId,
        @NotNull @PositiveOrZero Integer exerciseOrder,
        @Size(max = 500) String comment) {
}
