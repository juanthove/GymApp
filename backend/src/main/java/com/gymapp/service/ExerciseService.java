package com.gymapp.service;

import com.gymapp.dto.request.ExerciseRequest;
import com.gymapp.dto.response.ExerciseResponse;
import com.gymapp.model.Exercise;
import org.springframework.core.io.Resource;
import org.springframework.http.ResponseEntity;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;

public interface ExerciseService {

    List<ExerciseResponse> getAllExercises();

    ExerciseResponse getExerciseById(Long id);

    ExerciseResponse createExercise(
            ExerciseRequest request,
            MultipartFile image,
            MultipartFile video,
            MultipartFile icon) throws IOException;

    ExerciseResponse updateExercise(
            Long id,
            ExerciseRequest request,
            MultipartFile image,
            MultipartFile video,
            MultipartFile icon,
            Boolean deleteImage,
            Boolean deleteVideo,
            Boolean deleteIcon) throws IOException;

    void deleteExercise(Long id) throws IOException;

    ResponseEntity<Resource> getExerciseImage(String filename) throws IOException;

    ResponseEntity<Resource> getExerciseVideo(String filename) throws IOException;

    ResponseEntity<Resource> getExerciseIcon(String filename) throws IOException;

    List<Exercise> getAllOrdered();

    void updateExercisesOrder(List<Long> exerciseIds);
}
