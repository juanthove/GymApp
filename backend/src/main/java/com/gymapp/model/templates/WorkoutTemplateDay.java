package com.gymapp.model.templates;

import java.util.HashSet;
import java.util.Set;

import com.gymapp.model.MuscleType;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
public class WorkoutTemplateDay {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name; // Day 1, Push, Pull, etc

    private Integer dayOrder;

    private String muscleImage; // Imagen del cuerpo con los musculos

    @ElementCollection
    @CollectionTable(name = "workout_template_day_muscles", joinColumns = @JoinColumn(name = "workout_template_day_id"))
    @Enumerated(EnumType.STRING)
    @Column(name = "muscle")
    private Set<MuscleType> muscles = new HashSet<>();

    @ManyToOne
    @JoinColumn(name = "template_id")
    private WorkoutTemplate template;
}
