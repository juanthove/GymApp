package com.gymapp.dto.response;

import com.gymapp.model.Gender;

public record UserResponse(
        Long id,
        String name,
        String surname,
        Gender gender,
        Double weight,
        boolean logged,
        Integer gymDaysPerWeek,
        String image,
        Long currentWorkoutId,
        Long userLevelId,
        boolean registerSets,
        Long inProgressWorkoutDayId) {
}
