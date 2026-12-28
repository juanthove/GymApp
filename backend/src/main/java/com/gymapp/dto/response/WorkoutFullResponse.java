package com.gymapp.dto.response;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import com.gymapp.model.MuscleType;
import com.gymapp.model.WorkoutType;

import java.util.Set;

public record WorkoutFullResponse(
        Long id,
        String name,
        Integer reps,
        LocalDate startDate,
        LocalDate endDate,
        WorkoutType type,
        boolean superserie,
        Long userId,
        List<DayItem> days) {
    public record DayItem(
            Long id,
            String name,
            Set<MuscleType> originalMuscles,
            Set<MuscleType> muscles,
            int dayOrder,
            String muscleImage,
            boolean abdominal,
            LocalDateTime startedAt,
            LocalDateTime finishedAt,
            String status,
            List<ExerciseItem> exercises) {
    }

    public record ExerciseItem(
            Long id,
            Long userExerciseId,
            Long exerciseId,
            String exerciseName,
            Integer order,
            Double weight,
            String comment,
            boolean completed,
            Double nextWeight) {
    }
}
