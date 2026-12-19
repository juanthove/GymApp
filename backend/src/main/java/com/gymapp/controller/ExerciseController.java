package com.gymapp.controller;

import com.gymapp.dto.request.ExerciseRequest;
import com.gymapp.dto.response.ExerciseResponse;
import com.gymapp.model.Exercise;
import com.gymapp.service.ExerciseService;

import jakarta.validation.Valid;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.Resource;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;

@RestController
@RequestMapping("/api/exercises")
public class ExerciseController {

    @Autowired
    private ExerciseService exerciseService;

    @GetMapping
    public List<ExerciseResponse> getAllExercises() {
        return exerciseService.getAllExercises();
    }

    @GetMapping("/{id}")
    public ExerciseResponse getExerciseById(@PathVariable Long id) {
        return exerciseService.getExerciseById(id);
    }

    @PostMapping
    public ExerciseResponse createExercise(
            @Valid @RequestPart("exercise") ExerciseRequest request,
            @RequestPart(value = "image", required = false) MultipartFile image,
            @RequestPart(value = "video", required = false) MultipartFile video,
            @RequestPart(value = "icon", required = false) MultipartFile icon) throws IOException {

        return exerciseService.createExercise(request, image, video, icon);
    }

    @PutMapping("/{id}")
    public ExerciseResponse updateExercise(
            @PathVariable Long id,
            @Valid @RequestPart("exercise") ExerciseRequest request,
            @RequestPart(value = "image", required = false) MultipartFile image,
            @RequestPart(value = "video", required = false) MultipartFile video,
            @RequestPart(value = "icon", required = false) MultipartFile icon,
            @RequestParam(value = "deleteImage", required = false) Boolean deleteImage,
            @RequestParam(value = "deleteVideo", required = false) Boolean deleteVideo,
            @RequestParam(value = "deleteIcon", required = false) Boolean deleteIcon) throws IOException {

        return exerciseService.updateExercise(
                id, request, image, video, icon,
                deleteImage, deleteVideo, deleteIcon);
    }

    @GetMapping("/icon/{filename}")
    public ResponseEntity<Resource> getExerciseIcon(@PathVariable String filename) throws IOException {
        return exerciseService.getExerciseIcon(filename);
    }

    @DeleteMapping("/{id}")
    public void deleteExercise(@PathVariable Long id) throws IOException {
        exerciseService.deleteExercise(id);
    }

    @GetMapping("/image/{filename}")
    public ResponseEntity<Resource> getExerciseImage(@PathVariable String filename) throws IOException {
        return exerciseService.getExerciseImage(filename);
    }

    @GetMapping("/video/{filename}")
    public ResponseEntity<Resource> getExerciseVideo(@PathVariable String filename) throws IOException {
        return exerciseService.getExerciseVideo(filename);
    }

    @GetMapping("/ordered")
    public ResponseEntity<List<Exercise>> getAllOrdered() {
        return ResponseEntity.ok(exerciseService.getAllOrdered());
    }

    @PutMapping("/order")
    public ResponseEntity<Void> updateExercisesOrder(
            @RequestBody List<Long> exerciseIds) {

        exerciseService.updateExercisesOrder(exerciseIds);

        return ResponseEntity.noContent().build();
    }
}
