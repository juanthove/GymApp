package com.gymapp.dto.response;

public record ExerciseRecordsResponse(
        UserRecordResponse maleRecord,
        UserRecordResponse femaleRecord) {
}