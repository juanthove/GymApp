package com.gymapp.dto.response;

import com.gymapp.model.ExerciseMode;
import com.gymapp.model.ExerciseType;
import com.gymapp.model.MuscleType;

public record UserExerciseResponse(
        Long id,
        Long exerciseId,
        String exerciseName,
        MuscleType muscle,
        ExerciseType type,
        ExerciseMode mode,
        Integer exerciseOrder,
        Double weight,
        String description,
        String image,
        String video,
        String icon) {
}