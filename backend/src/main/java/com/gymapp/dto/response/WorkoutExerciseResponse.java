package com.gymapp.dto.response;

import java.time.LocalDate;

public record WorkoutExerciseResponse(
        Long id,
        Long workoutDayId,
        Integer exerciseOrder,
        String comment,
        Double usedWeight,
        boolean completed,
        Double nextWeight,
        boolean selected,
        LocalDate lastPerformedDate,
        UserExerciseResponse userExercise,
        ExerciseRecordsResponse exerciseRecords) {
}
