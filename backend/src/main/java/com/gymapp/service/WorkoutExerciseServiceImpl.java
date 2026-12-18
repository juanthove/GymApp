package com.gymapp.service;

import com.gymapp.dto.request.WorkoutExerciseRequest;
import com.gymapp.dto.response.UserExerciseResponse;
import com.gymapp.dto.response.WorkoutExerciseResponse;
import com.gymapp.exception.ResourceNotFoundException;
import com.gymapp.model.ExerciseType;
import com.gymapp.model.Exercise;
import com.gymapp.model.UserExercise;
import com.gymapp.model.WorkoutDay;
import com.gymapp.model.WorkoutExercise;
import com.gymapp.model.WorkoutType;
import com.gymapp.repository.UserExerciseRepository;
import com.gymapp.repository.WorkoutDayRepository;
import com.gymapp.repository.WorkoutExerciseRepository;
import com.gymapp.repository.WorkoutSetRepository;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class WorkoutExerciseServiceImpl implements WorkoutExerciseService {

    @Autowired
    private WorkoutExerciseRepository workoutExerciseRepository;

    @Autowired
    private WorkoutDayRepository workoutDayRepository;

    @Autowired
    private UserExerciseRepository userExerciseRepository;

    @Autowired
    private SelectedWorkoutExerciseService selectedWorkoutExerciseService;

    @Autowired
    private WorkoutSetRepository workoutSetRepository;

    @Autowired
    private PersonalRecordService personalRecordService;

    @Override
    public List<WorkoutExerciseResponse> getAllWorkoutExercises() {
        return workoutExerciseRepository.findAll().stream().map(this::toResponse).toList();
    }

    @Override
    public WorkoutExerciseResponse getWorkoutExerciseById(Long id) {
        return toResponse(workoutExerciseRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("WorkoutExercise not found")));
    }

    @Override
    public List<WorkoutExerciseResponse> getExercisesByDay(Long dayId) {
        WorkoutDay day = workoutDayRepository.findById(dayId)
                .orElseThrow(() -> new ResourceNotFoundException("WorkoutDay not found"));

        if (day.isAbdominal()) {
            return workoutExerciseRepository
                    .findByWorkoutDayIdAndUserExercise_Exercise_TypeOrderByExerciseOrder(dayId, ExerciseType.ABDOMINAL)
                    .stream().map(this::toResponse).toList();
        }
        return workoutExerciseRepository.findByWorkoutDayIdOrderByExerciseOrder(dayId)
                .stream().map(this::toResponse).toList();
    }

    @Override
    public WorkoutExerciseResponse createWorkoutExercise(WorkoutExerciseRequest request) {
        WorkoutDay day = workoutDayRepository.findById(request.workoutDayId())
                .orElseThrow(() -> new ResourceNotFoundException("WorkoutDay not found"));
        UserExercise userExercise = userExerciseRepository.findById(request.userExerciseId())
                .orElseThrow(() -> new ResourceNotFoundException("Exercise not found"));
        WorkoutExercise workoutExercise = new WorkoutExercise();
        workoutExercise.setWorkoutDay(day);
        workoutExercise.setUserExercise(userExercise);
        workoutExercise.setExerciseOrder(request.exerciseOrder());
        workoutExercise.setPlannedWeight(userExercise.getWeight());
        workoutExercise.setComment(request.comment());
        return toResponse(workoutExerciseRepository.save(workoutExercise));
    }

    @Override
    public WorkoutExerciseResponse updateWorkoutExercise(Long id, WorkoutExerciseRequest request) {
        WorkoutExercise workoutExercise = workoutExerciseRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("WorkoutExercise not found"));
        WorkoutDay day = workoutDayRepository.findById(request.workoutDayId())
                .orElseThrow(() -> new ResourceNotFoundException("WorkoutDay not found"));
        UserExercise userExercise = userExerciseRepository.findById(request.userExerciseId())
                .orElseThrow(() -> new ResourceNotFoundException("Exercise not found"));
        workoutExercise.setWorkoutDay(day);
        workoutExercise.setUserExercise(userExercise);
        workoutExercise.setExerciseOrder(request.exerciseOrder());
        workoutExercise.setPlannedWeight(userExercise.getWeight());
        workoutExercise.setComment(request.comment());
        return toResponse(workoutExerciseRepository.save(workoutExercise));
    }

    @Override
    public void deleteWorkoutExercise(Long id) {
        workoutExerciseRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("WorkoutExercise not found"));

        // Elimina los sets del ejercicio
        workoutSetRepository.deleteByWorkoutExerciseId(id);

        // Elimina el ejercicio
        workoutExerciseRepository.deleteById(id);
    }

    // Completa el workout exercise colocando completed, usedWeight y nextWeight
    @Override
    public WorkoutExerciseResponse completeWorkoutExercise(
            Long id, Double usedWeight, Double nextWeight) {

        WorkoutExercise exercise = workoutExerciseRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Exercise not found"));

        exercise.setCompleted(true);
        exercise.setUsedWeight(usedWeight);
        exercise.setNextWeight(nextWeight);

        return toResponse(workoutExerciseRepository.save(exercise));
    }

    @Override
    public WorkoutExerciseResponse uncompleteWorkoutExercise(Long id) {
        WorkoutExercise exercise = workoutExerciseRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Exercise not found"));
        exercise.setCompleted(false);
        exercise.setNextWeight(null);
        exercise.setUsedWeight(null);

        return toResponse(workoutExerciseRepository.save(exercise));
    }

    private WorkoutExerciseResponse toResponse(WorkoutExercise workoutExercise) {

        Long dayId = workoutExercise.getWorkoutDay() != null
                ? workoutExercise.getWorkoutDay().getId()
                : null;

        UserExerciseResponse userExerciseResponse = null;

        if (workoutExercise.getUserExercise() != null) {
            UserExercise userExercise = workoutExercise.getUserExercise();

            Exercise exercise = userExercise.getExercise();

            userExerciseResponse = new UserExerciseResponse(
                    userExercise.getId(),
                    exercise.getId(),
                    exercise.getName(),
                    exercise.getMuscle(),
                    exercise.getType(),
                    exercise.getMode(),
                    exercise.getExerciseOrder(),
                    userExercise.getWeight(),
                    exercise.getDescription(),
                    exercise.getImage(),
                    exercise.getVideo(),
                    exercise.getIcon());
        }

        boolean selected = dayId != null
                && workoutExercise.getId() != null
                && selectedWorkoutExerciseService.isSelected(dayId, workoutExercise.getId());

        return new WorkoutExerciseResponse(
                workoutExercise.getId(),
                dayId,
                workoutExercise.getExerciseOrder(),
                workoutExercise.getPlannedWeight(),
                workoutExercise.getComment(),
                workoutExercise.getUsedWeight(),
                workoutExercise.isCompleted(),
                workoutExercise.getNextWeight(),
                selected,
                null,
                userExerciseResponse,
                null);
    }

    // Response con los records
    private WorkoutExerciseResponse toResponseWithRecords(WorkoutExercise workoutExercise) {

        WorkoutExerciseResponse response = toResponse(workoutExercise);

        Long exerciseId = workoutExercise.getUserExercise()
                .getExercise()
                .getId();

        return new WorkoutExerciseResponse(
                response.id(),
                response.workoutDayId(),
                response.exerciseOrder(),
                response.plannedWeight(),
                response.comment(),
                response.usedWeight(),
                response.completed(),
                response.nextWeight(),
                response.selected(),
                response.lastPerformedDate(),
                response.userExercise(),
                personalRecordService.getExerciseRecords(exerciseId));
    }

    @Override
    @Transactional
    public WorkoutExerciseResponse markWorkoutExerciseSelected(Long dayId, Long exerciseId) {
        WorkoutDay day = workoutDayRepository.findById(dayId)
                .orElseThrow(() -> new ResourceNotFoundException("WorkoutDay not found"));

        if (day.getWorkout().getType() == WorkoutType.FIXED) {
            // FIXED: recibimos el ID del WorkoutExercise existente.
            WorkoutExercise workoutExercise = workoutExerciseRepository.findById(exerciseId)
                    .orElseThrow(() -> new ResourceNotFoundException("WorkoutExercise not found"));

            if (!workoutExercise.getWorkoutDay().getId().equals(dayId)) {
                throw new IllegalArgumentException("WorkoutExercise does not belong to this day");
            }

            selectedWorkoutExerciseService.markSelected(dayId, workoutExercise.getId());

            return toResponseWithRecords(workoutExercise);
        }

        // FREE: recibimos el ID del UserExercise.
        UserExercise userExercise = userExerciseRepository.findById(exerciseId)
                .orElseThrow(() -> new ResourceNotFoundException("UserExercise not found"));

        // Evitar duplicados.
        List<WorkoutExercise> existingExercises = workoutExerciseRepository
                .findByWorkoutDayIdOrderByExerciseOrder(dayId);

        WorkoutExercise existing = existingExercises.stream()
                .filter(we -> we.getUserExercise().getId().equals(userExercise.getId()))
                .findFirst()
                .orElse(null);

        if (existing != null) {
            selectedWorkoutExerciseService.markSelected(dayId, existing.getId());
            return toResponseWithRecords(existing);
        }

        // Crear el WorkoutExercise reutilizando el método existente.
        WorkoutExerciseRequest request = new WorkoutExerciseRequest(
                dayId,
                userExercise.getId(),
                userExercise.getExercise().getExerciseOrder(),
                null);

        WorkoutExerciseResponse response = createWorkoutExercise(request);

        // Guardamos en el JSON el ID del WorkoutExercise creado.
        selectedWorkoutExerciseService.markSelected(dayId, response.id());

        // Devolverlo para que el frontend pueda incorporarlo a su estado.
        return toResponseWithRecords(
                workoutExerciseRepository.findById(response.id())
                        .orElseThrow(() -> new ResourceNotFoundException("WorkoutExercise not found")));
    }

    @Override
    @Transactional
    public void unmarkWorkoutExerciseSelected(Long dayId, Long workoutExerciseId) {
        WorkoutDay day = workoutDayRepository.findById(dayId)
                .orElseThrow(() -> new ResourceNotFoundException("WorkoutDay not found"));

        WorkoutExercise workoutExercise = workoutExerciseRepository.findById(workoutExerciseId)
                .orElseThrow(() -> new ResourceNotFoundException("WorkoutExercise not found"));

        if (!workoutExercise.getWorkoutDay().getId().equals(dayId)) {
            throw new IllegalArgumentException("WorkoutExercise does not belong to this day");
        }

        // Quitar del JSON.
        selectedWorkoutExerciseService.unmarkSelected(dayId, workoutExerciseId);

        // Eliminar siempre sus sets.
        workoutSetRepository.deleteByWorkoutExerciseId(workoutExerciseId);

        // En FREE también elimino el WorkoutExercise.
        if (day.getWorkout().getType() == WorkoutType.FREE) {
            workoutExerciseRepository.delete(workoutExercise);
        }
    }

    @Override
    public boolean isWorkoutExerciseSelected(Long dayId, Long workoutExerciseId) {
        return selectedWorkoutExerciseService.isSelected(dayId, workoutExerciseId);
    }

    @Override
    public void deleteSelectedWorkoutDayFile(Long dayId) {
        selectedWorkoutExerciseService.deleteSelectedFile(dayId);
    }
}
