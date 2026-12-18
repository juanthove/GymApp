package com.gymapp.dto.response.templates;

import com.gymapp.model.WorkoutType;

public record WorkoutTemplateResponse(
        Long id,
        String name,
        String description,
        WorkoutType type,
        boolean superserie) {
}
