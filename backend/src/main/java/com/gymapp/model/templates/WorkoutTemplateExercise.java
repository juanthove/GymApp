package com.gymapp.model.templates;

import com.gymapp.model.Exercise;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
public class WorkoutTemplateExercise {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "template_day_id")
    private WorkoutTemplateDay templateDay;

    @ManyToOne
    @JoinColumn(name = "exercise_id")
    private Exercise exercise;

    private Integer exerciseOrder; // orden del ejercicio dentro del día
}
