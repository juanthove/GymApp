package com.gymapp.service;

import java.util.List;
import java.time.LocalDateTime;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.gymapp.model.UserExercise;
import com.gymapp.model.WorkoutDay;
import com.gymapp.model.WorkoutExercise;
import com.gymapp.model.WorkoutSet;
import com.gymapp.repository.UserExerciseRepository;
import com.gymapp.repository.WorkoutDayRepository;
import com.gymapp.repository.WorkoutExerciseRepository;
import com.gymapp.repository.WorkoutSetRepository;

@Service
public class WorkoutDayFinalizationService {

    @Autowired
    private WorkoutDayRepository workoutDayRepository;

    @Autowired
    private WorkoutExerciseRepository workoutExerciseRepository;

    @Autowired
    private WorkoutSetRepository workoutSetRepository;

    @Autowired
    private UserExerciseRepository userExerciseRepository;

    @Autowired
    private SelectedWorkoutExerciseService selectedWorkoutExerciseService;

    public void finalizeInProgressDays(List<WorkoutDay> days, LocalDateTime finishedAt) {

        for (WorkoutDay day : days) {
            if (day.getStartedAt() == null || day.getFinishedAt() != null) {
                continue;
            }

            List<Long> selectedIds = selectedWorkoutExerciseService.getSelectedIds(day.getId());

            for (Long exerciseId : selectedIds) {

                WorkoutExercise exercise = workoutExerciseRepository
                        .findById(exerciseId)
                        .orElse(null);

                if (exercise == null
                        || exercise.isCompleted()
                        || exercise.getWorkoutDay() == null
                        || !exercise.getWorkoutDay().getId().equals(day.getId())) {
                    continue;
                }

                List<WorkoutSet> sets = workoutSetRepository
                        .findByWorkoutExerciseIdOrderBySetNumber(exerciseId);

                if (sets.isEmpty()) {
                    continue;
                }

                Double usedWeight = sets.stream()
                        .map(WorkoutSet::getWeight)
                        .filter(weight -> weight != null)
                        .max(Double::compareTo)
                        .orElse(null);

                if (usedWeight == null) {
                    continue;
                }

                exercise.setUsedWeight(usedWeight);
                exercise.setCompleted(true);

                if (!day.getWorkout().isSuperserie()) {
                    UserExercise userExercise = exercise.getUserExercise();
                    Double currentWeight = userExercise.getWeight();

                    Double nextWeight = currentWeight == null
                            ? usedWeight
                            : Math.max(currentWeight, usedWeight);

                    exercise.setNextWeight(nextWeight);

                    if (currentWeight == null || usedWeight > currentWeight) {
                        userExercise.setWeight(usedWeight);
                        userExerciseRepository.save(userExercise);
                    }
                } else {
                    exercise.setNextWeight(null);
                }

                workoutExerciseRepository.save(exercise);
            }

            day.setFinishedAt(finishedAt);
            workoutDayRepository.save(day);

            selectedWorkoutExerciseService.deleteSelectedFile(day.getId());
        }
    }
}
