package com.gymapp.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
public class WorkoutExercise {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "workout_day_id")
    private WorkoutDay workoutDay;

    @ManyToOne
    @JoinColumn(name = "user_exercise_id", nullable = false)
    private UserExercise userExercise;

    private Integer exerciseOrder;

    private Double plannedWeight;

    private Double usedWeight;

    private boolean completed = false;

    private String comment;

    private Double nextWeight;
}
