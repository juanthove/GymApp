//Representa un día de entrenamiento dentro de un workout, con su nombre, músculos trabajados y ejercicios asociados

package com.gymapp.model;

import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.Set;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
public class WorkoutDay {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;

    private int dayOrder;

    private String muscleImage;

    private boolean abdominal = false;

    private LocalDateTime startedAt;

    private LocalDateTime finishedAt;

    @ElementCollection
    @CollectionTable(name = "workout_day_original_muscles", joinColumns = @JoinColumn(name = "workout_day_id"))
    @Enumerated(EnumType.STRING)
    @Column(name = "muscle")
    private Set<MuscleType> originalMuscles = new HashSet<>();

    @ElementCollection
    @CollectionTable(name = "workout_day_muscles", joinColumns = @JoinColumn(name = "workout_day_id"))
    @Enumerated(EnumType.STRING)
    @Column(name = "muscle")
    private Set<MuscleType> muscles = new HashSet<>();

    @ManyToOne
    @JoinColumn(name = "workout_id")
    private Workout workout;

    public String getStatus() {

        if (startedAt == null) {
            return "NOT_STARTED";
        }

        if (finishedAt == null) {
            return "IN_PROGRESS";
        }

        return "COMPLETED";
    }
}