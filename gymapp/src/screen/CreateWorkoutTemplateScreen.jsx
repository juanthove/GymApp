import { useState, useEffect, useRef } from "react";
import useRequireAuth from "../hooks/useRequireAuth";
import useSnackbar from "../hooks/useSnackbar";

import backgroundImg from "../assets/gymproIcon.png";

import { muscleLabels, sortMuscles } from "../config/muscleConfig";

import { getExercises } from "../services/exerciseService";

import {
  getWorkoutTemplates,
  getWorkoutTemplateById,
  createWorkoutTemplate,
  updateWorkoutTemplate,
  deleteWorkoutTemplate,
  uploadWorkoutTemplateDayImage,
  getWorkoutTemplateDayImageUrl,
} from "../services/workoutTemplateService";

import {
  Container,
  Paper,
  Typography,
  TextField,
  MenuItem,
  Button,
  Stack,
  Card,
  CardContent,
  IconButton,
  FormControlLabel,
  Checkbox,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Divider,
  Autocomplete,
  Box,
  ListItemText,
} from "@mui/material";

import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import DeleteIcon from "@mui/icons-material/Delete";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";
import FileCopyIcon from "@mui/icons-material/FileCopy";

import BackButton from "../components/BackButton";
import MuscleChips from "../components/MuscleChips";
import FileUploadField from "../components/FileUploadField";
import AppSnackbar from "../components/AppSnackbar";
import SortableList from "../components/sortable/SortableList";
import SortableItem from "../components/sortable/SortableItem";
import ExerciseSelectionModal from "../components/ExerciseSelectionModal";
import ConfirmDialog from "../components/ConfirmDialog";

