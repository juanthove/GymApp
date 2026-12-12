package com.gymapp.dto.response;

public record ExerciseForUserResponse(
        Long id,
        String name,
        Integer exerciseOrder,
        Double weight) {
}