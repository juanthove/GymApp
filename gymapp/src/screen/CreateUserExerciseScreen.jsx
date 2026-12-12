import { useState, useEffect, useRef } from "react";
import useRequireAuth from "../hooks/useRequireAuth";
import useSnackbar from "../hooks/useSnackbar";

import backgroundImg from "../assets/gymproIcon.png";

import { normalizeText } from "../utils/stringUtils";

import { getUsers } from "../services/userService";
import { getAllExercisesForUser, saveUserExercises } from "../services/userExerciseService";

import {
  Container,
  Paper,
  Typography,
  TextField,
  Box,
  Autocomplete,
  Stack,
  Card,
  CardContent,
  Button,
} from "@mui/material";

import BackButton from "../components/BackButton";
import AppSnackbar from "../components/AppSnackbar";

export default function CreateUserExerciseScreen() {
  useRequireAuth();

  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [userExercises, setUserExercises] = useState([]);

  const { message, messageType, showMessage, clearMessage } = useSnackbar();

  const weightRefs = useRef([]);
  const [missingWeightIds, setMissingWeightIds] = useState([]);

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      const data = await getUsers();
      setUsers(data);
    } catch (error) {
      showMessage("Error al cargar los usuarios", "error");
    }
  };

  const loadUserExercises = async (userId) => {
    try {
      const data = await getAllExercisesForUser(userId);
      setUserExercises(data);
    } catch (error) {
      console.error("Error al cargar los ejercicios:", error);
      showMessage("Error al cargar los ejercicios", "error");
    }
  };

  const handleUserChange = async (value) => {
    setSelectedUser(value);
    setUserExercises([]);
    setMissingWeightIds([]);
    weightRefs.current = [];

    if (value) {
      await loadUserExercises(value.id);
    }
  };

  const handleWeightChange = (exerciseId, weight) => {
    setUserExercises((prev) =>
      prev.map((exercise) => (exercise.id === exerciseId ? { ...exercise, weight } : exercise)),
    );

    if (weight !== "" && weight !== null && Number.isFinite(Number(weight))) {
      setMissingWeightIds((prev) => prev.filter((id) => id !== exerciseId));
    }
  };

  const handleSave = async () => {
    try {
      const exercisesToSave = userExercises
        .filter(
          (exercise) =>
            exercise.weight !== "" &&
            exercise.weight !== null &&
            exercise.weight !== undefined &&
            Number.isFinite(Number(exercise.weight)),
        )
        .map((exercise) => ({
          exerciseId: exercise.id,
          weight: Number(exercise.weight),
        }));

      if (exercisesToSave.length === 0) {
        showMessage("Ingresá el peso de al menos un ejercicio.", "warning");
        return;
      }

      await saveUserExercises(selectedUser.id, exercisesToSave);

      await loadUserExercises(selectedUser.id);

      setMissingWeightIds([]);

      showMessage("Cambios guardados correctamente", "success");
    } catch (error) {
      showMessage("Error al guardar los cambios", "error");
    }
  };

  // Comprueba si hay pesos faltantes
  const handleCheckWeights = () => {
    const missingExercises = userExercises
      .map((exercise, index) => ({
        ...exercise,
        order: index + 1,
      }))
      .filter(
        (exercise) =>
          exercise.weight === null ||
          exercise.weight === "" ||
          exercise.weight === undefined ||
          !Number.isFinite(Number(exercise.weight)),
      );

    setMissingWeightIds(missingExercises.map((exercise) => exercise.id));

    if (missingExercises.length === 0) {
      showMessage("No falta ningún peso", "success");
      return;
    }

    const maxNames = 3;

    const missingNames = missingExercises
      .slice(0, maxNames)
      .map((exercise) => `${exercise.order}. ${exercise.name}`)
      .join(", ");

    const remaining = missingExercises.length - maxNames;

    const message =
      remaining > 0 ? `Faltan pesos en: ${missingNames} y ${remaining} más.` : `Faltan pesos en: ${missingNames}.`;

    showMessage(message, "warning");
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
          {/* HEADER */}
          <Box
            sx={{
              position: "relative",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              mb: 3,
            }}
          >
            <Box sx={{ position: "absolute", left: 0 }}>
              <BackButton to="/admin" sx={{ color: "black" }} />
            </Box>

            <Typography variant="h4" sx={{ transform: "translateY(-2px)" }}>
              Pesos de Usuarios
            </Typography>
          </Box>

          <Stack spacing={3}>
            {/* SELECTOR DE USUARIO */}
            <Autocomplete
              autoHighlight
              options={users}
              getOptionLabel={(option) => `${option.name} ${option.surname}`}
              value={selectedUser}
              onChange={(_, value) => handleUserChange(value)}
              isOptionEqualToValue={(option, value) => option.id === value.id}
              filterOptions={(options, state) => {
                const search = normalizeText(state.inputValue);

                return options.filter((option) => {
                  const name = normalizeText(option.name);
                  const surname = normalizeText(option.surname);

                  return name.startsWith(search) || surname.startsWith(search);
                });
              }}
              renderInput={(params) => <TextField {...params} label="Seleccionar usuario" />}
            />

            {/* EJERCICIOS DEL USUARIO */}
            {selectedUser && (
              <Stack spacing={2}>
                <Typography variant="h6">Ejercicios</Typography>

                {userExercises.map((exercise, index) => (
                  <Card
                    key={exercise.id}
                    sx={{
                      border: missingWeightIds.includes(exercise.id) ? "2px solid #d32f2f" : "1px solid transparent",
                    }}
                  >
                    <CardContent>
                      <Stack direction="row" alignItems="center" spacing={2}>
                        <Typography
                          sx={{
                            fontWeight: 600,
                            minWidth: 25,
                          }}
                        >
                          {index + 1}.
                        </Typography>

                        <Typography
                          sx={{
                            flex: 1,
                            minWidth: 0,
                          }}
                        >
                          {exercise.name}
                        </Typography>

                        <TextField
                          inputRef={(el) => (weightRefs.current[index] = el)}
                          type="number"
                          label="Peso"
                          size="small"
                          value={exercise.weight ?? ""}
                          onChange={(e) => handleWeightChange(exercise.id, e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();

                              const nextInput = weightRefs.current[index + 1];

                              if (nextInput) {
                                nextInput.focus();
                                nextInput.select();
                              }
                            }
                          }}
                          sx={{ width: 110 }}
                          inputProps={{ min: 0, step: "any" }}
                        />
                      </Stack>
                    </CardContent>
                  </Card>
                ))}
              </Stack>
            )}
          </Stack>

          {/* BOTONES */}
          {selectedUser && (
            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                gap: 2,
                mt: 3,
              }}
            >
              <Button variant="outlined" onClick={handleCheckWeights}>
                Comprobar pesos
              </Button>

              <Button variant="contained" color="success" onClick={handleSave}>
                Guardar pesos
              </Button>
            </Box>
          )}
        </Paper>

        <AppSnackbar message={message} type={messageType} onClose={clearMessage} />
      </Container>
    </Box>
  );
}