export default function CreateWorkoutTemplateScreen() {
  useRequireAuth();
  const [templates, setTemplates] = useState([]);
  const [exercises, setExercises] = useState([]);

  const [selectedTemplateId, setSelectedTemplateId] = useState("");

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [days, setDays] = useState([]);

  const [templateType, setTemplateType] = useState("FIXED");
  const [superserie, setSuperserie] = useState(false);

  const { message, messageType, showMessage, clearMessage } = useSnackbar();

  const [expandedDays, setExpandedDays] = useState([]);

  const [exerciseModalOpen, setExerciseModalOpen] = useState(false);
  const [selectedDayIndex, setSelectedDayIndex] = useState(null);

  const nameInputRef = useRef(null);

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const exercisesById = Object.fromEntries(exercises.map((ex) => [ex.id, ex]));

  useEffect(() => {
    loadTemplates();
    loadExercises();
  }, []);

  const loadTemplates = async () => {
    const data = await getWorkoutTemplates();
    setTemplates(data);
  };

  const loadExercises = async () => {
    const data = await getExercises();
    setExercises(data);
  };

  const calculateDayMuscles = (dayExercises) => {
    const musclesSet = new Set();

    dayExercises.forEach((ex) => {
      const fullExercise = exercisesById[ex.exerciseId];

      if (fullExercise?.muscle) {
        musclesSet.add(fullExercise.muscle);
      }
    });

    return Array.from(musclesSet);
  };

  const resetForm = () => {
    setSelectedTemplateId("");
    setName("");
    setDescription("");
    setDays([]);
    setTemplateType("FIXED");
    setSuperserie(false);
    setExpandedDays([]);
  };

  const validationError = (message) => {
    showMessage(message, "warning");
    return false;
  };

  const validateTemplate = () => {
    if (!name.trim()) {
      return validationError("La plantilla debe tener nombre");
    }

    if (days.length === 0) {
      return validationError("Debes agregar al menos un día");
    }

    for (let d = 0; d < days.length; d++) {
      const day = days[d];

      if (!day.name.trim()) {
        return validationError(`El día ${d + 1} debe tener nombre`);
      }

      if (templateType === "FIXED") {
        if (day.exercises.length === 0) {
          return validationError(`El día ${d + 1} debe tener al menos un ejercicio`);
        }
      } else {
        if (day.muscles.length === 0) {
          return validationError(`Debes seleccionar al menos un músculo para el día ${d + 1}`);
        }
      }
    }

    return true;
  };

  const loadTemplateData = async (id) => {
    if (!id) {
      resetForm();
      setExpandedDays([]);
      return;
    }

    const template = await getWorkoutTemplateById(id);

    setName(template.name || "");
    setDescription(template.description || "");
    setTemplateType(template.type || "FIXED");
    setSuperserie(template.superserie || false);

    const loadedDays = template.days.map((day) => ({
      id: day.id,

      name: day.name,
      muscles: day.muscles || [],
      isDirty: false,
      dayOrder: day.dayOrder,

      exercises: day.exercises.map((ex) => ({
        exerciseId: ex.exerciseId,
        exerciseName: ex.exerciseName,
        order: ex.order,
      })),

      image: null,
      deleteImage: false,
      sourceMuscleImage: day.muscleImage || null,

      preview: day.muscleImage ? getWorkoutTemplateDayImageUrl(day.muscleImage) : null,
    }));

    setDays(loadedDays);
    setExpandedDays([]);
  };

  const addDay = () => {
    setDays([
      ...days,
      {
        id: null,
        name: `Día ${days.length + 1}`,
        muscles: [],
        exercises: [],
        image: null,
        deleteImage: false,
        sourceMuscleImage: null,
        preview: null,
      },
    ]);
  };

  const removeDay = (index) => {
    const updated = [...days];
    updated.splice(index, 1);

    setDays(updated);
  };

  const moveDay = (index, direction) => {
    const updated = [...days];

    const newIndex = index + direction;

    if (newIndex < 0 || newIndex >= updated.length) return;

    [updated[index], updated[newIndex]] = [updated[newIndex], updated[index]];

    setDays(updated);
  };

  const updateDayField = (index, field, value) => {
    const updated = [...days];
    updated[index][field] = value;

    setDays(updated);
  };

  const removeExerciseFromDay = (dayIndex, exIndex) => {
    const updated = [...days];

    updated[dayIndex].exercises.splice(exIndex, 1);

    updated[dayIndex].exercises = updated[dayIndex].exercises.map((ex, i) => ({
      ...ex,
      order: i + 1,
    }));

    updated[dayIndex].muscles = calculateDayMuscles(updated[dayIndex].exercises);

    setDays(updated);
  };

  const moveExercise = (dayIndex, exIndex, direction) => {
    const updated = [...days];

    const exercises = updated[dayIndex].exercises;

    const newIndex = exIndex + direction;

    if (newIndex < 0 || newIndex >= exercises.length) return;

    [exercises[exIndex], exercises[newIndex]] = [exercises[newIndex], exercises[exIndex]];

    exercises.forEach((ex, i) => (ex.order = i + 1));

    updated[dayIndex].muscles = calculateDayMuscles(updated[dayIndex].exercises);

    setDays(updated);
  };

  const duplicateDay = (index) => {
    const dayToCopy = days[index];

    const newDay = {
      id: null,
      name: dayToCopy.name + " copia",
      muscles: [...dayToCopy.muscles],
      exercises: dayToCopy.exercises.map((ex) => ({ ...ex })),
      image: null,
      deleteImage: false,
      sourceMuscleImage: null,
      preview: null,
    };

    const updated = [...days];
    updated.splice(index + 1, 0, newDay);

    setDays(updated);
  };

  const handleSubmit = async (update) => {
    if (!validateTemplate()) return;

    try {
      const templateData = {
        name,
        description,
        type: templateType,
        superserie,
        days: days.map((day, index) => ({
          id: update ? day.id || null : null,
          name: day.name,
          dayOrder: index + 1,
          muscleImage: day.deleteImage || day.image ? null : day.sourceMuscleImage || null,
          muscles: templateType === "FIXED" ? calculateDayMuscles(day.exercises) : sortMuscles(day.muscles),
          exercises:
            templateType === "FIXED"
              ? day.exercises.map((ex, i) => ({
                  exerciseId: ex.exerciseId,
                  order: i + 1,
                }))
              : [],
        })),
      };

      let templateId;

      if (update) {
        await updateWorkoutTemplate(selectedTemplateId, templateData);
        templateId = selectedTemplateId;

        showMessage("Template actualizado correctamente", "success");
      } else {
        const res = await createWorkoutTemplate(templateData);
        templateId = res.id;

        showMessage("Template creado correctamente", "success");
      }

      // Obtener template
      const fullTemplate = await getWorkoutTemplateById(templateId);

      // Subir imágenes
      for (let i = 0; i < fullTemplate.days.length; i++) {
        const backendDay = fullTemplate.days[i];
        const frontDay = days[i];

        if (frontDay.image) {
          await uploadWorkoutTemplateDayImage(backendDay.id, frontDay.image);
        }
      }

      resetForm();
      loadTemplates();

      requestAnimationFrame(() => {
        nameInputRef.current?.focus();
      });
    } catch (e) {
      showMessage(e.message, "error");
    }
  };

  const handleDelete = async () => {
    if (!selectedTemplateId) return;

    try {
      await deleteWorkoutTemplate(selectedTemplateId);

      showMessage("Template eliminado", "success");

      resetForm();
      loadTemplates();
    } catch (e) {
      showMessage(e.message, "error");
    }
  };

  return (
    <Box
      sx={{
        position: "relative",
        minHeight: "100vh",
        overflow: "hidden",
      }}
    >
      {/* BACKGROUND */}

      <Box
        sx={{
          position: "absolute",
          inset: 0,
          backgroundImage: `url(${backgroundImg})`,
          backgroundRepeat: "no-repeat",
          backgroundPosition: "center",
          backgroundSize: "contain",

          "@media (min-aspect-ratio: 16/9)": {
            backgroundSize: "90%",
          },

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
      <Container maxWidth="md" sx={{ mt: 4, mb: 6, position: "relative", zIndex: 2 }}>
        <Paper sx={{ p: 4 }}>
          <Box
            sx={{
              position: "relative",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              mb: 2,
            }}
          >
            {/* Flecha a la izquierda */}
            <Box sx={{ position: "absolute", left: 0 }}>
              <BackButton to="/admin" sx={{ color: "black" }} />
            </Box>

            {/* Título centrado REAL */}
            <Typography variant="h4" sx={{ transform: "translateY(-2px)" }}>
              Plantillas
            </Typography>
          </Box>

          <Stack spacing={3}>
            <TextField
              select
              label="Seleccionar plantilla"
              value={selectedTemplateId}
              onChange={(e) => {
                const id = e.target.value;
                setExpandedDays([]);
                requestAnimationFrame(async () => {
                  setSelectedTemplateId(id);
                  await loadTemplateData(id);
                });
              }}
            >
              <MenuItem value="">Nueva plantilla</MenuItem>

              {templates.map((t) => (
                <MenuItem key={t.id} value={t.id}>
                  {t.name}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              label="Nombre de la plantilla"
              value={name}
              inputRef={nameInputRef}
              onChange={(e) => setName(e.target.value)}
            />

            <TextField
              label="Descripción"
              multiline
              minRows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />

            <Stack direction="row" spacing={2} alignItems="center">
              <TextField
                select
                fullWidth
                label="Tipo de ejercicios"
                value={templateType}
                disabled={superserie}
                onChange={(e) => {
                  const newType = e.target.value;

                  setTemplateType(newType);

                  setDays((prevDays) =>
                    prevDays.map((day) => ({
                      ...day,
                      exercises: [],
                      muscles: [],
                    })),
                  );
                }}
              >
                <MenuItem value="FIXED">Ejercicios fijos</MenuItem>
                <MenuItem value="FREE">Ejercicios libres</MenuItem>
              </TextField>

              <FormControlLabel
                control={
                  <Checkbox
                    checked={superserie}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setSuperserie(checked);

                      if (checked) {
                        setTemplateType("FIXED");
                      }
                    }}
                  />
                }
                label="Superserie"
                sx={{ whiteSpace: "nowrap" }}
              />
            </Stack>

            {days.map((day, dayIndex) => (
              <Accordion
                key={dayIndex}
                expanded={expandedDays.includes(dayIndex)}
                onChange={(event, isExpanded) => {
                  if (isExpanded) {
                    setExpandedDays([...expandedDays, dayIndex]);
                  } else {
                    setExpandedDays(expandedDays.filter((i) => i !== dayIndex));
                  }
                }}
              >
                <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                  <Typography>
                    Día {dayIndex + 1} - {day.name}
                  </Typography>
                </AccordionSummary>

                <AccordionDetails>
                  <Stack spacing={2}>
                    <Stack direction="row" justifyContent="space-between">
                      <Typography variant="h6">Configuración del día</Typography>

                      <Stack direction="row">
                        <IconButton onClick={() => moveDay(dayIndex, -1)}>
                          <ArrowUpwardIcon />
                        </IconButton>

                        <IconButton onClick={() => moveDay(dayIndex, 1)}>
                          <ArrowDownwardIcon />
                        </IconButton>

                        <IconButton onClick={() => duplicateDay(dayIndex)}>
                          <FileCopyIcon />
                        </IconButton>

                        <IconButton onClick={() => removeDay(dayIndex)}>
                          <DeleteIcon color="error" />
                        </IconButton>
                      </Stack>
                    </Stack>

                    <TextField
                      label="Nombre del día"
                      value={day.name}
                      onChange={(e) => updateDayField(dayIndex, "name", e.target.value)}
                    />

                    <Box
                      sx={{
                        minHeight: "24px",
                        display: "flex",
                        alignItems: "center",
                      }}
                    >
                      <MuscleChips muscles={sortMuscles(day.muscles)} />
                    </Box>

                    <FileUploadField
                      label="Imagen del día"
                      accept="image/*"
                      setFile={(file) => {
                        const updated = [...days];
                        updated[dayIndex].image = file;
                        setDays(updated);
                      }}
                      preview={day.preview}
                      setPreview={(preview) => {
                        const updated = [...days];
                        updated[dayIndex].preview = preview;
                        setDays(updated);
                      }}
                      existingUrl={day.preview && !day.preview.startsWith("blob:") ? day.preview : null}
                      deleteFlag={day.deleteImage}
                      setDeleteFlag={(value) => {
                        const updated = [...days];
                        updated[dayIndex].deleteImage = value;

                        if (value) {
                          updated[dayIndex].image = null;
                        }

                        setDays(updated);
                      }}
                      renderPreview={(src) => (
                        <img
                          src={src}
                          style={{
                            maxWidth: "300px",
                            borderRadius: "8px",
                          }}
                        />
                      )}
                    />

                    {templateType === "FIXED" ? (
                      <Button
                        variant="contained"
                        color="primary"
                        onClick={() => {
                          setSelectedDayIndex(dayIndex);
                          setExerciseModalOpen(true);
                        }}
                      >
                        Seleccionar ejercicios
                      </Button>
                    ) : (
                      <TextField
                        select
                        fullWidth
                        label="Músculos del día"
                        value={day.muscles || []}
                        onChange={(e) => updateDayField(dayIndex, "muscles", e.target.value)}
                        SelectProps={{
                          multiple: true,
                          renderValue: (selected) =>
                            sortMuscles(selected)
                              .map((muscle) => muscleLabels[muscle] || muscle)
                              .join(", "),
                        }}
                      >
                        {Object.entries(muscleLabels).map(([value, label]) => (
                          <MenuItem key={value} value={value}>
                            <Checkbox checked={(day.muscles || []).includes(value)} />
                            <ListItemText primary={label} />
                          </MenuItem>
                        ))}
                      </TextField>
                    )}

                    {templateType === "FIXED" && (
                      <>
                        <Divider />

                        <SortableList
                          items={day.exercises}
                          getId={(item) => `${item.exerciseId}-${item.order}`}
                          setItems={(newItems) => {
                            const updated = [...days];

                            updated[dayIndex].exercises = newItems.map((ex, i) => ({
                              ...ex,
                              order: i + 1,
                            }));

                            updated[dayIndex].muscles = calculateDayMuscles(updated[dayIndex].exercises);

                            setDays(updated);
                          }}
                        >
                          {day.exercises.map((ex, i) => (
                            <SortableItem key={`${ex.exerciseId}-${ex.order}`} id={`${ex.exerciseId}-${ex.order}`}>
                              <Card>
                                <CardContent>
                                  <Stack
                                    direction="row"
                                    alignItems="center"
                                    justifyContent="space-between"
                                    sx={{ width: "100%" }}
                                  >
                                    {/* IZQUIERDA */}
                                    <Stack direction="row" spacing={2} alignItems="center">
                                      <Typography sx={{ width: 220 }}>
                                        {i + 1}. {ex.exerciseName}
                                      </Typography>

                                      <IconButton onClick={() => removeExerciseFromDay(dayIndex, i)}>
                                        <DeleteIcon color="error" />
                                      </IconButton>
                                    </Stack>

                                    {/* DERECHA (HANDLE) */}
                                    <Box
                                      sx={{
                                        display: "grid",
                                        gridTemplateColumns: "repeat(2, 8px)",
                                        gap: "5px",
                                        p: 0.5,
                                        cursor: "grab",
                                        mr: 1.5,
                                        "&:active": { cursor: "grabbing" },
                                      }}
                                    >
                                      {[...Array(6)].map((_, idx) => (
                                        <Box
                                          key={idx}
                                          sx={{
                                            width: 6,
                                            height: 6,
                                            backgroundColor: "#888",
                                            borderRadius: "50%",
                                          }}
                                        />
                                      ))}
                                    </Box>
                                  </Stack>
                                </CardContent>
                              </Card>
                            </SortableItem>
                          ))}
                        </SortableList>
                      </>
                    )}
                  </Stack>
                </AccordionDetails>
              </Accordion>
            ))}

            <Button variant="contained" color="success" onClick={addDay} disabled={days.length >= 7}>
              Agregar día
            </Button>

            <Stack direction="row" spacing={2}>
              {selectedTemplateId && (
                <>
                  <Button variant="contained" color="error" onClick={() => setConfirmDeleteOpen(true)}>
                    Eliminar Plantilla
                  </Button>

                  <Button variant="contained" color="primary" onClick={() => handleSubmit(true)}>
                    Actualizar Plantilla
                  </Button>
                </>
              )}

              <Button variant="contained" color="success" onClick={() => handleSubmit(false)}>
                Crear Plantilla
              </Button>
            </Stack>
          </Stack>
        </Paper>

        {/* MODAL DE CONFIRMACIÓN DE ELIMINACIÓN */}
        <ConfirmDialog
          open={confirmDeleteOpen}
          onClose={() => setConfirmDeleteOpen(false)}
          onConfirm={async () => {
            await handleDelete();
            setConfirmDeleteOpen(false);
          }}
          title="Eliminar plantilla"
          message="¿Estás seguro de que deseas eliminar esta plantilla?"
          confirmText="Eliminar"
          confirmColor="error"
        />

        {/* MODAL SELECCIÓN DE EJERCICIOS */}
        <ExerciseSelectionModal
          open={exerciseModalOpen}
          onClose={() => setExerciseModalOpen(false)}
          exercises={exercises}
          initialSelected={
            selectedDayIndex !== null
              ? days[selectedDayIndex]?.exercises
                  .map((e) => exercises.find((ex) => ex.id === e.exerciseId))
                  .filter(Boolean)
              : []
          }
          onConfirm={(selectedExercises) => {
            if (selectedDayIndex === null) return;

            const updated = [...days];

            updated[selectedDayIndex].exercises = selectedExercises.map((ex, index) => ({
              exerciseId: ex.id,
              exerciseName: ex.name,
              order: index + 1,
            }));

            updated[selectedDayIndex].muscles = calculateDayMuscles(updated[selectedDayIndex].exercises);

            setDays(updated);
          }}
        />
        <AppSnackbar message={message} type={messageType} onClose={clearMessage} />
      </Container>
    </Box>
  );
}
