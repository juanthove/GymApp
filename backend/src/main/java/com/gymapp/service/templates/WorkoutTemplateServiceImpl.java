package com.gymapp.service.templates;

import com.gymapp.dto.request.templates.WorkoutTemplateFullRequest;
import com.gymapp.dto.response.templates.WorkoutTemplateFullResponse;
import com.gymapp.dto.response.templates.WorkoutTemplateResponse;
import com.gymapp.exception.ResourceNotFoundException;
import com.gymapp.model.Exercise;
import com.gymapp.model.templates.*;
import com.gymapp.repository.WorkoutDayRepository;
import com.gymapp.repository.ExerciseRepository;
import com.gymapp.repository.templates.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.stream.Collectors;
import java.util.Map;
import java.util.Set;
import java.util.Objects;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.Files;
import java.io.IOException;

@Service
public class WorkoutTemplateServiceImpl implements WorkoutTemplateService {

    private final Path dayImagePath = Paths.get("uploads/day");

    @Autowired
    private WorkoutTemplateRepository templateRepo;

    @Autowired
    private WorkoutTemplateDayRepository dayRepo;

    @Autowired
    private WorkoutTemplateExerciseRepository exerciseRepo;

    @Autowired
    private ExerciseRepository exerciseRepository;

    @Autowired
    private WorkoutDayRepository workoutDayRepository;

