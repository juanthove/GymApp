import { useEffect, useState, useRef, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import useRequireAuth from "../hooks/useRequireAuth";
import { useDarkMode } from "../context/DarkModeContext";

import ClearIcon from "@mui/icons-material/Clear";
import VideoLibraryIcon from "@mui/icons-material/VideoLibrary";
import ImageIcon from "@mui/icons-material/Image";
import FitnessCenterIcon from "@mui/icons-material/FitnessCenter";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import Person4Icon from "@mui/icons-material/Person4";
import Person2Icon from "@mui/icons-material/Person2";

import SettingsAccessibilityIcon from "@mui/icons-material/SettingsAccessibility";
import CheckBoxIcon from "@mui/icons-material/CheckBox";
import CheckBoxOutlineBlankIcon from "@mui/icons-material/CheckBoxOutlineBlank";

import backgroundImg from "../assets/gymproIcon.png";
import { muscleLabels, typeLabels, typeOrder, sortMuscles } from "../config/muscleConfig";
import { normalizeText } from "../utils/stringUtils";

import {
  completeWorkoutExercise,
  uncompleteWorkoutExercise,
  markWorkoutExerciseSelected,
  unmarkWorkoutExerciseSelected,
} from "../services/workoutExerciseService";

import { getExerciseImageUrl, getExerciseVideoUrl, getExerciseIconUrl } from "../services/exerciseService";

import {
  completeWorkoutDay,
  markAbdominalWorkoutDay,
  isAbdominalWorkoutDay,
  getWorkoutDayExercises,
  updateWorkoutDayMuscles,
} from "../services/workoutDayService";

import {
  getWorkoutSetsByWorkoutExercise,
  createWorkoutSet,
  updateWorkoutSet,
  deleteWorkoutSet,
} from "../services/workoutSetService";

import { checkPersonalRecord } from "../services/personalRecordService";

import { getUserById, getUserImageUrl } from "../services/userService";

import GymCard from "../components/GymCard";
import BackButton from "../components/BackButton";
import MuscleChips from "../components/MuscleChips";
import PrimaryButton from "../components/PrimaryButton";
import CloseButton from "../components/CloseButton";
import AnimatedDialog from "../components/AnimatedDialog";
import AppSnackbar from "../components/AppSnackbar";
import ExerciseTooltip from "../components/ExerciseTooltip";
import ScrollToTopButton from "../components/ScrollToTopButton";

import {
  Container,
  Typography,
  TextField,
  Tabs,
  Tab,
  Stack,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Box,
  IconButton,
  InputAdornment,
  Checkbox,
  Avatar,
  Skeleton,
} from "@mui/material";

import GroupIcon from "@mui/icons-material/Group";

export default function ExerciseScreen() {
  useRequireAuth();
  const { userId, workoutDayId } = useParams();
  const { darkMode } = useDarkMode();

  const [user, setUser] = useState(null);
  const [userLoading, setUserLoading] = useState(true);

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");

  //SELECTOR DE EJERCICIOS
  const [exercisesLoading, setExercisesLoading] = useState(true);
  const [allExercises, setAllExercises] = useState([]);
  const [availableExercises, setAvailableExercises] = useState([]);
  const [workoutMuscles, setWorkoutMuscles] = useState([]);

  const selectedMusclesExercises = useMemo(() => {
    return availableExercises.filter((ex) => workoutMuscles.includes(ex.muscle));
  }, [availableExercises, workoutMuscles]);

  const [displayedExercises, setDisplayedExercises] = useState([]);
  const [selectedExerciseIds, setSelectedExerciseIds] = useState([]);
  const [workoutType, setWorkoutType] = useState(null);
  const [superserie, setSuperserie] = useState(false);

  const [reps, setReps] = useState(null);
  const [selectedExercise, setSelectedExercise] = useState(null);
  const [isSelectionModalOpen, setIsSelectionModalOpen] = useState(false);
  const [isMuscleSettingsOpen, setIsMuscleSettingsOpen] = useState(false);
  const [draftMuscles, setDraftMuscles] = useState([]);

  const [showVideo, setShowVideo] = useState(false);

  const [weightModalOpen, setWeightModalOpen] = useState(false);
  const [nextWeight, setNextWeight] = useState("");
  const [pendingExercise, setPendingExercise] = useState(null);

  const navigate = useNavigate();

  //ALERTAS
  const [alertExercises, setAlertExercises] = useState([]);
  const [alertModalOpen, setAlertModalOpen] = useState(false);

  //SETS
  const [savingSets, setSavingSets] = useState({});
  const savingSetsRef = useRef({});
  const lastSaveTimeRef = useRef({});
  const delay = (ms) => new Promise((res) => setTimeout(res, ms));

  const repsRefs = useRef({});
  const weightRefs = useRef({});

  //FINALIZAR
  const [confirmFinish, setConfirmFinish] = useState(false);
  const [isAbdominal, setIsAbdominal] = useState(false);
  const [confirmFinishDay, setConfirmFinishDay] = useState(false);

  //FILTROS
  const [filterType, setFilterType] = useState("ALL");
  const [filterMuscle, setFilterMuscle] = useState("ALL");
  const [filterName, setFilterName] = useState("");

  const availableMuscles = ["ALL", ...workoutMuscles];

  const [sets, setSets] = useState([
    [{ reps: "", weight: "", id: null }],
    [{ reps: "", weight: "", id: null }],
    [{ reps: "", weight: "", id: null }],
  ]);

  const emptySets = [
    [{ reps: "", weight: "", id: null }],
    [{ reps: "", weight: "", id: null }],
    [{ reps: "", weight: "", id: null }],
  ];

  //POPOVER descripcion ejercicio
  const [popoverExercise, setPopoverExercise] = useState(null);
  const holdTimer = useRef(null);
  const longPressTriggered = useRef(false);
  const [tooltipOpen, setTooltipOpen] = useState(false);
  const [tooltipPosition, setTooltipPosition] = useState({
    x: 0,
    y: 0,
  });
  const tooltipWasOpen = useRef(false);

  //REGISTRAR SERIES
  const [registerSets, setRegisterSets] = useState(false);

  //BOTON SCROLL TO TOP
  const exerciseListRef = useRef(null);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (!selectedExercise) return;

    loadSets();
    setShowVideo(false);
  }, [selectedExercise]);

  const createSet = (mode, reps = "", weight = "") => {
    if (mode === "UNILATERAL") {
      return [
        {
          reps,
          weight,
          id: null,
          side: "LEFT",
        },
        {
          reps,
          weight,
          id: null,
          side: "RIGHT",
        },
      ];
    }

    return [
      {
        reps,
        weight,
        id: null,
        side: null,
      },
    ];
  };

  const loadSets = async () => {
    if (!registerSets) {
      setSets([]);
      return;
    }
    setSets(emptySets);

    const data = await getWorkoutSetsByWorkoutExercise(selectedExercise.id);

    // No hay sets guardados todavía
    if (!data || data.length === 0) {
      const defaultWeight = selectedExercise?.plannedWeight ?? selectedExercise?.weight ?? "";
      const defaultReps = reps ?? "";

      const defaultSets = [
        createSet(selectedExercise?.mode, defaultReps, defaultWeight),
        createSet(selectedExercise?.mode, defaultReps, defaultWeight),
        createSet(selectedExercise?.mode, defaultReps, defaultWeight),
      ];

      setSets(defaultSets);

      for (let i = 0; i < defaultSets.length; i++) {
        await saveSet(i, false, data, defaultSets);
      }

      return;
    }

    const grouped = {};

    data.forEach((s) => {
      if (!grouped[s.setNumber]) {
        grouped[s.setNumber] = [];
      }

      grouped[s.setNumber].push({
        id: s.id,
        reps: s.reps,
        weight: s.weight,
        side: s.side,
      });
    });

    // Mínimo 3 series
    const maxSetNumber = Math.max(...Object.keys(grouped).map(Number), 3);

    const result = [];

    for (let i = 1; i <= maxSetNumber; i++) {
      const currentSet = grouped[i];

      // No existe esta serie en BD
      if (!currentSet) {
        result.push(createSet(selectedExercise?.mode));
        continue;
      }

      if (selectedExercise?.mode === "UNILATERAL") {
        const sortedSet = [...currentSet].sort((a, b) => a.id - b.id);

        result.push(sortedSet);
      } else {
        result.push(currentSet);
      }
    }

    setSets(result);
  };

  const normalizeUserExercise = (userExercise) => ({
    ...userExercise,
    userExerciseId: userExercise.id,
    exerciseId: userExercise.exerciseId,
    exerciseName: userExercise.exerciseName,
  });

  const normalizeWorkoutExercise = (workoutExercise) => {
    const userExercise = normalizeUserExercise(workoutExercise.userExercise);

    return {
      ...userExercise,

      id: workoutExercise.id,
      workoutExerciseId: workoutExercise.id,
      workoutDayId: workoutExercise.workoutDayId,

      // Orden dentro de la planilla
      workoutOrder: workoutExercise.exerciseOrder,

      // Peso planificado para esta planilla
      plannedWeight: workoutExercise.plannedWeight,
      weight: workoutExercise.plannedWeight ?? userExercise.weight,

      comment: workoutExercise.comment,
      usedWeight: workoutExercise.usedWeight,
      completed: workoutExercise.completed,
      nextWeight: workoutExercise.nextWeight,
      selected: workoutExercise.selected,
      lastPerformedDate: workoutExercise.lastPerformedDate,

      exerciseRecords: workoutExercise.exerciseRecords,
    };
  };

  const loadData = async () => {
    setExercisesLoading(true);

    try {
      const [abs, workoutDayData, userData] = await Promise.all([
        isAbdominalWorkoutDay(workoutDayId),
        getWorkoutDayExercises(workoutDayId),
        getUserById(userId),
      ]);

      setIsAbdominal(abs);
      setUser(userData);
      setUserLoading(false);
      setRegisterSets(userData.registerSets ?? true);

      setReps(workoutDayData.reps ?? null);

      setWorkoutType(workoutDayData.type);
      setSuperserie(workoutDayData.superserie ?? false);
      setWorkoutMuscles(workoutDayData.muscles ?? []);

      const exercises = (workoutDayData.exercises ?? []).map(normalizeWorkoutExercise);

      const available = (workoutDayData.availableExercises ?? []).map(normalizeUserExercise);

      setAllExercises(exercises);
      setAvailableExercises(available);

      const alerts = workoutDayData.alerts ?? [];
      const selectedIds = workoutDayData.selectedExerciseIds ?? [];

      const selectedExerciseIdsSet = new Set(
        exercises.filter((ex) => selectedIds.includes(ex.id)).map((ex) => ex.exerciseId),
      );

      if (abs) {
        setAlertExercises([]);
        setAlertModalOpen(false);
      } else {
        const visibleAlerts = alerts.filter(
          (alertRule) =>
            alertRule.alert?.overdue &&
            !alertRule.exerciseIds.some((exerciseId) => selectedExerciseIdsSet.has(exerciseId)),
        );

        setAlertExercises(visibleAlerts);

        if (visibleAlerts.length > 0) {
          setAlertModalOpen(true);
        }
      }

      const exerciseMap = new Map(exercises.map((ex) => [ex.id, ex]));

      const selected = selectedIds.map((id) => exerciseMap.get(id)).filter(Boolean);

      setSelectedExerciseIds(selectedIds);
      setDisplayedExercises(selected);

      setExercisesLoading(false);
    } catch (error) {
      console.error("Error cargando datos:", error);
      setUserLoading(false);
    }
  };

  //CONFIG MUSCLES
  const openMuscleSettings = () => {
    setDraftMuscles([...workoutMuscles]);
    setIsMuscleSettingsOpen(true);
  };

  const toggleMuscle = (muscle) => {
    if (draftMuscles.includes(muscle) && isMuscleLocked(muscle)) {
      return;
    }

    setDraftMuscles((prev) => (prev.includes(muscle) ? prev.filter((m) => m !== muscle) : [...prev, muscle]));
  };

  const handleConfirmMuscles = async () => {
    await handleSaveMuscles(draftMuscles);
    setIsMuscleSettingsOpen(false);
  };

  const isMuscleLocked = (muscle) => {
    return allExercises.some((exercise) => selectedExerciseIds.includes(exercise.id) && exercise.muscle === muscle);
  };

  const handleSaveMuscles = async (muscles) => {
    try {
      await updateWorkoutDayMuscles(workoutDayId, muscles);

      setWorkoutMuscles(muscles);

      if (filterMuscle !== "ALL" && !muscles.includes(filterMuscle)) {
        setFilterMuscle("ALL");
      }
    } catch (error) {
      console.error("Error al actualizar los músculos:", error);
    }
  };

  const formatDateName = (dateString) => {
    if (!dateString) return "";

    const [year, month, day] = dateString.split("-");

    const date = new Date(year, month - 1, day);

    const dayName = date.toLocaleDateString("es-ES", {
      weekday: "long",
    });

    return dayName.charAt(0).toUpperCase() + dayName.slice(1);
  };

  const formatDate = (date) => {
    if (!date) return "Nunca";

    const [year, month, day] = date.split("-");
    return `${day}/${month}/${year}`;
  };

  const selectionExercises = workoutType === "FREE" ? selectedMusclesExercises : allExercises;

  const filteredExercises = selectionExercises
    .filter((ex) => {
      if (isAbdominal && ex.type !== "ABDOMINAL") return false;

      if (filterType !== "ALL" && ex.type !== filterType) return false;

      if (filterMuscle !== "ALL" && ex.muscle !== filterMuscle) return false;

      if (filterName && !normalizeText(ex.exerciseName).includes(normalizeText(filterName))) {
        return false;
      }

      return true;
    })
    .sort((a, b) => {
      if (workoutType === "FIXED") {
        return (a.workoutOrder ?? 0) - (b.workoutOrder ?? 0);
      }

      const typeDiff = (typeOrder[a.type] ?? 999) - (typeOrder[b.type] ?? 999);

      if (typeDiff !== 0) return typeDiff;

      return (a.exerciseOrder ?? 0) - (b.exerciseOrder ?? 0);
    });

  const toggleSelectedExercise = async (ex) => {
    const isFree = workoutType === "FREE";

    // En ambos casos selectedExerciseIds contiene WorkoutExercise.id.
    // En FREE, ex.id es UserExercise.id, por eso buscamos el WorkoutExercise asociado.
    const workoutExercise = isFree ? allExercises.find((item) => item.userExerciseId === ex.id) : ex;

    const isSelected = isFree ? Boolean(workoutExercise) : selectedExerciseIds.includes(ex.id);

    // DESELECCIONAR
    if (isSelected) {
      const workoutExerciseId = workoutExercise.id;

      // En FREE enviamos UserExercise.id para que el backend encuentre
      // y elimine el WorkoutExercise asociado.
      await unmarkWorkoutExerciseSelected(workoutDayId, workoutExerciseId);

      const updatedIds = selectedExerciseIds.filter((id) => id !== workoutExerciseId);

      setSelectedExerciseIds(updatedIds);

      if (isFree) {
        const updatedAll = allExercises.filter((item) => item.id !== workoutExerciseId);

        setAllExercises(updatedAll);
        setDisplayedExercises(updatedAll);
      } else {
        // FIXED: conservar el WorkoutExercise, solo deseleccionarlo.
        setDisplayedExercises(allExercises.filter((item) => updatedIds.includes(item.id)));
      }

      return;
    }

    // SELECCIONAR
    if (isFree) {
      const created = await markWorkoutExerciseSelected(workoutDayId, ex.id);
      const normalized = normalizeWorkoutExercise(created);

      const updatedAll = [...allExercises, normalized];
      const updatedIds = [...selectedExerciseIds, normalized.id];

      setAllExercises(updatedAll);
      setSelectedExerciseIds(updatedIds);
      setDisplayedExercises(updatedAll);
    } else {
      await markWorkoutExerciseSelected(workoutDayId, ex.id);

      const updatedIds = [...selectedExerciseIds, ex.id];

      setSelectedExerciseIds(updatedIds);
      setDisplayedExercises(allExercises.filter((item) => updatedIds.includes(item.id)));
    }
  };

  const toggleCompleteExercise = async (ex, usedWeight = null) => {
    if (!areSetsValid()) {
      setMessage("Tenés series incompletas");
      setMessageType("error");
      return;
    }

    if (!ex.completed) {
      const existing = await getWorkoutSetsByWorkoutExercise(selectedExercise.id);

      for (let i = 0; i < sets.length; i++) {
        await saveSet(i, false, existing);
      }
      setMessage("Series guardadas automáticamente");
      setMessageType("success");
    }

    let updated;

    if (ex.completed) {
      updated = await uncompleteWorkoutExercise(ex.id);
    } else {
      updated = await completeWorkoutExercise(ex.id, usedWeight, nextWeight);
    }

    const updateItem = (item) => {
      if (item.id !== updated.id) return item;

      return {
        ...item,
        ...updated,
        exercise: item.exercise || null,

        lastPerformedDate: updated.lastPerformedDate ?? item.lastPerformedDate,
      };
    };

    const updatedAll = allExercises.map(updateItem);
    const updatedDisplayed = displayedExercises.map(updateItem);

    setAllExercises(updatedAll);
    setDisplayedExercises(updatedDisplayed);
    setSelectedExercise(updatedDisplayed.find((e) => e.id === updated.id) || null);
  };

  const handleCompleteClick = async (ex) => {
    // Si ya está completado, permitir quitar el completado normalmente
    if (ex.completed) {
      await toggleCompleteExercise(ex);
      return;
    }

    // SUPERSERIE: no solicitar peso para la próxima semana
    if (superserie) {
      const usedWeight = Math.max(
        ex.plannedWeight ?? ex.weight ?? 0,
        ...sets
          .flat()
          .map((s) => Number(s.weight))
          .filter((w) => Number.isFinite(w) && w > 0),
      );

      await toggleCompleteExercise(ex, usedWeight, null);

      if (usedWeight > 0) {
        await checkPersonalRecord(userId, ex.exerciseId, usedWeight);
      }

      setSelectedExercise(null);
      return;
    }

    // PLANILLA NORMAL
    const maxWeight = Math.max(
      ex.weight ?? 0,
      ...sets
        .flat()
        .map((s) => Number(s.weight))
        .filter((w) => !isNaN(w)),
    );

    setPendingExercise({ ...ex, weight: maxWeight });
    setNextWeight(maxWeight);
    setWeightModalOpen(true);
  };

  const confirmCompleteWithWeight = async () => {
    if (!pendingExercise) return;

    const usedWeight = Math.max(
      0,
      ...sets
        .flat()
        .map((s) => Number(s.weight))
        .filter((w) => Number.isFinite(w) && w > 0),
    );

    await toggleCompleteExercise(pendingExercise, usedWeight);

    if (usedWeight > 0) {
      await checkPersonalRecord(userId, pendingExercise.exerciseId, usedWeight);
    }

    setWeightModalOpen(false);
    setPendingExercise(null);
    setSelectedExercise(null);
  };

  const areAllExercisesCompleted = () => {
    if (displayedExercises.length === 0) return false;

    return displayedExercises.every((ex) => ex.completed);
  };

  const handleFinishClick = () => {
    if (!areAllExercisesCompleted()) {
      setMessage("Tenés ejercicios sin completar");
      setMessageType("error");
      return;
    }

    // Si ya es un día de abdominales, finalizar directamente.
    if (isAbdominal) {
      setConfirmFinishDay(true);
      return;
    }

    const hasAbdominalMuscles = workoutMuscles.includes("ABDOMINALS");

    // FIXED sin abdominales: mostrar confirmación directa.
    if (workoutType === "FIXED" && !hasAbdominalMuscles) {
      setConfirmFinishDay(true);
      return;
    }

    // FREE o FIXED con abdominales: mostrar el modal actual.
    setConfirmFinish(true);
  };

  const finishDay = async () => {
    await completeWorkoutDay(workoutDayId);

    setConfirmFinish(false);

    navigate(`/final/${userId}/${workoutDayId}`);
  };

  const finishDayWithAbs = async () => {
    try {
      const abdominalMuscles = [...new Set([...workoutMuscles, "ABDOMINALS"])];

      // Seleccionar y guardar abdominales como único músculo del día.
      await updateWorkoutDayMuscles(workoutDayId, abdominalMuscles);
      setWorkoutMuscles(abdominalMuscles);

      // Marcar el día como entrenamiento de abdominales.
      await markAbdominalWorkoutDay(workoutDayId);

      // Limpiar filtros anteriores.
      setFilterMuscle("ALL");
      setFilterType("ALL");
      setFilterName("");

      setConfirmFinish(false);

      await loadData();

      // Abrir directamente la lista de ejercicios.
      setIsSelectionModalOpen(true);
    } catch (error) {
      console.error("Error al preparar el entrenamiento de abdominales:", error);
    }
  };

  const addSet = () => {
    setSets((prev) => [...prev, [{ reps: "", weight: "", id: null }]]);
  };

  const removeSet = async (setIndex) => {
    if (sets.length <= 3) return;

    const setNumber = setIndex + 1;

    const existing = await getWorkoutSetsByWorkoutExercise(selectedExercise.id);

    const toDelete = existing.filter((s) => s.setNumber === setNumber);

    for (const s of toDelete) {
      await deleteWorkoutSet(s.id);
    }

    const updated = sets.filter((_, i) => i !== setIndex);

    setSets(updated);
  };

  const addBlock = (setIndex, side = null) => {
    const updated = sets.map((set) => [...set]);

    if (selectedExercise?.mode === "UNILATERAL") {
      updated[setIndex].push({
        reps: "",
        weight: "",
        id: null,
        side,
      });

      setSets(updated);

      // Buscar el índice real del nuevo bloque
      const newBlockIndex = updated[setIndex].length - 1;

      setTimeout(() => {
        weightRefs.current[`${setIndex}-${newBlockIndex}`]?.focus();
      }, 0);

      return;
    }

    // Ejercicio normal
    updated[setIndex].push({
      reps: "",
      weight: "",
      id: null,
      side: null,
    });

    setSets(updated);

    const newBlockIndex = updated[setIndex].length - 1;

    setTimeout(() => {
      weightRefs.current[`${setIndex}-${newBlockIndex}`]?.focus();
    }, 0);
  };

  const removeBlock = (setIndex, side) => {
    const updated = sets.map((set) => [...set]);

    if (selectedExercise?.mode === "UNILATERAL") {
      const sideIndexes = updated[setIndex]
        .map((block, index) => (block.side === side ? index : -1))
        .filter((index) => index !== -1);

      // Siempre dejar al menos una fila de ese lado
      if (sideIndexes.length <= 1) return;

      const lastIndex = sideIndexes[sideIndexes.length - 1];

      updated[setIndex].splice(lastIndex, 1);

      setSets(updated);
      return;
    }

    // Ejercicio normal
    if (updated[setIndex].length <= 1) return;

    updated[setIndex].splice(side, 1);

    setSets(updated);
  };

  const handleChange = (setIndex, blockIndex, field, value) => {
    const updated = [...sets];
    updated[setIndex][blockIndex][field] = value;
    setSets(updated);
  };

  const deleteSet = async (setIndex) => {
    const setNumber = setIndex + 1;

    const existing = await getWorkoutSetsByWorkoutExercise(selectedExercise.id);

    const toDelete = existing.filter((s) => s.setNumber === setNumber);

    for (const s of toDelete) {
      await deleteWorkoutSet(s.id);
    }

    const updated = [...sets];

    if (selectedExercise?.mode === "UNILATERAL") {
      // Dejar un solo par LEFT + RIGHT vacío
      updated[setIndex] = [
        {
          reps: "",
          weight: "",
          id: null,
          side: "LEFT",
        },
        {
          reps: "",
          weight: "",
          id: null,
          side: "RIGHT",
        },
      ];
    } else {
      // Ejercicio normal: dejar un solo bloque vacío
      updated[setIndex] = [
        {
          reps: "",
          weight: "",
          id: null,
          side: null,
        },
      ];
    }

    setSets(updated);

    setMessage(`Serie ${setNumber} eliminada`);
    setMessageType("info");
  };

  const copyPreviousSet = async (setIndex) => {
    if (setIndex === 0) return;

    const previousSet = sets[setIndex - 1];

    const copied = previousSet.map((block) => ({
      reps: block.reps,
      weight: block.weight,
      id: null,
      side: block.side,
    }));

    const updated = [...sets];
    updated[setIndex] = copied;

    setSets(updated);

    await saveSet(setIndex, false, null, updated);
  };

  const saveSet = async (setIndex, showMessage = true, existingSets = null, setsToUse = sets) => {
    const now = Date.now();

    //Evitar doble ejecución muy rápida
    if (now - (lastSaveTimeRef.current[setIndex] || 0) < 300) {
      return;
    }

    lastSaveTimeRef.current[setIndex] = now;

    if (savingSetsRef.current[setIndex]) return;

    const blocks = setsToUse[setIndex];

    const existing = existingSets ?? (await getWorkoutSetsByWorkoutExercise(selectedExercise.id));

    const setNumber = setIndex + 1;

    const existingForSet = existing.filter((s) => s.setNumber === setNumber);

    const currentIds = blocks.map((b) => b.id).filter(Boolean);

    const toDelete = existingForSet.filter((s) => !currentIds.includes(s.id));

    const allEmpty = blocks.every((b) => !hasValue(b.reps) && !hasValue(b.weight));
    const allFull = blocks.every((b) => hasValue(b.reps) && hasValue(b.weight));

    //Mezcla inválida
    if (!allEmpty && !allFull) return;

    const hasChanges =
      toDelete.length > 0 ||
      blocks.some((b) => {
        if (!b.id) return b.reps || b.weight;

        const original = existingForSet.find((s) => s.id === b.id);
        if (!original) return true;

        return String(original.reps) !== String(b.reps) || String(original.weight) !== String(b.weight);
      });

    if (!hasChanges) return;

    savingSetsRef.current[setIndex] = true;
    setSavingSets((prev) => ({ ...prev, [setIndex]: true }));

    try {
      const startTime = Date.now();

      //DELETE
      for (const d of toDelete) {
        await deleteWorkoutSet(d.id);
      }

      //EMPTY
      if (allEmpty) {
        for (const b of blocks) {
          if (b.id) await deleteWorkoutSet(b.id);
        }
        return;
      }

      const multiplier = selectedExercise?.mode === "DUMBBEL" ? 2 : 1;

      //SAVE
      for (const [blockIndex, b] of blocks.entries()) {
        if (b.id) {
          await updateWorkoutSet(b.id, {
            reps: b.reps,
            weight: b.weight,
            setNumber,
            workoutExerciseId: selectedExercise.id,
            multiplier,
            side: selectedExercise?.mode === "UNILATERAL" ? b.side : null,
          });
        } else {
          const created = await createWorkoutSet({
            reps: b.reps,
            weight: b.weight,
            setNumber,
            workoutExerciseId: selectedExercise.id,
            multiplier,
            side: selectedExercise?.mode === "UNILATERAL" ? b.side : null,
          });

          b.id = created.id;
        }
      }

      const elapsed = Date.now() - startTime;
      if (elapsed < 600) await delay(600 - elapsed);
    } finally {
      savingSetsRef.current[setIndex] = false;
      setSavingSets((prev) => ({ ...prev, [setIndex]: false }));
    }
  };

  const hasValue = (v) => v !== null && v !== "" && v !== undefined;

  const areSetsValid = () => {
    let hasAnyData = false;
    let hasAnyEmpty = false;

    for (const set of sets) {
      const allEmpty = set.every((b) => !hasValue(b.reps) && !hasValue(b.weight));
      const allFull = set.every((b) => hasValue(b.reps) && hasValue(b.weight));

      //Serie invalida
      if (!allEmpty && !allFull) return false;

      if (allFull) hasAnyData = true;
      if (allEmpty) hasAnyEmpty = true;
    }

    if (hasAnyData && hasAnyEmpty) return false;

    return true;
  };

  const handleAutoSave = (setIndex) => {
    saveSet(setIndex, false);
  };

  const handleCloseExerciseModal = async () => {
    //Guardar series
    for (let i = 0; i < sets.length; i++) {
      if (savingSetsRef.current[i]) continue;
      await saveSet(i, false);
    }

    setSelectedExercise(null);
  };

  //POPOVER
  const handleExercisePressStart = (event, exercise) => {
    longPressTriggered.current = false;

    clearTimeout(holdTimer.current);

    const { clientX, clientY } = event;

    holdTimer.current = setTimeout(() => {
      longPressTriggered.current = true;

      setPopoverExercise(exercise);

      setTooltipPosition({
        x: clientX,
        y: clientY,
      });

      setTooltipOpen(true);
    }, 500);
  };

  const handleExercisePressEnd = () => {
    clearTimeout(holdTimer.current);
  };

  const closeExerciseTooltip = () => {
    handleExercisePressEnd();

    longPressTriggered.current = false;

    setTooltipOpen(false);
    setPopoverExercise(null);
  };

  //PERMITIR SOLO NÚMEROS
  const handleNumericBeforeInput = (e) => {
    if (e.data && !/^\d+$/.test(e.data)) {
      e.preventDefault();
    }
  };

  return (
    <Box
      sx={{
        position: "relative",
        minHeight: "100vh",
        overflow: "hidden",
      }}
      onPointerDown={() => {
        if (tooltipOpen) {
          closeExerciseTooltip();
        }
      }}
    >
      {/* BACKGROUND */}
      <Box
        sx={{
          position: "absolute",
          inset: 0,
          backgroundImage: `url(${backgroundImg})`,
          backgroundSize: "contain",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
          backgroundAttachment: "fixed",
          zIndex: 0,
        }}
      />

      {/* OVERLAY */}
      <Box
        sx={{
          position: "fixed",
          inset: 0,
          backgroundColor: "rgba(44, 44, 44, 0.4)",
          backdropFilter: "blur(6px)",
          zIndex: 1,
        }}
      />

      <Box sx={{ position: "relative", minHeight: "100vh", pt: 6 }}>
        <Box
          sx={{
            position: "relative",
            mb: 3,
            px: 2,
            py: 1.5,
            borderRadius: 3,
            backdropFilter: "blur(10px)",
            background: "rgba(255,255,255,0.15)",
            border: "1px solid rgba(255,255,255,0.25)",
            boxShadow: "0 4px 12px rgba(0,0,0,0.2)",

            width: {
              xs: "90%",
              md: "100%",
            },
            maxWidth: "800px",
            mx: "auto",
            zIndex: 2,
          }}
        >
          <BackButton
            to={`/workout/${userId}`}
            sx={{ position: "absolute", left: { xs: 50, md: 80 }, top: "50%", transform: "translateY(-50%)" }}
          />

          <Box textAlign="center" sx={{ width: "100%" }}>
            {userLoading ? (
              <Skeleton
                variant="text"
                width="33%"
                height={35}
                sx={{
                  bgcolor: "rgba(255, 255, 255, 0.13)",
                  mx: "auto",
                }}
              />
            ) : (
              <Typography
                textAlign="center"
                sx={{
                  width: "100%",
                  fontWeight: 800,
                  fontSize: {
                    xs: "1.5rem",
                    md: "1.9rem",
                  },
                  letterSpacing: "0.8px",
                  color: "#fff",
                  textShadow: "0 3px 8px rgba(0,0,0,0.7)",
                }}
              >
                {user?.name} {user?.surname}
              </Typography>
            )}
            <Typography
              textAlign="center"
              sx={{
                width: "100%",
                fontWeight: 800,
                fontSize: {
                  xs: "1.2rem",
                  md: "1.5rem",
                },
                letterSpacing: "0.8px",
                color: "#fff",
                textShadow: "0 3px 8px rgba(0,0,0,0.7)",
              }}
            >
              Ejercicios del día
            </Typography>
          </Box>

          <Box
            sx={{
              position: "absolute",
              right: 10,
              top: 0,
              bottom: 0,
              display: "flex",
              alignItems: "center",
            }}
          >
            <PrimaryButton
              label="Usuarios"
              to={"/home"}
              icon={<GroupIcon />}
              sx={{
                fontSize: {
                  xs: "1rem",
                  md: "1.5rem",
                },
                py: { xs: 1, md: 1.5 },
                px: { xs: 1.6, md: 4 },
              }}
            />
          </Box>
        </Box>

        <Container maxWidth="sm" sx={{ mt: 6, pb: 15, zIndex: 2, position: "relative" }}>
          <Stack spacing={2} alignItems="center">
            {!exercisesLoading && selectedExerciseIds.length === 0 ? (
              <Typography
                textAlign="center"
                sx={{
                  color: "#fff",
                  fontSize: "1.7rem",
                  fontWeight: 600,
                  textShadow: "0 2px 6px rgba(0,0,0,0.7)",
                  letterSpacing: "0.5px",
                }}
              >
                No hay ejercicios seleccionados
              </Typography>
            ) : (
              displayedExercises.map((ex) => (
                <GymCard
                  key={ex.id}
                  onClick={() => setSelectedExercise(ex)}
                  variant="exercise"
                  sx={{
                    height: 140,
                    display: "flex",
                    alignItems: "center",
                    px: 2,
                    width: { xs: "100%", md: 650 },
                  }}
                >
                  <Stack direction="row" alignItems="center" spacing={2} sx={{ width: "100%" }}>
                    {/* ICONO */}
                    {ex.icon && (
                      <Box
                        sx={{
                          width: { xs: 90, md: 110 },
                          height: { xs: 90, md: 110 },
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          flexShrink: 0,
                        }}
                      >
                        <img
                          src={getExerciseIconUrl(ex.icon)}
                          style={{
                            width: "100%",
                            height: "100%",
                            objectFit: "contain",
                          }}
                        />
                      </Box>
                    )}

                    {/* CONTENIDO */}
                    <Box sx={{ flex: 1 }}>
                      {/* FILA: NOMBRE + PESO/REPS */}
                      <Stack direction="row" justifyContent="space-between" alignItems="center">
                        <Typography
                          fontWeight={600}
                          sx={{
                            fontSize: { xs: "1.4rem", md: "1.6rem" },
                            lineHeight: 1.2,
                          }}
                        >
                          {ex.exerciseName ?? ex.exercise?.name ?? "Ejercicio"}
                        </Typography>

                        <Typography
                          sx={{
                            fontSize: { xs: "1.2rem", md: "1.4rem" },
                            ml: 1,
                            color: "text.secondary",
                            fontWeight: 500,
                            whiteSpace: "nowrap",
                            letterSpacing: "-0.5px",
                          }}
                        >
                          Peso: {ex.weight ?? 0} kg • Reps: {reps ?? "-"}
                        </Typography>
                      </Stack>

                      {/* LINEA */}
                      <Box
                        sx={{
                          width: "100%",
                          height: "1px",
                          background: "rgba(0,0,0,0.15)",
                          my: 1,
                        }}
                      />

                      {/* COMPLETADO */}
                      <Box sx={{ height: 30 }}>
                        {ex.completed && (
                          <Typography
                            sx={{
                              fontWeight: 700,
                              color: "#2e7d32",
                              fontSize: "1.4rem",
                            }}
                          >
                            ✔ Completado
                          </Typography>
                        )}
                      </Box>
                    </Box>
                  </Stack>
                </GymCard>
              ))
            )}
          </Stack>

          <AppSnackbar message={message} type={messageType} onClose={() => setMessage("")} />

          {/* BOTON FINALIZAR */}

          <Box
            sx={{
              position: "fixed",
              bottom: 0,
              left: 0,
              right: 0,
              p: 2,
              backdropFilter: "blur(12px)",
              WebkitBackdropFilter: "blur(12px)",

              background: "linear-gradient(to top, rgba(255,255,255,0.12), rgba(168, 168, 168, 0.02))",

              borderTop: "1px solid rgba(255,255,255,0.2)",

              boxShadow: "0 -4px 20px rgba(0,0,0,0.15)",

              zIndex: 5,
            }}
          >
            <Stack direction="row" spacing={1}>
              <PrimaryButton
                label="Seleccionar ejercicios"
                onClick={() => setIsSelectionModalOpen(true)}
                sx={{
                  width: "100%",
                  fontWeight: 700,
                  fontSize: { xs: "1.5rem", md: "2rem" },
                  px: { xs: 1.5 },
                  py: { xs: 0.2, md: 0.7 },
                  background: "linear-gradient(145deg, #c35aff, #ba20e9)",
                }}
              />

              <PrimaryButton
                label="Finalizar día"
                onClick={handleFinishClick}
                disabled={!areAllExercisesCompleted()}
                sx={{
                  width: "100%",
                  fontWeight: 700,
                  fontSize: { xs: "1.5rem", md: "2rem" },
                  px: { xs: 1.5 },
                  py: { xs: 0.2, md: 0.7 },
                }}
              />
            </Stack>
          </Box>

          {/* MODAL EJERCICIO */}

          <AnimatedDialog
            open={!!selectedExercise}
            onClose={handleCloseExerciseModal}
            title={selectedExercise?.exerciseName ?? "Ejercicio"}
            maxWidth={false}
            titleSize="2rem"
            headerSx={{ py: { xs: 0.5, md: 1.5 } }}
            paperSx={{
              width: { xs: "95%", md: "80%" },
              maxWidth: "900px",
              backgroundColor: darkMode ? "#0f172a" : "#fff",
              color: darkMode ? "#f8fafc" : "#111827",
            }}
            closeSx={{
              color: darkMode ? "#f8fafc" : "#666",
              "&:hover": {
                backgroundColor: "transparent",
                color: darkMode ? "#fff" : "#000",
              },
            }}
            actions={
              <Button
                fullWidth
                size="large"
                variant="contained"
                color={selectedExercise?.completed ? "error" : "success"}
                onClick={() => handleCompleteClick(selectedExercise)}
                sx={{ fontWeight: 700, fontSize: "1.3rem", py: { xs: 1, md: 1.7 } }}
                disabled={!areSetsValid()}
              >
                {selectedExercise?.completed ? "Quitar completado" : "Marcar como completado"}
              </Button>
            }
          >
            {/* MEDIA */}
            {selectedExercise?.image || selectedExercise?.video ? (
              <Box
                sx={{
                  position: "relative",
                  width: "100%",
                  display: "flex",
                  justifyContent: "center",
                }}
              >
                {/* IMAGEN */}
                {!showVideo && selectedExercise?.image && (
                  <img
                    src={getExerciseImageUrl(selectedExercise.image)}
                    alt={selectedExercise?.exerciseName ?? "Ejercicio"}
                    style={{
                      width: "100%",
                      maxHeight: "260px",
                      objectFit: "contain",
                      background: "#ffffff00",
                      borderRadius: "8px",
                    }}
                  />
                )}

                {/* VIDEO */}
                {(showVideo || !selectedExercise?.image) && selectedExercise?.video && (
                  <video
                    autoPlay
                    loop
                    muted
                    playsInline
                    src={getExerciseVideoUrl(selectedExercise.video)}
                    style={{
                      width: "100%",
                      maxHeight: "260px",
                      objectFit: "contain",
                      background: "#ffffff00",
                      borderRadius: "8px",
                    }}
                  />
                )}

                {/* BOTÓN CAMBIAR MEDIA */}
                {selectedExercise?.image && selectedExercise?.video && (
                  <IconButton
                    onClick={() => setShowVideo((prev) => !prev)}
                    sx={{
                      position: "absolute",
                      top: 8,
                      right: 8,
                      backgroundColor: "rgba(0, 0, 0, 0.55)",
                      color: "#fff",
                      width: 50,
                      height: 50,
                      "&:hover": {
                        backgroundColor: "rgba(0, 0, 0, 0.75)",
                      },
                    }}
                  >
                    {showVideo ? <ImageIcon sx={{ fontSize: 32 }} /> : <VideoLibraryIcon sx={{ fontSize: 32 }} />}
                  </IconButton>
                )}
              </Box>
            ) : null}

            <Stack spacing={2} alignItems="center" textAlign="center" mt={2}>
              <Stack direction="row" spacing={10} alignItems="center">
                <Typography fontSize={"1.5em"}>
                  Peso: <b>{selectedExercise?.weight ?? 0} kg</b>
                </Typography>

                <Typography fontSize={"1.5em"}>
                  Repeticiones: <b>{reps ?? "-"}</b>
                </Typography>
              </Stack>

              {selectedExercise?.mode === "DUMBBEL" && (
                <FitnessCenterIcon
                  sx={{
                    fontSize: 35,
                    color: "#474747",
                  }}
                />
              )}

              {selectedExercise?.muscle && (
                <MuscleChips
                  muscles={[selectedExercise.muscle]}
                  size="medium"
                  chipSx={{
                    fontSize: "1.4rem",
                    fontWeight: 700,
                    height: 36,
                    px: 1.5,
                  }}
                />
              )}

              {selectedExercise?.description && (
                <Typography
                  fontSize={"1.5em"}
                  color="text.secondary"
                  sx={{
                    whiteSpace: "pre-line",
                  }}
                >
                  {selectedExercise.description}
                </Typography>
              )}
            </Stack>

            {/* RÉCORDS DEL EJERCICIO */}
            {selectedExercise?.exerciseRecords && (
              <Box sx={{ width: "100%", mt: 2 }}>
                {/* TÍTULO */}
                <Stack direction="row" alignItems="center" justifyContent="center" spacing={1} sx={{ mb: 1.5 }}>
                  <EmojiEventsIcon
                    sx={{
                      fontSize: 32,
                      color: "#d69e00",
                    }}
                  />

                  <Typography
                    sx={{
                      fontSize: "1.5rem",
                      fontWeight: 800,
                    }}
                  >
                    Máximo peso levantado
                  </Typography>
                </Stack>

                {/* RÉCORDS MASCULINO Y FEMENINO */}
                <Stack direction="row" alignItems="center" justifyContent="center" sx={{ width: "100%" }}>
                  {/* HOMBRE */}
                  <Box
                    sx={{
                      flex: 1,
                      textAlign: "center",
                      px: 1,
                      minWidth: 0,
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                    }}
                  >
                    {selectedExercise.exerciseRecords.maleRecord ? (
                      <>
                        <Avatar
                          src={
                            selectedExercise.exerciseRecords.maleRecord.image
                              ? getUserImageUrl(selectedExercise.exerciseRecords.maleRecord.image)
                              : undefined
                          }
                          alt="Foto del usuario"
                          sx={{ width: 55, height: 55, mb: 0.5 }}
                        >
                          <Person4Icon sx={{ fontSize: "2.5rem" }} />
                        </Avatar>

                        <Typography sx={{ fontSize: "1.3rem", overflowWrap: "anywhere" }}>
                          {selectedExercise.exerciseRecords.maleRecord.name}{" "}
                          {selectedExercise.exerciseRecords.maleRecord.surname}
                        </Typography>

                        <Typography sx={{ fontSize: "1.6rem" }}>
                          {selectedExercise.exerciseRecords.maleRecord.weight} kg
                        </Typography>
                      </>
                    ) : (
                      <>
                        <Avatar sx={{ width: 55, height: 55, mb: 0.5 }}>
                          <Person4Icon sx={{ fontSize: "2.5rem" }} />
                        </Avatar>

                        <Typography sx={{ fontSize: "1.3rem" }}>Sin récord</Typography>

                        <Typography sx={{ fontSize: "1.6rem" }}>-</Typography>
                      </>
                    )}
                  </Box>

                  {/* SEPARADOR */}
                  <Box
                    sx={{
                      width: "2px",
                      height: 120,
                      backgroundColor: "rgba(128,128,128,0.5)",
                      flexShrink: 0,
                    }}
                  />

                  {/* MUJER */}
                  <Box
                    sx={{
                      flex: 1,
                      textAlign: "center",
                      px: 1,
                      minWidth: 0,
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                    }}
                  >
                    {selectedExercise.exerciseRecords.femaleRecord ? (
                      <>
                        <Avatar
                          src={
                            selectedExercise.exerciseRecords.femaleRecord.image
                              ? getUserImageUrl(selectedExercise.exerciseRecords.femaleRecord.image)
                              : undefined
                          }
                          alt="Foto de la usuaria"
                          sx={{
                            width: 55,
                            height: 55,
                            mb: 0.5,
                          }}
                        >
                          <Person2Icon sx={{ fontSize: "2.5rem" }} />
                        </Avatar>

                        <Typography
                          sx={{
                            fontSize: "1.3rem",
                            overflowWrap: "anywhere",
                          }}
                        >
                          {selectedExercise.exerciseRecords.femaleRecord.name}{" "}
                          {selectedExercise.exerciseRecords.femaleRecord.surname}
                        </Typography>

                        <Typography
                          sx={{
                            fontSize: "1.6rem",
                          }}
                        >
                          {selectedExercise.exerciseRecords.femaleRecord.weight} kg
                        </Typography>
                      </>
                    ) : (
                      <>
                        <Avatar
                          sx={{
                            width: 55,
                            height: 55,
                            mb: 0.5,
                          }}
                        >
                          <Person2Icon sx={{ fontSize: "2.5rem" }} />
                        </Avatar>

                        <Typography sx={{ fontSize: "1.3rem" }}>Sin récord</Typography>

                        <Typography sx={{ fontSize: "1.6rem" }}>-</Typography>
                      </>
                    )}
                  </Box>
                </Stack>
              </Box>
            )}

            {registerSets && (
              <Stack spacing={3} sx={{ mt: 3 }}>
                {sets.map((set, setIndex) => {
                  const hasData = set.some((b) => b.id);
                  const previousHasData =
                    setIndex > 0 && sets[setIndex - 1].some((b) => hasValue(b.reps) || hasValue(b.weight));

                  const leftBlocks = set.filter((block) => block.side === "LEFT");
                  const rightBlocks = set.filter((block) => block.side === "RIGHT");

                  return (
                    <Box
                      key={setIndex}
                      sx={{
                        border: "1px solid #ddd",
                        p: 2,
                        borderRadius: 2,
                        position: "relative",
                      }}
                    >
                      <Typography sx={{ fontWeight: 700, fontSize: "1.4rem" }}>Serie {setIndex + 1}</Typography>

                      {/* BOTÓN ELIMINAR SERIE */}
                      {sets.length > 3 && !selectedExercise?.completed && (
                        <CloseButton
                          onClick={() => removeSet(setIndex)}
                          sx={{
                            position: "absolute",
                            top: 8,
                            right: 8,
                          }}
                        />
                      )}

                      <Box
                        sx={{
                          height: 28,
                          mt: 0.5,
                        }}
                      >
                        {savingSets[setIndex] && (
                          <Typography
                            sx={{
                              fontSize: "1.4rem",
                              color: "text.secondary",
                              lineHeight: 1,
                            }}
                          >
                            Guardando...
                          </Typography>
                        )}
                      </Box>

                      <Stack spacing={1} mt={1}>
                        {selectedExercise?.mode === "UNILATERAL" ? (
                          <>
                            {/* TÍTULOS DE LOS LADOS */}
                            <Stack
                              direction="row"
                              spacing={1}
                              sx={{
                                justifyContent: "center",
                                mb: 1,
                              }}
                            >
                              <Box sx={{ width: 225, textAlign: "center" }}>
                                <Typography
                                  sx={{
                                    fontWeight: 700,
                                    fontSize: "1.2rem",
                                  }}
                                >
                                  Izquierda
                                </Typography>
                              </Box>

                              <Box sx={{ width: 225, textAlign: "center" }}>
                                <Typography
                                  sx={{
                                    fontWeight: 700,
                                    fontSize: "1.2rem",
                                  }}
                                >
                                  Derecha
                                </Typography>
                              </Box>
                            </Stack>

                            {/* FILAS */}
                            {Array.from({
                              length: Math.max(
                                set.filter((block) => block.side === "LEFT").length,
                                set.filter((block) => block.side === "RIGHT").length,
                              ),
                            }).map((_, rowIndex) => {
                              const leftBlock = leftBlocks[rowIndex];
                              const rightBlock = rightBlocks[rowIndex];

                              const leftIndex = leftBlock ? set.indexOf(leftBlock) : -1;

                              const rightIndex = rightBlock ? set.indexOf(rightBlock) : -1;

                              return (
                                <Stack
                                  key={rowIndex}
                                  direction="row"
                                  spacing={1}
                                  sx={{
                                    justifyContent: "center",
                                    mb: 1,
                                  }}
                                >
                                  {/* IZQUIERDA */}
                                  <Stack
                                    direction="row"
                                    spacing={1}
                                    sx={{
                                      width: 225,
                                      justifyContent: "center",
                                    }}
                                  >
                                    {leftBlock ? (
                                      <>
                                        <TextField
                                          label="Peso"
                                          size="small"
                                          value={leftBlock.weight ?? ""}
                                          type="number"
                                          inputMode="numeric"
                                          pattern="[0-9]*"
                                          inputRef={(el) => {
                                            weightRefs.current[`${setIndex}-${leftIndex}`] = el;
                                          }}
                                          disabled={selectedExercise?.completed}
                                          onBeforeInput={handleNumericBeforeInput}
                                          onChange={(e) => handleChange(setIndex, leftIndex, "weight", e.target.value)}
                                          onBlur={() => handleAutoSave(setIndex)}
                                          sx={{
                                            width: 100,
                                            "& .MuiInputBase-input": {
                                              fontSize: "1.5rem",
                                              paddingTop: "12px",
                                              paddingBottom: "4px",
                                            },
                                            "& .MuiInputLabel-root": {
                                              fontSize: "1.5rem",
                                            },
                                            "& .MuiInputLabel-root.MuiInputLabel-shrink": {
                                              fontSize: "1.6rem",
                                            },
                                            "& .MuiInputBase-root": {
                                              height: 65,
                                            },
                                          }}
                                        />

                                        <TextField
                                          label="Reps"
                                          size="small"
                                          value={leftBlock.reps ?? ""}
                                          type="number"
                                          inputMode="numeric"
                                          pattern="[0-9]*"
                                          inputRef={(el) => {
                                            repsRefs.current[`${setIndex}-${leftIndex}`] = el;
                                          }}
                                          disabled={selectedExercise?.completed}
                                          onBeforeInput={handleNumericBeforeInput}
                                          onChange={(e) => handleChange(setIndex, leftIndex, "reps", e.target.value)}
                                          onBlur={() => handleAutoSave(setIndex)}
                                          sx={{
                                            width: 100,
                                            "& .MuiInputBase-input": {
                                              fontSize: "1.5rem",
                                              paddingTop: "12px",
                                              paddingBottom: "4px",
                                            },
                                            "& .MuiInputLabel-root": {
                                              fontSize: "1.5rem",
                                            },
                                            "& .MuiInputLabel-root.MuiInputLabel-shrink": {
                                              fontSize: "1.6rem",
                                            },
                                            "& .MuiInputBase-root": {
                                              height: 65,
                                            },
                                          }}
                                        />
                                      </>
                                    ) : (
                                      <Box sx={{ width: 208 }} />
                                    )}
                                  </Stack>

                                  {/* DERECHA */}
                                  <Stack
                                    direction="row"
                                    spacing={1}
                                    sx={{
                                      width: 225,
                                      justifyContent: "center",
                                    }}
                                  >
                                    {rightBlock ? (
                                      <>
                                        <TextField
                                          label="Peso"
                                          size="small"
                                          value={rightBlock.weight ?? ""}
                                          type="number"
                                          inputMode="numeric"
                                          pattern="[0-9]*"
                                          inputRef={(el) => {
                                            weightRefs.current[`${setIndex}-${rightIndex}`] = el;
                                          }}
                                          disabled={selectedExercise?.completed}
                                          onBeforeInput={handleNumericBeforeInput}
                                          onChange={(e) => handleChange(setIndex, rightIndex, "weight", e.target.value)}
                                          onBlur={() => handleAutoSave(setIndex)}
                                          sx={{
                                            width: 100,
                                            "& .MuiInputBase-input": {
                                              fontSize: "1.5rem",
                                              paddingTop: "12px",
                                              paddingBottom: "4px",
                                            },
                                            "& .MuiInputLabel-root": {
                                              fontSize: "1.5rem",
                                            },
                                            "& .MuiInputLabel-root.MuiInputLabel-shrink": {
                                              fontSize: "1.6rem",
                                            },
                                            "& .MuiInputBase-root": {
                                              height: 65,
                                            },
                                          }}
                                        />

                                        <TextField
                                          label="Reps"
                                          size="small"
                                          value={rightBlock.reps ?? ""}
                                          type="number"
                                          inputMode="numeric"
                                          pattern="[0-9]*"
                                          inputRef={(el) => {
                                            repsRefs.current[`${setIndex}-${rightIndex}`] = el;
                                          }}
                                          disabled={selectedExercise?.completed}
                                          onBeforeInput={handleNumericBeforeInput}
                                          onChange={(e) => handleChange(setIndex, rightIndex, "reps", e.target.value)}
                                          onBlur={() => handleAutoSave(setIndex)}
                                          sx={{
                                            width: 100,
                                            "& .MuiInputBase-input": {
                                              fontSize: "1.5rem",
                                              paddingTop: "12px",
                                              paddingBottom: "4px",
                                            },
                                            "& .MuiInputLabel-root": {
                                              fontSize: "1.5rem",
                                            },
                                            "& .MuiInputLabel-root.MuiInputLabel-shrink": {
                                              fontSize: "1.6rem",
                                            },
                                            "& .MuiInputBase-root": {
                                              height: 65,
                                            },
                                          }}
                                        />
                                      </>
                                    ) : (
                                      <Box sx={{ width: 208 }} />
                                    )}
                                  </Stack>
                                </Stack>
                              );
                            })}

                            {/* BOTONES POR LADO */}
                            <Stack direction="row" spacing={1} justifyContent="center" sx={{ mt: 1 }}>
                              {/* IZQUIERDA */}
                              <Stack direction="row" spacing={0} justifyContent="center" sx={{ width: 225 }}>
                                <Button
                                  onClick={() => addBlock(setIndex, "LEFT")}
                                  disabled={selectedExercise?.completed}
                                  sx={{
                                    fontSize: "1.8rem",
                                    minWidth: 40,
                                    height: 50,
                                    lineHeight: 1,
                                  }}
                                >
                                  +
                                </Button>

                                {leftBlocks.length > 1 && (
                                  <Button
                                    onClick={() => removeBlock(setIndex, "LEFT")}
                                    disabled={selectedExercise?.completed}
                                    sx={{
                                      fontSize: "2rem",
                                      minWidth: 40,
                                      height: 50,
                                      lineHeight: 1,
                                    }}
                                  >
                                    -
                                  </Button>
                                )}
                              </Stack>

                              {/* DERECHA */}
                              <Stack direction="row" spacing={0} justifyContent="center" sx={{ width: 225 }}>
                                <Button
                                  onClick={() => addBlock(setIndex, "RIGHT")}
                                  disabled={selectedExercise?.completed}
                                  sx={{
                                    fontSize: "1.8rem",
                                    minWidth: 40,
                                    height: 50,
                                    lineHeight: 1,
                                  }}
                                >
                                  +
                                </Button>

                                {rightBlocks.length > 1 && (
                                  <Button
                                    onClick={() => removeBlock(setIndex, "RIGHT")}
                                    disabled={selectedExercise?.completed}
                                    sx={{
                                      fontSize: "2rem",
                                      minWidth: 40,
                                      height: 50,
                                      lineHeight: 1,
                                    }}
                                  >
                                    -
                                  </Button>
                                )}
                              </Stack>
                            </Stack>
                          </>
                        ) : (
                          /* EJERCICIO NORMAL */
                          set.map((block, blockIndex) => (
                            <Stack direction="row" spacing={1} key={blockIndex} alignItems="center">
                              <TextField
                                label="Peso"
                                size="small"
                                value={block.weight}
                                type="number"
                                inputMode="numeric"
                                pattern="[0-9]*"
                                inputRef={(el) => {
                                  weightRefs.current[`${setIndex}-${blockIndex}`] = el;
                                }}
                                disabled={selectedExercise?.completed}
                                onBeforeInput={handleNumericBeforeInput}
                                onChange={(e) => handleChange(setIndex, blockIndex, "weight", e.target.value)}
                                onBlur={() => handleAutoSave(setIndex)}
                                sx={{
                                  width: 100,
                                  "& .MuiInputBase-input": {
                                    fontSize: "1.5rem",
                                    paddingTop: "12px",
                                    paddingBottom: "4px",
                                  },
                                  "& .MuiInputLabel-root": {
                                    fontSize: "1.5rem",
                                  },
                                  "& .MuiInputLabel-root.MuiInputLabel-shrink": {
                                    fontSize: "1.6rem",
                                  },
                                  "& .MuiInputBase-root": {
                                    height: 65,
                                  },
                                }}
                              />

                              <TextField
                                label="Reps"
                                size="small"
                                value={block.reps}
                                type="number"
                                inputMode="numeric"
                                pattern="[0-9]*"
                                inputRef={(el) => {
                                  repsRefs.current[`${setIndex}-${blockIndex}`] = el;
                                }}
                                disabled={selectedExercise?.completed}
                                onBeforeInput={handleNumericBeforeInput}
                                onChange={(e) => handleChange(setIndex, blockIndex, "reps", e.target.value)}
                                onBlur={() => handleAutoSave(setIndex)}
                                sx={{
                                  width: 100,
                                  "& .MuiInputBase-input": {
                                    fontSize: "1.5rem",
                                    paddingTop: "12px",
                                    paddingBottom: "4px",
                                  },
                                  "& .MuiInputLabel-root": {
                                    fontSize: "1.5rem",
                                  },
                                  "& .MuiInputLabel-root.MuiInputLabel-shrink": {
                                    fontSize: "1.6rem",
                                  },
                                  "& .MuiInputBase-root": {
                                    height: 65,
                                  },
                                }}
                              />

                              <Button
                                onClick={() => addBlock(setIndex)}
                                disabled={selectedExercise?.completed}
                                sx={{
                                  fontSize: "1.8rem",
                                  minWidth: 40,
                                  height: 57,
                                  lineHeight: 1,
                                }}
                              >
                                +
                              </Button>

                              {set.length > 1 && (
                                <Button
                                  onClick={() => removeBlock(setIndex, blockIndex)}
                                  disabled={selectedExercise?.completed}
                                  sx={{
                                    fontSize: "2rem",
                                    minWidth: 40,
                                    height: 57,
                                    lineHeight: 1,
                                  }}
                                >
                                  -
                                </Button>
                              )}
                            </Stack>
                          ))
                        )}

                        {/* BOTONES GENERALES */}
                        <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                          <Button
                            variant="outlined"
                            color="error"
                            onClick={() => deleteSet(setIndex)}
                            disabled={!hasData || selectedExercise?.completed}
                            sx={{
                              fontSize: "1.2rem",
                              py: 1.2,
                              width: setIndex > 0 ? "42%" : "100%",
                            }}
                          >
                            Eliminar
                          </Button>

                          {setIndex > 0 && (
                            <Button
                              fullWidth
                              variant="outlined"
                              onClick={() => copyPreviousSet(setIndex)}
                              disabled={!previousHasData || selectedExercise?.completed}
                              sx={{
                                fontSize: "1.2rem",
                                py: 1.2,
                              }}
                            >
                              Igual que la anterior
                            </Button>
                          )}
                        </Stack>
                      </Stack>
                    </Box>
                  );
                })}

                <Button
                  fullWidth
                  variant="contained"
                  onClick={addSet}
                  disabled={selectedExercise?.completed}
                  sx={{ mt: 2, fontSize: "1.3rem", py: { xs: 1, md: 1.2 } }}
                >
                  + Agregar serie
                </Button>
              </Stack>
            )}
          </AnimatedDialog>

          {/* MODAL DE SELECCIÓN DE EJERCICIOS */}
          <AnimatedDialog
            open={isSelectionModalOpen}
            onClose={() => setIsSelectionModalOpen(false)}
            title="Seleccionar ejercicios"
            titleSize="2rem"
            headerSx={{ py: { xs: 0.4, md: 1.5 } }}
            maxWidth={false}
            paperSx={{
              width: { xs: "95%", md: "80%" },
              maxWidth: "900px",
              backgroundColor: darkMode ? "#0f172a" : "#fff",
              color: darkMode ? "#f8fafc" : "#111827",
            }}
            actions={
              <Button
                fullWidth
                variant="contained"
                onClick={() => {
                  const chosen = selectedExerciseIds
                    .map((id) => allExercises.find((ex) => ex.id === id))
                    .filter(Boolean);
                  setDisplayedExercises(chosen);
                  setIsSelectionModalOpen(false);
                }}
                sx={{ mt: 1 }}
              >
                Seleccionar ejercicios
              </Button>
            }
          >
            <Box
              ref={exerciseListRef}
              sx={{
                maxHeight: "60vh",
                overflowY: "auto",
              }}
              onScroll={closeExerciseTooltip}
            >
              {!isAbdominal && (
                <Stack spacing={1} mb={1} sx={{ mt: 0.8 }}>
                  <TextField
                    label="Buscar ejercicio"
                    value={filterName}
                    onChange={(e) => setFilterName(e.target.value)}
                    placeholder="Ej: Press banca"
                    sx={{
                      width: "94%",
                      alignSelf: "center",
                      "& .MuiInputBase-input": {
                        fontSize: "1.5rem",
                        color: darkMode ? "#f8fafc" : "#111827",
                      },
                      "& .MuiInputLabel-root": {
                        fontSize: "1.4rem",
                        color: darkMode ? "#cbd5e1" : "rgba(0,0,0,0.6)",
                      },
                      "& .MuiOutlinedInput-root": {
                        backgroundColor: darkMode ? "rgba(15,23,42,0.55)" : "#fff",
                        borderRadius: 2,
                      },
                    }}
                    InputProps={{
                      endAdornment: filterName && (
                        <InputAdornment position="end">
                          <IconButton onClick={() => setFilterName("")} edge="end">
                            <ClearIcon sx={{ fontSize: 40 }} />
                          </IconButton>
                        </InputAdornment>
                      ),
                    }}
                  />
                  <Box sx={{ display: "flex", justifyContent: "center" }}>
                    <Tabs
                      value={filterType}
                      onChange={(e, val) => setFilterType(val)}
                      variant="scrollable"
                      scrollButtons="auto"
                      sx={{
                        "& .MuiTab-root": { fontSize: { xs: "0.9rem", md: "1.1rem" } },
                      }}
                    >
                      <Tab label="Todos" value="ALL" />
                      <Tab label="Primario" value="PRIMARY" />
                      <Tab label="Secundario" value="SECONDARY" />
                      <Tab label="Terciario" value="TERTIARY" />
                    </Tabs>
                  </Box>

                  <Box sx={{ display: "flex", justifyContent: "center", pl: workoutType === "FREE" ? 2 : 0 }}>
                    {workoutType === "FREE" && (
                      <IconButton
                        onClick={openMuscleSettings}
                        sx={{
                          color: darkMode ? "#f8fafc" : "#1976d2",
                          "&:hover": {
                            backgroundColor: "transparent",
                            color: darkMode ? "#fff" : "#000",
                          },
                          borderRadius: 2,
                          p: 0.5,
                          ml: -1.5,
                          flexShrink: 0,
                          visibility: workoutType === "FREE" ? "visible" : "hidden",
                        }}
                      >
                        <SettingsAccessibilityIcon sx={{ fontSize: 30 }} />
                      </IconButton>
                    )}
                    <Tabs
                      value={filterMuscle}
                      onChange={(e, val) => setFilterMuscle(val)}
                      variant="scrollable"
                      scrollButtons="auto"
                      sx={{
                        "& .MuiTab-root": {
                          mb: { xs: 0.6, md: 1 },
                          fontSize: { xs: "0.9rem", md: "1.1rem" },
                          color: darkMode ? "#cbd5e1" : "inherit",
                        },
                        "& .Mui-selected": {
                          color: darkMode ? "#f8fafc" : "#111827",
                        },
                      }}
                    >
                      {sortMuscles(availableMuscles).map((muscle) => (
                        <Tab
                          key={muscle}
                          value={muscle}
                          label={muscle === "ALL" ? "Todos" : muscleLabels[muscle] || muscle}
                        />
                      ))}
                    </Tabs>
                  </Box>
                </Stack>
              )}

              <Stack spacing={1}>
                {filteredExercises.map((ex) => {
                  const isSelected =
                    workoutType === "FREE"
                      ? allExercises.some((item) => item.userExerciseId === ex.id)
                      : selectedExerciseIds.includes(ex.id);

                  const isCompleted = workoutType === "FIXED" && ex.completed;

                  return (
                    <Box
                      key={ex.id}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        tooltipWasOpen.current = tooltipOpen;

                        if (tooltipOpen) {
                          closeExerciseTooltip();
                        }

                        handleExercisePressStart(e, ex);
                      }}
                      onPointerLeave={handleExercisePressEnd}
                      onPointerCancel={handleExercisePressEnd}
                      onPointerUp={() => {
                        handleExercisePressEnd();

                        if (tooltipWasOpen.current) {
                          tooltipWasOpen.current = false;
                          return;
                        }

                        if (longPressTriggered.current) {
                          return;
                        }

                        if (isCompleted) return;

                        toggleSelectedExercise(ex);
                      }}
                      sx={{
                        p: 2,
                        borderRadius: 2,
                        border: `2px solid ${isSelected ? "#4caf50" : darkMode ? "rgba(148,163,184,0.35)" : "#ddd"}`,
                        cursor: isCompleted ? "not-allowed" : "pointer",
                        opacity: isCompleted ? 0.6 : 1,
                        backgroundColor: isSelected
                          ? darkMode
                            ? "rgba(76, 175, 80, 0.18)"
                            : "rgba(76, 175, 80, 0.08)"
                          : darkMode
                            ? "rgba(15, 23, 42, 0.5)"
                            : "#fff",

                        position: "relative",
                        display: "flex",
                        alignItems: "flex-start",
                        gap: 2,
                      }}
                    >
                      <Box
                        sx={{
                          width: { xs: 80, md: 100 },
                          height: { xs: 80, md: 100 },
                          alignSelf: "center",
                          objectFit: "contain",
                          borderRadius: 2,
                          p: 0.5,
                          mr: 2.5,
                          flexShrink: 0,
                          transform: { xs: "translateX(20px)", md: "translateX(30px)" },
                        }}
                      >
                        {ex.icon && (
                          <Box
                            component="img"
                            src={getExerciseIconUrl(ex.icon)}
                            alt={ex.exerciseName}
                            loading="lazy"
                            decoding="async"
                            sx={{
                              width: "100%",
                              height: "100%",
                              objectFit: "contain",
                            }}
                          />
                        )}
                      </Box>

                      <Box
                        sx={{
                          flex: 1,
                          display: "flex",
                          flexDirection: "column",
                          justifyContent: "center",
                          mt: 0.5,
                          pr: { xs: 15.7, md: 22.6 },
                        }}
                      >
                        <Typography
                          sx={{
                            fontWeight: 700,
                            fontSize: { xs: "1.2rem", md: "1.5rem" },
                            color: darkMode ? "#f8fafc" : "#111827",
                          }}
                        >
                          {ex.exerciseName ?? ex.exercise?.name ?? "Ejercicio"}
                        </Typography>

                        <Typography
                          color={darkMode ? "#cbd5e1" : "text.secondary"}
                          fontWeight={600}
                          fontSize={{ xs: "1rem", md: "1.2rem" }}
                        >
                          {ex.type !== "ABDOMINAL" && `${typeLabels[ex.type]} | `}
                          {muscleLabels[ex.muscle]}
                        </Typography>

                        <Typography
                          fontSize={{ xs: "1rem", md: "1.3rem" }}
                          sx={{ color: darkMode ? "#e2e8f0" : "#111827" }}
                        >
                          Peso: {ex.weight ?? 0} kg • Reps: {reps ?? "-"}
                        </Typography>
                      </Box>

                      <Box
                        sx={{
                          position: "absolute",
                          top: 16,
                          right: 16,
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "flex-end",
                          gap: 4,
                          mr: -0.7,
                        }}
                      >
                        <Typography
                          sx={{
                            fontWeight: 700,
                            color: "#2e7d32",
                            fontSize: { xs: "1rem", md: "1.5rem" },
                            visibility: ex.completed ? "visible" : "hidden",
                          }}
                        >
                          ✔ Completado
                        </Typography>

                        <Typography
                          sx={{
                            fontSize: { xs: "0.85rem", md: "1.4rem" },
                            color: "#555555",
                            mt: 0.5,
                            textAlign: "right",
                            visibility: ex.lastPerformedDate ? "visible" : "hidden",
                          }}
                        >
                          {ex.lastPerformedDate ? `Lo hiciste el ${formatDateName(ex.lastPerformedDate)}` : ""}
                        </Typography>
                      </Box>
                    </Box>
                  );
                })}
              </Stack>
            </Box>
            <ScrollToTopButton scrollContainerRef={exerciseListRef} bottom={220} right={45} />
          </AnimatedDialog>

          {/* MODAL MUSCULOS */}

          {/* MODAL CONFIGURACIÓN DE MÚSCULOS */}
          <AnimatedDialog
            open={isMuscleSettingsOpen}
            onClose={() => setIsMuscleSettingsOpen(false)}
            title="Músculos del día"
            titleSize="2rem"
            headerSx={{ py: { xs: 0.4, md: 1.5 } }}
            maxWidth={false}
            paperSx={{
              width: { xs: "95%", md: "80%" },
              maxWidth: "600px",
              backgroundColor: darkMode ? "#0f172a" : "#fff",
              color: darkMode ? "#f8fafc" : "#111827",
            }}
            actions={
              <Button
                fullWidth
                variant="contained"
                onClick={handleConfirmMuscles}
                sx={{
                  mt: 1,
                  fontSize: "1.2rem",
                  fontWeight: 700,
                  py: 1.2,
                  background: "linear-gradient(145deg, #c35aff, #ba20e9)",
                }}
              >
                Seleccionar músculos
              </Button>
            }
          >
            <Stack spacing={1} sx={{ p: 1 }}>
              {Object.entries(muscleLabels).map(([muscle, label]) => {
                const selected = draftMuscles.includes(muscle);

                return (
                  <Box
                    key={muscle}
                    onClick={() => toggleMuscle(muscle)}
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      px: 2,
                      py: 1,
                      borderRadius: 2,
                      cursor: "pointer",
                      border: selected
                        ? "1px solid rgba(236,32,32,0.7)"
                        : darkMode
                          ? "1px solid rgba(148,163,184,0.2)"
                          : "1px solid #ddd",
                      backgroundColor: selected ? "rgba(236,32,32,0.15)" : darkMode ? "rgba(255,255,255,0.04)" : "#fff",
                    }}
                  >
                    <Typography
                      sx={{
                        fontSize: "1.3rem",
                        fontWeight: selected ? 700 : 500,
                        color:
                          draftMuscles.includes(muscle) && isMuscleLocked(muscle)
                            ? darkMode
                              ? "#64748b"
                              : "#575757"
                            : "inherit",
                      }}
                    >
                      {label}
                    </Typography>

                    <Checkbox
                      checked={selected}
                      disabled={draftMuscles.includes(muscle) && isMuscleLocked(muscle)}
                      onChange={() => toggleMuscle(muscle)}
                      onClick={(e) => e.stopPropagation()}
                      icon={<CheckBoxOutlineBlankIcon />}
                      checkedIcon={<CheckBoxIcon />}
                      sx={{
                        color: darkMode ? "#94a3b8" : "#777",
                        "&.Mui-checked": {
                          color: "#ec2020",
                        },
                        "& .MuiSvgIcon-root": {
                          fontSize: 32,
                        },
                        "&.Mui-disabled": {
                          color: darkMode ? "#f16744" : "#ff2020",
                          opacity: 0.45,
                        },
                      }}
                    />
                  </Box>
                );
              })}
            </Stack>
          </AnimatedDialog>

          {/* DESCRIPCION EJERCICIOS */}
          <ExerciseTooltip open={tooltipOpen} exercise={popoverExercise} position={tooltipPosition} />

          {/* MODAL ABDOMINALES */}
          <AnimatedDialog
            open={confirmFinish}
            onClose={() => setConfirmFinish(false)}
            title="Finalizar día"
            titleSize="2rem"
            paperSx={{
              maxWidth: 600,
              borderRadius: 3,
              backgroundColor: darkMode ? "#0f172a" : "#fff",
              color: darkMode ? "#f8fafc" : "#111827",
            }}
            closeSx={{
              color: darkMode ? "#f8fafc" : "#666",
              "&:hover": {
                backgroundColor: "transparent",
                color: darkMode ? "#fff" : "#000",
              },
            }}
          >
            {/* CONTENIDO */}
            <Box sx={{ pb: 2 }}>
              <Typography
                sx={{
                  fontSize: "1.4rem",
                  fontWeight: 500,
                  textAlign: "center",
                  mb: 4,
                }}
              >
                ¿Querés hacer abdominales antes de terminar la rutina?
              </Typography>

              {/* BOTONES */}
              <Stack direction="row" spacing={4} justifyContent="center">
                <Button
                  onClick={finishDay}
                  variant="outlined"
                  sx={{
                    minWidth: 80,
                    px: 2,
                    py: 1,
                    fontSize: "1.4rem",
                    textTransform: "none",
                    borderRadius: 2,
                  }}
                >
                  No
                </Button>

                <Button
                  variant="contained"
                  onClick={finishDayWithAbs}
                  sx={{
                    px: 2.5,
                    py: 1,
                    fontSize: "1.4rem",
                    fontWeight: 700,
                    textTransform: "none",
                    borderRadius: 2,
                    whiteSpace: "nowrap",
                  }}
                >
                  Sí, agregar abdominales
                </Button>
              </Stack>
            </Box>
          </AnimatedDialog>

          {/* MODAL CONFIRMAR FINALIZACIÓN */}
          <AnimatedDialog
            open={confirmFinishDay}
            onClose={() => setConfirmFinishDay(false)}
            title="Finalizar día"
            titleSize="2rem"
            paperSx={{
              maxWidth: 600,
              borderRadius: 3,
              backgroundColor: darkMode ? "#0f172a" : "#fff",
              color: darkMode ? "#f8fafc" : "#111827",
            }}
            closeSx={{
              color: darkMode ? "#f8fafc" : "#666",
              "&:hover": {
                backgroundColor: "transparent",
                color: darkMode ? "#fff" : "#000",
              },
            }}
          >
            <Box sx={{ pb: 2 }}>
              <Typography
                sx={{
                  fontSize: "1.4rem",
                  fontWeight: 500,
                  textAlign: "center",
                  mb: 4,
                }}
              >
                ¿Estás seguro de que querés finalizar el día?
              </Typography>

              <Stack justifyContent="center" alignItems="center">
                <Button
                  variant="contained"
                  onClick={finishDay}
                  sx={{
                    px: 2.5,
                    py: 1,
                    fontSize: "1.4rem",
                    fontWeight: 700,
                    textTransform: "none",
                    borderRadius: 2,
                    whiteSpace: "nowrap",
                  }}
                >
                  Sí, finalizar
                </Button>
              </Stack>
            </Box>
          </AnimatedDialog>

          <Dialog open={weightModalOpen} onClose={() => setWeightModalOpen(false)} fullWidth maxWidth="xs">
            <DialogTitle sx={{ fontWeight: 700, position: "relative", textAlign: "center" }}>
              Próxima semana 💪
              <CloseButton
                onClick={() => setWeightModalOpen(false)}
                sx={{
                  position: "absolute",
                  right: 16,
                  top: "50%",
                  transform: "translateY(-50%)",
                }}
              />
            </DialogTitle>

            <DialogContent>
              <Typography
                sx={{
                  fontSize: "1.3rem",
                  textAlign: "center",
                  mb: 2,
                }}
              >
                ¿Cuánto peso querés usar la próxima semana?
              </Typography>

              <TextField
                fullWidth
                label="Peso"
                value={nextWeight}
                onChange={(e) => setNextWeight(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    confirmCompleteWithWeight();
                  }
                }}
                placeholder={`${pendingExercise?.weight ?? 0}`}
                type="number"
                sx={{
                  "& .MuiInputBase-input": {
                    fontSize: "1.5rem",
                    paddingTop: "12px",
                    paddingBottom: "4px",
                  },

                  "& .MuiInputLabel-root": {
                    fontSize: "1.5rem",
                  },

                  "& .MuiInputLabel-root.MuiInputLabel-shrink": {
                    fontSize: "1.6rem",
                  },

                  "& .MuiInputBase-root": {
                    height: 65,
                  },
                }}
              />
            </DialogContent>

            <DialogActions sx={{ p: 2 }}>
              <Button onClick={confirmCompleteWithWeight} variant="contained" fullWidth>
                Guardar y completar
              </Button>
            </DialogActions>
          </Dialog>

          {/* MODAL ALERTAS */}
          <Dialog
            open={alertModalOpen}
            onClose={() => setAlertModalOpen(false)}
            fullWidth
            maxWidth="md"
            PaperProps={{
              sx: {
                width: "90%",
                maxWidth: "900px",
              },
            }}
          >
            <DialogTitle sx={{ fontWeight: 700, textAlign: "center", fontSize: { xs: "1.8rem", md: "2.3rem" } }}>
              ⚠️ Hace tiempo que no hacés estos ejercicios
            </DialogTitle>

            <DialogContent>
              <Typography
                sx={{
                  textAlign: "center",
                  mb: 2,
                  fontSize: { xs: "1.5rem", md: "1.9rem" },
                }}
              >
                Intentalos incluir hoy 💪
              </Typography>

              <Stack spacing={2}>
                {alertExercises.map((alert) => (
                  <Box
                    key={alert.ruleId}
                    sx={{
                      p: 2,
                      borderRadius: 2,
                      border: "1px solid #ddd",
                    }}
                  >
                    <Typography sx={{ fontWeight: 700, fontSize: { xs: "1.4rem", md: "1.8rem" } }}>
                      {alert.ruleName}
                    </Typography>

                    <Typography sx={{ fontSize: { xs: "1.3rem", md: "1.6rem" }, color: "text.secondary" }}>
                      Última vez: {formatDate(alert.alert.lastPerformedDate)}
                    </Typography>

                    {alert.alert.weeksSinceLastPerformed > 0 && (
                      <Typography sx={{ fontSize: { xs: "1.2rem", md: "1.5rem" } }} color="error">
                        Hace {alert.alert.weeksSinceLastPerformed}{" "}
                        {alert.alert.weeksSinceLastPerformed === 1 ? "semana" : "semanas"} que no lo hacés
                      </Typography>
                    )}
                  </Box>
                ))}
              </Stack>
            </DialogContent>

            <DialogActions>
              <Button
                onClick={() => setAlertModalOpen(false)}
                fullWidth
                variant="contained"
                sx={{ fontSize: { xs: "1.2rem", md: "1.5rem" }, py: 1.5 }}
              >
                Entendido
              </Button>
            </DialogActions>
          </Dialog>
          <ScrollToTopButton bottom={85} right={24} />
        </Container>
      </Box>
    </Box>
  );
}
