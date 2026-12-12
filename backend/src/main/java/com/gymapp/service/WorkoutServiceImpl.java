package com.gymapp.service;

import com.gymapp.dto.request.WorkoutFullRequest;
import com.gymapp.dto.request.WorkoutRequest;
import com.gymapp.dto.response.ExerciseWeightResponse;
import com.gymapp.dto.response.WorkoutFullResponse;
import com.gymapp.dto.response.WorkoutResponse;
import com.gymapp.exception.ResourceNotFoundException;
import com.gymapp.model.Exercise;
import com.gymapp.model.User;
import com.gymapp.model.UserExercise;
import com.gymapp.model.Workout;
import com.gymapp.model.WorkoutDay;
import com.gymapp.model.WorkoutExercise;
import com.gymapp.model.WorkoutType;
import com.gymapp.repository.ExerciseRepository;
import com.gymapp.repository.UserExerciseRepository;
import com.gymapp.repository.UserRepository;
import com.gymapp.repository.WorkoutDayRepository;
import com.gymapp.repository.WorkoutExerciseRepository;
import com.gymapp.repository.WorkoutRepository;
import com.gymapp.repository.templates.WorkoutTemplateDayRepository;
import com.gymapp.repository.projection.ExerciseWeightProjection;
import com.gymapp.repository.WorkoutSetRepository;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class WorkoutServiceImpl implements WorkoutService {

    private final Path dayImagePath = Paths.get("uploads/day");

    @Autowired
    private WorkoutRepository workoutRepository;

    @Autowired
    private WorkoutDayRepository workoutDayRepository;

    @Autowired
    private WorkoutExerciseRepository workoutExerciseRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private WorkoutTemplateDayRepository workoutTemplateDayRepository;

    @Autowired
    private WorkoutSetRepository workoutSetRepository;

    @Autowired
    private UserExerciseRepository userExerciseRepository;

    @Autowired
    private ExerciseRepository exerciseRepository;

    @Override
    public List<WorkoutResponse> getAllWorkouts() {
        return workoutRepository.findAll().stream().map(this::toResponse).toList();
    }

    @Override
    public WorkoutResponse getWorkoutById(Long id) {
        return toResponse(workoutRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Workout not found")));
    }

    @Override
    public List<WorkoutResponse> getWorkoutsByUser(Long userId) {
        return workoutRepository.findByUserId(userId).stream().map(this::toResponse).toList();
    }

    @Override
    public WorkoutResponse createWorkout(WorkoutRequest request) {
        User user = userRepository.findById(request.userId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        Workout workout = new Workout();
        workout.setName(request.name());
        workout.setReps(request.reps());
        workout.setStartDate(request.startDate());
        workout.setEndDate(request.endDate());
        workout.setUser(user);
        return toResponse(workoutRepository.save(workout));
    }

    @Override
    public WorkoutResponse updateWorkout(Long id, WorkoutRequest request) {
        Workout workout = workoutRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Workout not found"));
        workout.setName(request.name());
        workout.setReps(request.reps());
        workout.setStartDate(request.startDate());
        workout.setEndDate(request.endDate());
        return toResponse(workoutRepository.save(workout));
    }

    @Override
    public void deleteWorkout(Long id) {
        workoutRepository.deleteById(id);
    }

    @Override
    public WorkoutFullResponse getFullWorkout(Long id) {
        Workout workout = workoutRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Workout not found"));

        List<WorkoutDay> days = workoutDayRepository.findByWorkoutIdOrderByDayOrder(id);
        List<WorkoutFullResponse.DayItem> dayList = new ArrayList<>();

        for (WorkoutDay day : days) {
            List<WorkoutExercise> exercises = workoutExerciseRepository.findByWorkoutDayId(day.getId());
            List<WorkoutFullResponse.ExerciseItem> exerciseList = exercises.stream()
                    .map(ex -> new WorkoutFullResponse.ExerciseItem(
                            ex.getId(), ex.getUserExercise().getId(), ex.getUserExercise().getExercise().getId(),
                            ex.getUserExercise().getExercise().getName(),
                            ex.getExerciseOrder(), ex.getUserExercise().getWeight(), ex.getComment(), ex.isCompleted(),
                            ex.getNextWeight()))
                    .toList();
            dayList.add(new WorkoutFullResponse.DayItem(
                    day.getId(), day.getName(), day.getMuscles(), day.getDayOrder(),
                    day.getMuscleImage(),
                    day.isAbdominal(), day.getStartedAt(), day.getFinishedAt(), day.getStatus(), exerciseList));
        }

        Long userId = workout.getUser() != null ? workout.getUser().getId() : null;
        return new WorkoutFullResponse(workout.getId(), workout.getName(), workout.getReps(),
                workout.getStartDate(), workout.getEndDate(), workout.getType(), userId, dayList);
    }

    @Override
    @Transactional
    public WorkoutResponse createFullWorkout(WorkoutFullRequest request) {

        User user = userRepository.findById(request.userId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        Workout workout = new Workout();
        workout.setName(request.name());
        workout.setReps(request.reps());
        workout.setStartDate(request.startDate());
        workout.setEndDate(request.endDate());
        workout.setUser(user);
        workout.setType(request.type());

        workout = workoutRepository.save(workout);

        createWorkoutDays(workout, user, request.days());

        return toResponse(workout);
    }

    private void createWorkoutDays(
            Workout workout,
            User user,
            List<WorkoutFullRequest.DayItem> days) {

        for (WorkoutFullRequest.DayItem dayData : days) {

            WorkoutDay day = new WorkoutDay();
            day.setName(dayData.name());
            day.setDayOrder(dayData.dayOrder());
            day.setMuscleImage(dayData.muscleImage());
            day.setMuscles(new HashSet<>(dayData.muscles()));
            day.setWorkout(workout);

            day = workoutDayRepository.save(day);

            if (workout.getType() == WorkoutType.FREE) {

                if (dayData.exercises() != null && !dayData.exercises().isEmpty()) {
                    throw new IllegalArgumentException(
                            "Free workouts cannot have predefined exercises");
                }

                continue;
            }

            if (dayData.exercises() == null || dayData.exercises().isEmpty()) {
                throw new IllegalArgumentException(
                        "Fixed workouts must have at least one exercise per day");
            }

            for (WorkoutFullRequest.ExerciseItem exData : dayData.exercises()) {

                // Buscar el ejercicio general
                Exercise exercise = exerciseRepository.findById(exData.exerciseId())
                        .orElseThrow(() -> new ResourceNotFoundException("Exercise not found"));

                // Buscar si el usuario ya tiene configurado este ejercicio
                UserExercise userExercise = userExerciseRepository
                        .findByUserIdAndExerciseId(user.getId(), exercise.getId())
                        .orElse(null);

                // Si no existe userExercise lo creo
                if (userExercise == null) {
                    userExercise = new UserExercise();
                    userExercise.setUser(user);
                    userExercise.setExercise(exercise);
                    userExercise.setWeight(exData.weight());

                } else if (!Objects.equals(userExercise.getWeight(), exData.weight())) {

                    // Actualizar el peso si es diferente
                    userExercise.setWeight(exData.weight());
                }

                // Guardar el UserExercise
                userExercise = userExerciseRepository.save(userExercise);

                // Crear WorkoutExercise utilizando el UserExercise obtenido
                WorkoutExercise workoutExercise = new WorkoutExercise();
                workoutExercise.setWorkoutDay(day);
                workoutExercise.setUserExercise(userExercise);
                workoutExercise.setExerciseOrder(exData.order());

                workoutExerciseRepository.save(workoutExercise);
            }
        }
    }

    @Override
    @Transactional
    public WorkoutResponse updateFullWorkout(Long id, WorkoutFullRequest request) {

        Workout workout = workoutRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Workout not found"));

        // 1. Comprobar si algún día está en curso
        List<WorkoutDay> existingDays = workoutDayRepository.findByWorkoutIdOrderByDayOrder(id);

        boolean hasStartedOrCompletedDay = existingDays.stream()
                .anyMatch(day -> day.getStartedAt() != null);

        if (hasStartedOrCompletedDay) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cannot update workout because it has already started");
        }

        // 2. Obtener el usuario
        User user = userRepository.findById(request.userId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        // 3. Actualizar los datos generales
        workout.setName(request.name());
        workout.setReps(request.reps());
        workout.setStartDate(request.startDate());
        workout.setEndDate(request.endDate());
        workout.setUser(user);
        workout.setType(request.type());

        workoutRepository.save(workout);

        // 4. Guardar los nombres de las imágenes anteriores
        Set<String> previousImageNames = existingDays.stream()
                .map(WorkoutDay::getMuscleImage)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());

        // 5. Eliminar ejercicios y sets de los días anteriores
        for (WorkoutDay day : existingDays) {

            List<WorkoutExercise> exercises = workoutExerciseRepository.findByWorkoutDayId(day.getId());

            for (WorkoutExercise exercise : exercises) {
                workoutSetRepository.deleteByWorkoutExerciseId(exercise.getId());
            }

            workoutExerciseRepository.deleteByWorkoutDayId(day.getId());
        }

        // 6. Eliminar los días anteriores
        workoutDayRepository.deleteByWorkoutId(id);

        // 7. Crear los nuevos días y sus ejercicios
        createWorkoutDays(workout, user, request.days());

        // 8. Eliminar imágenes que ya no se utilizan
        for (String imageName : previousImageNames) {
            deleteImageIfUnused(imageName);
        }

        return toResponse(workout);
    }

    @Override
    @Transactional
    public void deleteFullWorkout(Long id) {
        List<WorkoutDay> days = workoutDayRepository.findByWorkoutIdOrderByDayOrder(id);
        Set<String> previousImageNames = days.stream()
                .map(WorkoutDay::getMuscleImage)
                .filter(Objects::nonNull)
                .collect(java.util.stream.Collectors.toSet());

        for (WorkoutDay day : days) {
            workoutExerciseRepository.deleteByWorkoutDayId(day.getId());
        }

        workoutDayRepository.deleteByWorkoutId(id);
        workoutRepository.deleteById(id);

        for (String imageName : previousImageNames) {
            deleteImageIfUnused(imageName);
        }
    }

    private void deleteImageIfUnused(String imageName) {
        if (imageName == null || imageName.isBlank()) {
            return;
        }

        long workoutRefs = workoutDayRepository.countByMuscleImage(imageName);
        long templateRefs = workoutTemplateDayRepository.countByMuscleImage(imageName);

        if (workoutRefs + templateRefs > 0) {
            return;
        }

        try {
            Files.deleteIfExists(dayImagePath.resolve(imageName));
        } catch (IOException e) {
            throw new RuntimeException(e);
        }
    }

    @Override
    public List<ExerciseWeightResponse> syncWeights(
            Long userId,
            List<Long> exerciseIds) {

        if (exerciseIds == null || exerciseIds.isEmpty()) {
            return List.of();
        }

        List<ExerciseWeightProjection> weights = workoutSetRepository.findWeightsToSync(userId, exerciseIds);

        Map<Long, Double> weightsByExercise = new HashMap<>();

        for (ExerciseWeightProjection weight : weights) {
            weightsByExercise.put(
                    weight.getExerciseId(),
                    weight.getWeight());
        }

        return exerciseIds.stream()
                .distinct()
                .map(id -> new ExerciseWeightResponse(
                        id,
                        weightsByExercise.get(id)))
                .toList();
    }

    private WorkoutResponse toResponse(Workout w) {
        Long userId = w.getUser() != null ? w.getUser().getId() : null;
        return new WorkoutResponse(w.getId(), w.getName(), w.getReps(), w.getStartDate(), w.getEndDate(), w.getType(),
                userId);
    }
}