    @Override
    public List<WorkoutTemplateResponse> getAllTemplates() {
        return templateRepo.findAll().stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    @Transactional
    public WorkoutTemplateResponse createFullTemplate(WorkoutTemplateFullRequest request) {

        WorkoutTemplate template = new WorkoutTemplate();
        template.setName(request.name());
        template.setDescription(request.description());
        template.setType(request.type());
        template.setSuperserie(request.superserie());
        template = templateRepo.save(template);

        for (WorkoutTemplateFullRequest.DayItem d : request.days()) {

            WorkoutTemplateDay day = new WorkoutTemplateDay();
            day.setName(d.name());
            day.setDayOrder(d.dayOrder());
            day.setMuscleImage(d.muscleImage());
            day.setMuscles(d.muscles() != null
                    ? new HashSet<>(d.muscles())
                    : new HashSet<>());
            day.setTemplate(template);
            day = dayRepo.save(day);

            for (WorkoutTemplateFullRequest.ExerciseItem ex : d.exercises()) {

                Exercise exercise = exerciseRepository.findById(ex.exerciseId())
                        .orElseThrow(() -> new ResourceNotFoundException("Exercise not found"));

                WorkoutTemplateExercise te = new WorkoutTemplateExercise();
                te.setTemplateDay(day);
                te.setExercise(exercise);
                te.setExerciseOrder(ex.order());

                exerciseRepo.save(te);
            }
        }

        return toResponse(template);
    }

    @Override
    public WorkoutTemplateFullResponse getFullTemplate(Long id) {

        WorkoutTemplate template = templateRepo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Template not found"));

        List<WorkoutTemplateDay> days = dayRepo.findByTemplateIdOrderByDayOrder(id);

        List<WorkoutTemplateFullResponse.DayItem> dayList = new ArrayList<>();

        for (WorkoutTemplateDay day : days) {

            List<WorkoutTemplateExercise> exercises = exerciseRepo.findByTemplateDayIdOrderByExerciseOrder(day.getId());

            List<WorkoutTemplateFullResponse.ExerciseItem> exList = exercises.stream()
                    .map(ex -> new WorkoutTemplateFullResponse.ExerciseItem(
                            ex.getId(),
                            ex.getExercise().getId(),
                            ex.getExercise().getName(),
                            ex.getExerciseOrder()))
                    .toList();

            dayList.add(new WorkoutTemplateFullResponse.DayItem(
                    day.getId(),
                    day.getName(),
                    day.getMuscles(),
                    day.getDayOrder(),
                    day.getMuscleImage(),
                    exList));
        }

        return new WorkoutTemplateFullResponse(
                template.getId(),
                template.getName(),
                template.getDescription(),
                template.getType(),
                template.isSuperserie(),
                dayList);
    }

    @Override
    @Transactional
    public WorkoutTemplateResponse updateFullTemplate(Long id, WorkoutTemplateFullRequest request) {

        WorkoutTemplate template = templateRepo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Template not found"));

        template.setName(request.name());
        template.setDescription(request.description());
        template.setType(request.type());
        template.setSuperserie(request.superserie());
        templateRepo.save(template);

        // Traer existentes
        List<WorkoutTemplateDay> existingDays = dayRepo.findByTemplateId(id);
        Set<String> previousImageNames = existingDays.stream()
                .map(WorkoutTemplateDay::getMuscleImage)
                .filter(Objects::nonNull)
                .collect(java.util.stream.Collectors.toSet());

        Map<Long, WorkoutTemplateDay> existingMap = existingDays.stream()
                .collect(Collectors.toMap(WorkoutTemplateDay::getId, d -> d));

        for (WorkoutTemplateFullRequest.DayItem d : request.days()) {

            WorkoutTemplateDay day;

            // Update
            if (d.id() != null && existingMap.containsKey(d.id())) {

                day = existingMap.get(d.id());

                day.setName(d.name());
                day.setDayOrder(d.dayOrder());
                day.setMuscleImage(d.muscleImage());
                day.setMuscles(d.muscles() != null
                        ? new HashSet<>(d.muscles())
                        : new HashSet<>());

                day = dayRepo.save(day);

                existingMap.remove(d.id());

            } else {
                // Create
                day = new WorkoutTemplateDay();
                day.setName(d.name());
                day.setDayOrder(d.dayOrder());
                day.setMuscleImage(d.muscleImage());
                day.setMuscles(d.muscles() != null
                        ? new HashSet<>(d.muscles())
                        : new HashSet<>());
                day.setTemplate(template);

                day = dayRepo.save(day);
            }

            exerciseRepo.deleteByTemplateDayId(day.getId());

            for (WorkoutTemplateFullRequest.ExerciseItem ex : d.exercises()) {

                Exercise exercise = exerciseRepository.findById(ex.exerciseId())
                        .orElseThrow(() -> new ResourceNotFoundException("Exercise not found"));

                WorkoutTemplateExercise te = new WorkoutTemplateExercise();
                te.setTemplateDay(day);
                te.setExercise(exercise);
                te.setExerciseOrder(ex.order());

                exerciseRepo.save(te);
            }
        }

        // Delete ya no existen
        for (WorkoutTemplateDay toDelete : existingMap.values()) {
            exerciseRepo.deleteByTemplateDayId(toDelete.getId());
            dayRepo.delete(toDelete);
        }

        for (String imageName : previousImageNames) {
            deleteImageIfUnused(imageName);
        }

        return toResponse(template);
    }

    @Override
    @Transactional
    public void deleteFullTemplate(Long id) {

        List<WorkoutTemplateDay> days = dayRepo.findByTemplateId(id);
        Set<String> previousImageNames = days.stream()
                .map(WorkoutTemplateDay::getMuscleImage)
                .filter(Objects::nonNull)
                .collect(java.util.stream.Collectors.toSet());

        for (WorkoutTemplateDay day : days) {
            exerciseRepo.deleteByTemplateDayId(day.getId());
        }

        dayRepo.deleteByTemplateId(id);
        templateRepo.deleteById(id);

        for (String imageName : previousImageNames) {
            deleteImageIfUnused(imageName);
        }
    }

    private void deleteImageIfUnused(String imageName) {
        if (imageName == null || imageName.isBlank()) {
            return;
        }

        long workoutRefs = workoutDayRepository.countByMuscleImage(imageName);
        long templateRefs = dayRepo.countByMuscleImage(imageName);

        if (workoutRefs + templateRefs > 0) {
            return;
        }

        try {
            Files.deleteIfExists(dayImagePath.resolve(imageName));
        } catch (IOException e) {
            throw new RuntimeException(e);
        }
    }

    private WorkoutTemplateResponse toResponse(WorkoutTemplate template) {
        return new WorkoutTemplateResponse(
                template.getId(),
                template.getName(),
                template.getDescription(),
                template.getType(),
                template.isSuperserie());
    }
}