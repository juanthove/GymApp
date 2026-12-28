package com.gymapp.repository;

import com.gymapp.model.MuscleType;
import com.gymapp.model.WorkoutSet;
import com.gymapp.repository.projection.ExerciseWeightProjection;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface WorkoutSetRepository extends JpaRepository<WorkoutSet, Long> {

    List<WorkoutSet> findByUserIdOrderBySetNumber(Long userId);

    List<WorkoutSet> findByWorkoutExerciseIdOrderBySetNumber(Long workoutExerciseId);

    List<WorkoutSet> findByUserIdAndPerformedAtBetweenOrderByPerformedAtAscSetNumberAsc(
            Long userId,
            LocalDateTime from,
            LocalDateTime to);

    List<WorkoutSet> findByUserIdOrderByPerformedAtAscSetNumberAsc(Long userId);

    List<WorkoutSet> findByUserIdAndPerformedAtAfterOrderByPerformedAtAscSetNumberAsc(
            Long userId,
            LocalDateTime from);

    List<WorkoutSet> findByUserIdAndPerformedAtBeforeOrderByPerformedAtAscSetNumberAsc(
            Long userId,
            LocalDateTime to);

    // Obtener la primer y ultima fecha de las series de un usuario en una fecha
    // dada
    @Query(value = """
            SELECT
                MIN(ws.performed_at),
                MAX(ws.performed_at)
            FROM workout_set ws
            JOIN workout_exercise we ON ws.workout_exercise_id = we.id
            JOIN user_exercise ue ON we.user_exercise_id = ue.id
            JOIN exercise e ON ue.exercise_id = e.id
            WHERE ws.user_id = :userId
                AND (
                    CAST(:from AS timestamp) IS NULL
                    OR ws.performed_at >= CAST(:from AS timestamp)
                )
                AND (
                    CAST(:to AS timestamp) IS NULL
                    OR ws.performed_at <= CAST(:to AS timestamp)
                )
                AND (
                    CAST(:muscle AS varchar) IS NULL
                    OR e.muscle = CAST(:muscle AS varchar)
                )
            """, nativeQuery = true)
    List<Object[]> findMinMaxPerformedAt(
            @Param("userId") Long userId,
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to,
            @Param("muscle") String muscle);

    // Obtener el volumen total en un rango de fechas
    @Query(value = """
            SELECT COALESCE(
                SUM(
                    (
                        COALESCE(ws.weight, 0) * COALESCE(ws.multiplier, 1)
                        + COALESCE(ws.body_weight_contribution, 0)
                    ) * COALESCE(ws.reps, 0)
                ), 0
            )
            FROM workout_set ws
            JOIN workout_exercise we ON ws.workout_exercise_id = we.id
            JOIN user_exercise ue ON we.user_exercise_id = ue.id
            JOIN exercise e ON ue.exercise_id = e.id
            WHERE ws.user_id = :userId
                AND (
                    CAST(:from AS timestamp) IS NULL
                    OR ws.performed_at >= CAST(:from AS timestamp)
                )
                AND (
                    CAST(:to AS timestamp) IS NULL
                    OR ws.performed_at <= CAST(:to AS timestamp)
                )
                AND (
                    CAST(:muscle AS varchar) IS NULL
                    OR e.muscle = CAST(:muscle AS varchar)
                )
            """, nativeQuery = true)
    Double findTotalVolumeByUserAndDateRange(
            @Param("userId") Long userId,
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to,
            @Param("muscle") String muscle);

    // Obtener el volumen total por periodo en un rango de fechas
    @Query(value = """
            SELECT
                CAST(DATE_TRUNC(:granularity, ws.performed_at) AS date) AS period,
                SUM(
                    (
                        COALESCE(ws.weight, 0) * COALESCE(ws.multiplier, 1)
                        + COALESCE(ws.body_weight_contribution, 0)
                    ) * COALESCE(ws.reps, 0)
                ) AS total_volume
            FROM workout_set ws
            JOIN workout_exercise we ON ws.workout_exercise_id = we.id
            JOIN user_exercise ue ON we.user_exercise_id = ue.id
            JOIN exercise e ON ue.exercise_id = e.id
            WHERE ws.user_id = :userId
                AND (
                    CAST(:from AS timestamp) IS NULL
                    OR ws.performed_at >= CAST(:from AS timestamp)
                )
                AND (
                    CAST(:to AS timestamp) IS NULL
                    OR ws.performed_at <= CAST(:to AS timestamp)
                )
                AND (
                    CAST(:muscle AS varchar) IS NULL
                    OR e.muscle = CAST(:muscle AS varchar)
                )
            GROUP BY period
            ORDER BY period ASC
            """, nativeQuery = true)
    List<Object[]> findVolumeSeriesByUserAndDateRange(
            @Param("userId") Long userId,
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to,
            @Param("muscle") String muscle,
            @Param("granularity") String granularity);

    // Obtener volumen por musculo en un rango de fechas
    @Query(value = """
            WITH all_weekly AS (
                SELECT
                    e.muscle,
                    DATE_TRUNC('week', ws.performed_at) AS week_start,
                    SUM((COALESCE(ws.weight, 0) * COALESCE(ws.multiplier, 1)
                            + COALESCE(ws.body_weight_contribution, 0)
                        ) * COALESCE(ws.reps, 0)) AS weekly_volume
                FROM workout_set ws
                JOIN workout_exercise we ON ws.workout_exercise_id = we.id
                JOIN user_exercise ue ON we.user_exercise_id = ue.id
                JOIN exercise e ON ue.exercise_id = e.id
                WHERE ws.user_id = :userId
                GROUP BY e.muscle, week_start
            ),
            with_historical_max AS (
                SELECT
                    muscle,
                    week_start,
                    weekly_volume,
                    MAX(weekly_volume) OVER (
                        PARTITION BY muscle
                        ORDER BY week_start
                        ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING
                    ) AS historical_max
                FROM all_weekly
            ),
            filtered_weekly AS (
                SELECT
                    e.muscle,
                    DATE_TRUNC('week', ws.performed_at) AS week_start,
                    SUM((COALESCE(ws.weight, 0) * COALESCE(ws.multiplier, 1)
                            + COALESCE(ws.body_weight_contribution, 0)
                        ) * COALESCE(ws.reps, 0)) AS weekly_volume
                FROM workout_set ws
                JOIN workout_exercise we ON ws.workout_exercise_id = we.id
                JOIN user_exercise ue ON we.user_exercise_id = ue.id
                JOIN exercise e ON ue.exercise_id = e.id
                WHERE ws.user_id = :userId
                    AND (
                        CAST(:from AS timestamp) IS NULL
                        OR ws.performed_at >= CAST(:from AS timestamp)
                    )
                    AND (
                        CAST(:to AS timestamp) IS NULL
                        OR ws.performed_at <= CAST(:to AS timestamp)
                    )
                    AND (
                        CAST(:muscle AS varchar) IS NULL
                        OR e.muscle = CAST(:muscle AS varchar)
                    )
                GROUP BY e.muscle, week_start
            ),
            page_weeks AS (
                SELECT DISTINCT week_start
                FROM filtered_weekly
                ORDER BY week_start DESC
                LIMIT :size OFFSET :offset
            )
            SELECT
                fw.muscle,
                fw.week_start,
                fw.weekly_volume,
                COALESCE(hm.historical_max, 0) AS historical_max
            FROM filtered_weekly fw
            JOIN page_weeks pw ON pw.week_start = fw.week_start
            LEFT JOIN with_historical_max hm
                ON hm.muscle = fw.muscle
                AND hm.week_start = fw.week_start
            ORDER BY
                fw.week_start DESC,
                CASE fw.muscle
                    WHEN 'CHEST' THEN 0
                    WHEN 'BACK' THEN 1
                    WHEN 'SHOULDERS' THEN 2
                    WHEN 'TRAPS' THEN 3
                    WHEN 'BICEPS' THEN 4
                    WHEN 'TRICEPS' THEN 5
                    WHEN 'FOREARMS' THEN 6
                    WHEN 'QUADRICEPS' THEN 7
                    WHEN 'GLUTES' THEN 8
                    WHEN 'HAMSTRINGS' THEN 9
                    WHEN 'ADDUCTORS' THEN 10
                    WHEN 'ABDUCTORS' THEN 11
                    WHEN 'CALVES' THEN 12
                    WHEN 'ABDOMINALS' THEN 13
                    ELSE 999
                END
            """, nativeQuery = true)
    List<Object[]> findWeeklyVolumeWithHistoricalMax(
            @Param("userId") Long userId,
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to,
            @Param("muscle") String muscle,
            @Param("size") int size,
            @Param("offset") int offset);

    // Contar semanas totales de entrenamientos
    @Query(value = """
            SELECT COUNT(DISTINCT DATE_TRUNC('week', ws.performed_at))
            FROM workout_set ws
            JOIN workout_exercise we
                ON ws.workout_exercise_id = we.id
            JOIN user_exercise ue
                ON we.user_exercise_id = ue.id
            JOIN exercise e
                ON ue.exercise_id = e.id
            WHERE ws.user_id = :userId
                AND (
                    CAST(:from AS timestamp) IS NULL
                    OR ws.performed_at >= CAST(:from AS timestamp)
                )
                AND (
                    CAST(:to AS timestamp) IS NULL
                    OR ws.performed_at <= CAST(:to AS timestamp)
                )
                AND (
                    CAST(:muscle AS varchar) IS NULL
                    OR e.muscle = CAST(:muscle AS varchar)
                )
            """, nativeQuery = true)
    long countWeeklyVolumeByUserAndDateRange(
            @Param("userId") Long userId,
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to,
            @Param("muscle") String muscle);

    // Obtener volumen por musculos de un workoutDay
    @Query(value = """
            SELECT
                e.muscle,
                SUM((COALESCE(ws.weight, 0) * COALESCE(ws.multiplier, 1)
                            + COALESCE(ws.body_weight_contribution, 0)
                        ) * COALESCE(ws.reps, 0)) AS total_volume
            FROM workout_set ws
            JOIN workout_exercise we ON ws.workout_exercise_id = we.id
            JOIN user_exercise ue ON we.user_exercise_id = ue.id
            JOIN exercise e ON ue.exercise_id = e.id
            WHERE we.workout_day_id = :dayId
                AND ws.user_id = :userId
            GROUP BY e.muscle
            ORDER BY
                CASE e.muscle
                    WHEN 'CHEST' THEN 0
                    WHEN 'BACK' THEN 1
                    WHEN 'SHOULDERS' THEN 2
                    WHEN 'TRAPS' THEN 3
                    WHEN 'BICEPS' THEN 4
                    WHEN 'TRICEPS' THEN 5
                    WHEN 'FOREARMS' THEN 6
                    WHEN 'QUADRICEPS' THEN 7
                    WHEN 'GLUTES' THEN 8
                    WHEN 'HAMSTRINGS' THEN 9
                    WHEN 'ADDUCTORS' THEN 10
                    WHEN 'ABDUCTORS' THEN 11
                    WHEN 'CALVES' THEN 12
                    WHEN 'ABDOMINALS' THEN 13
                    ELSE 999
                END
            """, nativeQuery = true)
    List<Object[]> findVolumeByDayId(
            @Param("userId") Long userId,
            @Param("dayId") Long dayId);

    // Contar ejercicios completados de un workoutDay
    @Query(value = """
            SELECT
                SUM(
                    CASE
                        WHEN set_count >= 3 THEN FLOOR(set_count / 3)
                        ELSE 1
                    END
                ) AS total_exercises
            FROM (
                SELECT
                    we.id,
                    COUNT(DISTINCT ws.set_number) AS set_count
                FROM workout_set ws
                JOIN workout_exercise we
                    ON ws.workout_exercise_id = we.id
                WHERE we.workout_day_id = :dayId
                  AND ws.user_id = :userId
                GROUP BY we.id
            ) t
            """, nativeQuery = true)
    Integer countExercisesByDayCustom(
            @Param("userId") Long userId,
            @Param("dayId") Long dayId);

    // Obtener el volumen total de un workoutDay
    @Query(value = """
                SELECT
                    COALESCE(SUM((COALESCE(ws.weight, 0) * COALESCE(ws.multiplier, 1)
                            + COALESCE(ws.body_weight_contribution, 0)
                        ) * COALESCE(ws.reps, 0)), 0)
                FROM workout_set ws
                JOIN workout_exercise we ON ws.workout_exercise_id = we.id
                WHERE we.workout_day_id = :dayId
                    AND ws.user_id = :userId
            """, nativeQuery = true)
    Double getTotalVolumeByDay(
            @Param("userId") Long userId,
            @Param("dayId") Long dayId);

    @Query("""
                SELECT ws
                FROM WorkoutSet ws
                JOIN FETCH ws.workoutExercise we
                JOIN FETCH we.userExercise ue
                JOIN FETCH ue.exercise e
                WHERE we.workoutDay.id = :dayId
            """)
    List<WorkoutSet> findByWorkoutDayId(Long dayId);

    // Obtener el volumen total de todos los set excepto el del dia de hoy
    @Query("""
                SELECT COALESCE(SUM((COALESCE(ws.weight, 0) * COALESCE(ws.multiplier, 1)
                            + COALESCE(ws.bodyWeightContribution, 0)
                        ) * COALESCE(ws.reps, 0)), 0)
                FROM WorkoutSet ws
                JOIN ws.workoutExercise we
                JOIN we.workoutDay wd
                WHERE ws.user.id = :userId
                AND wd.id <> :workoutDayId
            """)
    Double sumTotalVolume(Long userId, Long workoutDayId);

    // Obtener todos los sets de un musculo excepto el del dia de hoy
    @Query("""
                SELECT COALESCE(SUM((COALESCE(ws.weight, 0) * COALESCE(ws.multiplier, 1)
                            + COALESCE(ws.bodyWeightContribution, 0)
                        ) * COALESCE(ws.reps, 0)), 0)
                FROM WorkoutSet ws
                JOIN ws.workoutExercise we
                JOIN we.workoutDay wd
                WHERE ws.user.id = :userId
                AND we.userExercise.exercise.muscle = :muscle
                AND wd.id <> :workoutDayId
            """)
    Double sumVolumeByMuscle(Long userId, MuscleType muscle, Long workoutDayId);

    // Obtener todos los sets de los ejercicios excepto el del dia de hoy
    @Query("""
                SELECT COALESCE(SUM((COALESCE(ws.weight, 0) * COALESCE(ws.multiplier, 1)
                            + COALESCE(ws.bodyWeightContribution, 0)
                        ) * COALESCE(ws.reps, 0)), 0)
                FROM WorkoutSet ws
                JOIN ws.workoutExercise we
                JOIN we.workoutDay wd
                WHERE ws.user.id = :userId
                AND we.userExercise.exercise.id IN :exerciseIds
                AND wd.id <> :workoutDayId
            """)
    Double sumVolumeByExercises(Long userId, List<Long> exerciseIds, Long workoutDayId);

    // Obtiene todos los sets de un usuario
    @Query("""
                SELECT COALESCE(SUM((COALESCE(ws.weight, 0) * COALESCE(ws.multiplier, 1)
                            + COALESCE(ws.bodyWeightContribution, 0)
                        ) * COALESCE(ws.reps, 0)), 0)
                FROM WorkoutSet ws
                WHERE ws.user.id = :userId
            """)
    Double sumTotalVolumeAll(Long userId);

    // Obtiene todos los sets de un usuario agrupado por musculo
    @Query("""
                SELECT we.userExercise.exercise.muscle,
                       COALESCE(SUM((COALESCE(ws.weight, 0) * COALESCE(ws.multiplier, 1)
                            + COALESCE(ws.bodyWeightContribution, 0)
                        ) * COALESCE(ws.reps, 0)), 0)
                FROM WorkoutSet ws
                JOIN ws.workoutExercise we
                WHERE ws.user.id = :userId
                GROUP BY we.userExercise.exercise.muscle
            """)
    List<Object[]> sumVolumeGroupedByMuscle(Long userId);

    // Obtiene todos los sets de un usuario agrupado por ejercicio
    @Query("""
                SELECT we.userExercise.exercise.id,
                       COALESCE(SUM((COALESCE(ws.weight, 0) * COALESCE(ws.multiplier, 1)
                            + COALESCE(ws.bodyWeightContribution, 0)
                        ) * COALESCE(ws.reps, 0)), 0)
                FROM WorkoutSet ws
                JOIN ws.workoutExercise we
                WHERE ws.user.id = :userId
                GROUP BY we.userExercise.exercise.id
            """)
    List<Object[]> sumVolumeGroupedByExercise(Long userId);

    // Obtener el volumen total agrupado por usuario
    @Query("""
                SELECT ws.user.id, COALESCE(SUM((COALESCE(ws.weight, 0) * COALESCE(ws.multiplier, 1)
                            + COALESCE(ws.bodyWeightContribution, 0)
                        ) * COALESCE(ws.reps, 0)), 0)
                FROM WorkoutSet ws
                GROUP BY ws.user.id
            """)
    List<Object[]> sumTotalVolumeByUser();

    // Obtener el volumen total de un musculo agrupado por usuario
    @Query("""
                SELECT ws.user.id,
                       COALESCE(SUM((COALESCE(ws.weight, 0) * COALESCE(ws.multiplier, 1)
                            + COALESCE(ws.bodyWeightContribution, 0)
                        ) * COALESCE(ws.reps, 0)), 0)
                FROM WorkoutSet ws
                JOIN ws.workoutExercise we
                WHERE we.userExercise.exercise.muscle = :muscle
                GROUP BY ws.user.id
            """)
    List<Object[]> sumVolumeByMuscleGroupedByUser(MuscleType muscle);

    // Obtener el volumen total de la lista de ejercicios agrupado por usuario
    @Query("""
                SELECT ws.user.id,
                       COALESCE(SUM((COALESCE(ws.weight, 0) * COALESCE(ws.multiplier, 1)
                            + COALESCE(ws.bodyWeightContribution, 0)
                        ) * COALESCE(ws.reps, 0)), 0)
                FROM WorkoutSet ws
                JOIN ws.workoutExercise we
                WHERE we.userExercise.exercise.id IN :exerciseIds
                GROUP BY ws.user.id
            """)
    List<Object[]> sumVolumeByExercisesGroupedByUser(List<Long> exerciseIds);

    // ============================================================
    // Consultas para obtener volumen para los logros
    // ============================================================

    // Obtener el volumen total de un usuario en un rango de fechas
    @Query(value = """
            SELECT COALESCE(
                SUM((COALESCE(ws.weight, 0) * COALESCE(ws.multiplier, 1)
                            + COALESCE(ws.body_weight_contribution, 0)
                        ) * COALESCE(ws.reps, 0)),
                0
            )
            FROM workout_set ws
            WHERE ws.user_id = :userId
              AND ws.performed_at >= COALESCE(
                  CAST(:from AS timestamp),
                  CAST('-infinity' AS timestamp)
              )
              AND ws.performed_at < COALESCE(
                  CAST(:to AS timestamp),
                  CAST('infinity' AS timestamp)
              )
            """, nativeQuery = true)
    Double sumTotalVolumeByUserAndDateRange(
            @Param("userId") Long userId,
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to);

    // Obtener el volumen de un musculo de un usuario en un rango de fechas
    @Query(value = """
            SELECT COALESCE(
                SUM((COALESCE(ws.weight, 0) * COALESCE(ws.multiplier, 1)
                            + COALESCE(ws.body_weight_contribution, 0)
                        ) * COALESCE(ws.reps, 0)),
                0
            )
            FROM workout_set ws
            JOIN workout_exercise we
                ON ws.workout_exercise_id = we.id
            JOIN user_exercise ue
                ON we.user_exercise_id = ue.id
            JOIN exercise e
                ON ue.exercise_id = e.id
            WHERE ws.user_id = :userId
              AND e.muscle = :muscle
              AND ws.performed_at >= COALESCE(
                  CAST(:from AS timestamp),
                  CAST('-infinity' AS timestamp)
              )
              AND ws.performed_at < COALESCE(
                  CAST(:to AS timestamp),
                  CAST('infinity' AS timestamp)
              )
            """, nativeQuery = true)
    Double sumVolumeByMuscleAndDateRange(
            @Param("userId") Long userId,
            @Param("muscle") String muscle,
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to);

    // Obtener el volumen de un conjunto de ejercicios de un usuario en un rango de
    // fechas
    @Query(value = """
            SELECT COALESCE(
                SUM((COALESCE(ws.weight, 0) * COALESCE(ws.multiplier, 1)
                            + COALESCE(ws.body_weight_contribution, 0)
                        ) * COALESCE(ws.reps, 0)),
                0
            )
            FROM workout_set ws
            JOIN workout_exercise we
                ON ws.workout_exercise_id = we.id
            JOIN user_exercise ue
                ON we.user_exercise_id = ue.id
            WHERE ws.user_id = :userId
              AND ue.exercise_id IN (:exerciseIds)
              AND ws.performed_at >= COALESCE(
                  CAST(:from AS timestamp),
                  CAST('-infinity' AS timestamp)
              )
              AND ws.performed_at < COALESCE(
                  CAST(:to AS timestamp),
                  CAST('infinity' AS timestamp)
              )
            """, nativeQuery = true)
    Double sumVolumeByExercisesAndDateRange(
            @Param("userId") Long userId,
            @Param("exerciseIds") List<Long> exerciseIds,
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to);

    // Obtener el volumen total de todos los usuarios en un rango de fechas
    @Query(value = """
            SELECT
                ws.user_id,
                COALESCE(
                    SUM((COALESCE(ws.weight, 0) * COALESCE(ws.multiplier, 1)
                            + COALESCE(ws.body_weight_contribution, 0)
                        ) * COALESCE(ws.reps, 0)),
                    0
                ) AS total_volume
            FROM workout_set ws
            WHERE ws.performed_at >= COALESCE(
                CAST(:from AS timestamp),
                CAST('-infinity' AS timestamp)
            )
              AND ws.performed_at < COALESCE(
                CAST(:to AS timestamp),
                CAST('infinity' AS timestamp)
            )
            GROUP BY ws.user_id
            """, nativeQuery = true)
    List<Object[]> sumTotalVolumeByUserAndDateRangeGrouped(
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to);

    // Obtener el volumen de un musculo de todos los usuarios en un rango de fechas
    @Query(value = """
            SELECT
                ws.user_id,
                COALESCE(
                    SUM((COALESCE(ws.weight, 0) * COALESCE(ws.multiplier, 1)
                            + COALESCE(ws.body_weight_contribution, 0)
                        ) * COALESCE(ws.reps, 0)),
                    0
                ) AS total_volume
            FROM workout_set ws
            JOIN workout_exercise we
                ON ws.workout_exercise_id = we.id
            JOIN user_exercise ue
                ON we.user_exercise_id = ue.id
            JOIN exercise e
                ON ue.exercise_id = e.id
            WHERE e.muscle = :muscle
              AND ws.performed_at >= COALESCE(
                  CAST(:from AS timestamp),
                  CAST('-infinity' AS timestamp)
              )
              AND ws.performed_at < COALESCE(
                  CAST(:to AS timestamp),
                  CAST('infinity' AS timestamp)
              )
            GROUP BY ws.user_id
            """, nativeQuery = true)
    List<Object[]> sumVolumeByMuscleAndDateRangeGrouped(
            @Param("muscle") String muscle,
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to);

    // Obtener el volumen de un conjunto de ejercicios de todos los usuarios en un
    // rango de fechas
    @Query(value = """
            SELECT
                ws.user_id,
                COALESCE(
                    SUM((COALESCE(ws.weight, 0) * COALESCE(ws.multiplier, 1)
                            + COALESCE(ws.body_weight_contribution, 0)
                        ) * COALESCE(ws.reps, 0)),
                    0
                ) AS total_volume
            FROM workout_set ws
            JOIN workout_exercise we
                ON ws.workout_exercise_id = we.id
            JOIN user_exercise ue
                ON we.user_exercise_id = ue.id
            WHERE ue.exercise_id IN (:exerciseIds)
              AND ws.performed_at >= COALESCE(
                  CAST(:from AS timestamp),
                  CAST('-infinity' AS timestamp)
              )
              AND ws.performed_at < COALESCE(
                  CAST(:to AS timestamp),
                  CAST('infinity' AS timestamp)
              )
            GROUP BY ws.user_id
            """, nativeQuery = true)
    List<Object[]> sumVolumeByExercisesAndDateRangeGrouped(
            @Param("exerciseIds") List<Long> exerciseIds,
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to);

    // Eliminar todos los sets de ejercicios incompletos de un dia en progreso
    @Modifying
    @Query(value = """
            DELETE FROM workout_set
            WHERE user_id = :userId
              AND workout_exercise_id IN (
                  SELECT we.id
                  FROM workout_exercise we
                  JOIN workout_day wd ON we.workout_day_id = wd.id
                  WHERE wd.workout_id = :workoutId
                    AND wd.started_at IS NOT NULL
                    AND wd.finished_at IS NULL
                    AND we.completed = false
              )
            """, nativeQuery = true)
    void deleteSetsFromInProgressIncompleteExercises(
            @Param("userId") Long userId,
            @Param("workoutId") Long workoutId);

    // ELiminar todos los sets de un ejercicio
    void deleteByWorkoutExerciseId(Long workoutExerciseId);

    // Obtener los pesos actuales de los ejercicios de un usuario desde UserExercise
    @Query(value = """
            SELECT
                ue.exercise_id AS "exerciseId",
                ue.weight AS weight
            FROM user_exercise ue
            WHERE ue.user_id = :userId
              AND ue.exercise_id IN (:exerciseIds)
            """, nativeQuery = true)
    List<ExerciseWeightProjection> findWeightsToSync(
            @Param("userId") Long userId,
            @Param("exerciseIds") List<Long> exerciseIds);
}
