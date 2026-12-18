package com.gymapp.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;

import com.gymapp.model.MuscleType;
import com.gymapp.model.WorkoutType;

public record WorkoutFullRequest(
        @NotNull Long userId,
        @NotBlank @Size(max = 100) String name,
        @NotNull @Positive Integer reps,
        @NotNull LocalDate startDate,
        @NotNull LocalDate endDate,
        @NotNull Boolean closeInProgressWorkout,
        @NotNull WorkoutType type,
        @NotNull Boolean superserie,
        @NotNull @NotEmpty List<@Valid DayItem> days) {
    public record DayItem(
            @NotBlank @Size(max = 100) String name,
            @NotNull @PositiveOrZero Integer dayOrder,
            String muscleImage,
            @NotNull Set<MuscleType> muscles,
            List<@Valid ExerciseItem> exercises) {
    }

    public record ExerciseItem(
            @NotNull Long exerciseId,
            @NotNull @PositiveOrZero Double weight,
            @NotNull @PositiveOrZero Integer order) {
    }
}
