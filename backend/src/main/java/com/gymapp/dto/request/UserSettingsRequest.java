package com.gymapp.dto.request;

public record UserSettingsRequest(
        Boolean registerSets,
        Double weight) {
}
