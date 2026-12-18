package com.gymapp.dto.response;

public record UserRecordResponse(
        Long userId,
        String name,
        String surname,
        String image,
        Double weight) {
}
