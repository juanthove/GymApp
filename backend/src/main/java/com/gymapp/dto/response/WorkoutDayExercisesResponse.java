package com.gymapp.dto.response;

import java.util.List;
import java.util.Set;

import com.gymapp.model.MuscleType;
import com.gymapp.model.WorkoutType;

public record WorkoutDayExercisesResponse(
        Long id,
        Integer reps,
        WorkoutType type,
        boolean superserie,
        Set<MuscleType> muscles,
        List<UserExerciseResponse> availableExercises,
        List<WorkoutExerciseResponse> exercises,
        List<Long> selectedExerciseIds,
        List<RuleAlertResponse> alerts) {
}
