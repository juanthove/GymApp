package com.gymapp.dto.response;

import java.time.LocalDate;

import com.gymapp.model.WorkoutType;

public record WorkoutResponse(
        Long id,
        String name,
        Integer reps,
        LocalDate startDate,
        LocalDate endDate,
        WorkoutType type,
        boolean superserie,
        Long userId) {
}
