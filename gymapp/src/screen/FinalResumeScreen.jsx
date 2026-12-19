import { useEffect, useState } from "react";
import useRequireAuth from "../hooks/useRequireAuth";
import { useParams, useNavigate } from "react-router-dom";
import { useDarkMode } from "../context/DarkModeContext";

import { getUserById, getCurrentWorkout, logoutUser } from "../services/userService";

import backgroundImg from "../assets/gymproIcon.png";

import { getWorkoutById } from "../services/workoutService";

import { getWorkoutDaySummary, getWorkoutDayStatus } from "../services/workoutDayService";

import { Container, Typography, Stack, Button, Box, Skeleton } from "@mui/material";

import { keyframes } from "@mui/system";

import VolumeCard from "../components/VolumeCard";
import PrimaryButton from "../components/PrimaryButton";
import MuscleVolumeCard from "../components/MuscleVolumeCard";
import StatCard from "../components/StatCard";

export default function FinalResumeScreen() {
  useRequireAuth();
  const { userId, workoutDayId } = useParams();
  const navigate = useNavigate();
  const { darkMode } = useDarkMode();

  const [loading, setLoading] = useState(true);

  const [user, setUser] = useState(null);
  const [totalVolume, setTotalVolume] = useState(0);
  const [muscleVolume, setMuscleVolume] = useState([]);
  const [duration, setDuration] = useState(0);
  const [totalExercises, setTotalExercises] = useState(0);
  const [dayInProgress, setDayInProgress] = useState(false);

  useEffect(() => {
    loadData();
    checkDayInProgress();
  }, []);

  const loadData = async () => {
    try {
      const [u, summary] = await Promise.all([getUserById(userId), getWorkoutDaySummary(userId, workoutDayId)]);

      setUser(u);
      setTotalVolume(summary.totalVolume ?? 0);
      setMuscleVolume(summary.muscleVolumes ?? []);
      setDuration(summary.durationMinutes ?? 0);
      setTotalExercises(summary.totalExercises ?? 0);
    } catch (error) {
      console.error("Error al cargar el resumen del día:", error);
    } finally {
      setLoading(false);
    }
  };

  //ENTRADA (fade + scale)
  const fadeScale = keyframes`
    0% {
      opacity: 0;
      transform: scale(0.85);
    }
    60% {
      opacity: 1;
      transform: scale(1.05);
    }
    100% {
      transform: scale(1);
    }
  `;

  //GLOW SUAVE
  const glow = keyframes`
    0% {
      text-shadow: 0 0 4px rgba(255,255,255,0.2), 0 0 10px rgba(211,47,47,0.2);
    }
    100% {
      text-shadow: 0 0 8px rgba(255,255,255,0.4), 0 0 18px rgba(211,47,47,0.7);
    }
  `;

  const bounceIdle = keyframes`
    0%, 80%, 100% {
      transform: translateY(0);
    }
    85% {
      transform: translateY(-8px);
    }
    90% {
      transform: translateY(0);
    }
    95% {
      transform: translateY(-4px);
    }
  `;

  const formatDuration = (minutes) => {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;

    if (h > 0) return `${h}h ${m}m`;
    return `${m} min`;
  };

  const hasDayInProgress = async () => {
    try {
      const current = await getCurrentWorkout(userId);

      if (!current) return false;

      const workout = await getWorkoutById(current.id);

      const statuses = await Promise.all(workout.days.map((day) => getWorkoutDayStatus(day.id)));

      return statuses.includes("IN_PROGRESS");
    } catch (error) {
      console.error("Error al comprobar días en curso:", error);
      return false;
    }
  };

  const checkDayInProgress = async () => {
    setDayInProgress(await hasDayInProgress());
  };

  const handleLogout = async () => {
    if (await hasDayInProgress()) {
      alert("No podés cerrar sesión mientras hay un entrenamiento en curso");
      return;
    }

    logoutUser(userId);
    navigate("/home");
  };

  if (loading) {
    return (
      <Box
        sx={{
          position: "relative",
          minHeight: "100vh",
          backgroundColor: darkMode ? "#0f172a" : "#f5f5f5",
          overflow: "hidden",
        }}
      >
        {/* IMAGEN DE FONDO */}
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

        {/* SOMBREADO OSCURO */}
        <Box
          sx={{
            position: "absolute",
            inset: 0,
            backgroundColor: darkMode ? "rgba(15, 23, 42, 0.78)" : "rgba(44, 44, 44, 0.4)",
            backdropFilter: "blur(6px)",
            zIndex: 1,
          }}
        />

        {/* TRIÁNGULO ROJO */}
        <Box
          sx={{
            position: "absolute",
            top: 0,
            left: 0,
            width: "100%",
            height: "50vh",
            background: "linear-gradient(135deg, #e02020 0%, #f13838 25%, #f55182 80%)",
            clipPath: "polygon(0 0, 100% 0, 100% 40%, 50% 50%, 0 40%)",
            zIndex: 2,
          }}
        />

        {/* CONTENIDO */}
        <Container
          maxWidth="md"
          sx={{
            position: "relative",
            zIndex: 3,
            mt: 6,
          }}
        >
          <Stack spacing={5} textAlign="center" alignItems="center" sx={{ pb: 15 }}>
            {/* MENSAJE */}
            <Box sx={{ width: "100%", textAlign: "center" }}>
              <Skeleton
                variant="text"
                width="75%"
                height={55}
                sx={{
                  bgcolor: "rgba(255,255,255,0.25)",
                  mx: "auto",
                }}
              />

              <Skeleton
                variant="text"
                width="45%"
                height={50}
                sx={{
                  bgcolor: "rgba(255,255,255,0.2)",
                  mx: "auto",
                }}
              />

              <Box
                sx={{
                  height: "1px",
                  width: "90%",
                  mx: "auto",
                  backgroundColor: "rgba(255,255,255,0.35)",
                  mt: 2,
                }}
              />
            </Box>

            {/* VOLUMEN TOTAL */}
            <Box
              sx={{
                width: "100%",
                maxWidth: 520,
                height: 138,
                p: 3,
                borderRadius: 3,
                backgroundColor: "rgba(255,255,255,0.92)",
                boxShadow: "0 5px 15px rgba(0,0,0,0.2)",
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                alignItems: "center",
              }}
            >
              <Skeleton variant="text" width="65%" height={32} sx={{ bgcolor: "rgba(0,0,0,0.12)" }} />

              <Skeleton variant="text" width="45%" height={65} sx={{ bgcolor: "rgba(0,0,0,0.16)" }} />
            </Box>

            {/* ESTADÍSTICAS */}
            <Stack direction="row" spacing={2} width="100%" maxWidth={520}>
              {[1, 2].map((item) => (
                <Box
                  key={item}
                  sx={{
                    flex: 1,
                    height: 114,
                    p: 2,
                    borderRadius: 3,
                    backgroundColor: "rgba(255,255,255,0.92)",
                    boxShadow: "0 5px 15px rgba(0,0,0,0.2)",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "center",
                    alignItems: "center",
                  }}
                >
                  <Skeleton variant="text" width="85%" height={30} sx={{ bgcolor: "rgba(0,0,0,0.12)" }} />

                  <Skeleton variant="text" width="60%" height={55} sx={{ bgcolor: "rgba(0,0,0,0.16)" }} />
                </Box>
              ))}
            </Stack>

            {/* TÍTULO VOLUMEN POR MÚSCULO */}
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                width: "100%",
                my: 2,
              }}
            >
              <Box
                sx={{
                  flex: 1,
                  height: "1px",
                  backgroundColor: "rgba(255,255,255,0.6)",
                }}
              />

              <Skeleton
                variant="text"
                width="55%"
                height={40}
                sx={{
                  mx: 2,
                  bgcolor: "rgba(255,255,255,0.2)",
                }}
              />

              <Box
                sx={{
                  flex: 1,
                  height: "1px",
                  backgroundColor: "rgba(255,255,255,0.6)",
                }}
              />
            </Box>

            {/* TARJETAS DE MÚSCULOS */}
            <Box
              sx={{
                display: "flex",
                flexWrap: "wrap",
                gap: 2,
                justifyContent: "center",
                width: "100%",
              }}
            >
              {[1, 2].map((item) => (
                <Box
                  key={item}
                  sx={{
                    width: {
                      xs: "calc(50% - 8px)",
                      md: "calc(50% - 8px)",
                    },
                    minWidth: { xs: 140, md: 260 },
                    height: 168,
                    p: 2,
                    borderRadius: 3,
                    backgroundColor: "rgba(255,255,255,0.75)",
                    border: "2px solid rgba(255,255,255,0.6)",
                    boxShadow: "0 5px 15px rgba(0,0,0,0.2)",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  {/* Nombre del músculo */}
                  <Skeleton variant="text" width="80%" height={30} sx={{ bgcolor: "rgba(0,0,0,0.14)" }} />

                  {/* Imagen del músculo */}
                  <Skeleton
                    variant="rounded"
                    width={75}
                    height={65}
                    sx={{
                      bgcolor: "rgba(0,0,0,0.12)",
                      borderRadius: 2,
                    }}
                  />

                  {/* Volumen */}
                  <Skeleton variant="text" width="55%" height={30} sx={{ bgcolor: "rgba(0,0,0,0.16)" }} />
                </Box>
              ))}
            </Box>
          </Stack>
        </Container>

        {/* BOTONES INFERIORES */}
        <Box
          sx={{
            position: "fixed",
            bottom: 20,
            left: 0,
            right: 0,
            width: "100%",
            display: "flex",
            justifyContent: "center",
            zIndex: 10,
            pb: 2,
            gap: 4,
          }}
        >
          <Skeleton
            variant="rounded"
            width={105}
            height={48}
            sx={{
              bgcolor: "rgba(255,255,255,0.3)",
              borderRadius: 5,
            }}
          />

          <Skeleton
            variant="rounded"
            width={130}
            height={48}
            sx={{
              bgcolor: "rgba(255,255,255,0.3)",
              borderRadius: 5,
            }}
          />
        </Box>
      </Box>
    );
  }

  if (!user) return null;

  return (
    <Box
      sx={{
        position: "relative",
        minHeight: "100vh",
        backgroundColor: darkMode ? "#0f172a" : "#f5f5f5",
        overflow: "hidden",
      }}
    >
      {/* IMAGEN DE FONDO */}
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

      {/* SOMBREADO OSCURO */}
      <Box
        sx={{
          position: "absolute",
          inset: 0,
          backgroundColor: darkMode ? "rgba(15, 23, 42, 0.78)" : "rgba(44, 44, 44, 0.4)",
          backdropFilter: "blur(6px)",
          zIndex: 1,
        }}
      />

      {/* TRIANGULO ROJO */}
      <Box
        sx={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: "50vh",
          background: `linear-gradient(135deg, #e02020 0%, #f13838 25%, #f55182 80%)`,
          clipPath: "polygon(0 0, 100% 0, 100% 40%, 50% 50%, 0 40%)",
          zIndex: 2,
        }}
      />

      {/* CONTENIDO */}
      <Container
        maxWidth="md"
        sx={{
          position: "relative",
          zIndex: 3,
          mt: 6,
        }}
      >
        <Stack spacing={5} textAlign="center" alignItems="center" sx={{ pb: 15 }}>
          {/* MENSAJE */}
          <Box sx={{ textAlign: "center", display: "inline-block" }}>
            <Typography
              variant="h3"
              sx={{
                fontWeight: 800,
                color: "#fff",
                textShadow: "0 4px 12px rgba(0,0,0,0.35)",
                mt: { xs: -2 },
              }}
            >
              <Box
                component="span"
                sx={{
                  display: "inline-block",
                  mr: 1,
                  animation: `${bounceIdle} 2.5s ease-in-out infinite`,
                }}
              >
                🎉
              </Box>
              Felicitaciones{" "}
              <Box
                component="span"
                sx={{
                  fontWeight: 900,
                  background: "linear-gradient(90deg, #ffd54f, #ffd36c)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  textShadow: "0 4px 12px rgba(0, 0, 0, 0.06)",
                  animation: `
                  ${fadeScale} 0.6s ease-out,
                  ${glow} 2s ease-in-out 0.6s infinite alternate
                `,
                }}
              >
                {user.name}
              </Box>
            </Typography>

            <Box
              sx={{
                height: "1px",
                width: "90%",
                mx: "auto",
                backgroundColor: "#ddd",
                mb: { xs: 0, md: 2 },
                mt: { xs: 2, md: 3 },
              }}
            />
          </Box>

          {/* VOLUMEN TOTAL */}
          {muscleVolume.length === 0 ? (
            <Box sx={{ display: { xs: "none", md: "block" } }}></Box>
          ) : (
            <VolumeCard value={totalVolume} />
          )}

          {/* Estadisticas */}
          <Stack direction="row" spacing={2} width="100%" maxWidth={520}>
            <StatCard label="Duración" value={formatDuration(duration)} />
            {muscleVolume.length === 0 ? (
              <Box sx={{ display: { xs: "none" } }}></Box>
            ) : (
              <StatCard label="Ejercicios completados" value={totalExercises} />
            )}
          </Stack>

          {/* VOLUMEN POR MÚSCULO */}
          {muscleVolume.length === 0 ? (
            <>
              <Box sx={{ height: 60 }} />
              <Box
                sx={{
                  mt: 8,
                  px: 2,
                  py: 4,
                  borderRadius: 4,
                  background: "rgba(0,0,0,0.25)",
                  backdropFilter: "blur(8px)",
                  boxShadow: "0 8px 30px rgba(0,0,0,0.35)",
                  display: "inline-block",
                }}
              >
                <Typography
                  sx={{
                    fontSize: "2.5rem",
                    fontWeight: 800,
                    color: "#fff",
                    textAlign: "center",
                    textShadow: "0 6px 18px rgba(0,0,0,0.6)",
                    lineHeight: 1.3,
                  }}
                >
                  Registrá tus series para ver tus estadísticas
                </Typography>
              </Box>
            </>
          ) : (
            <Box
              sx={{
                width: {
                  xs: "100%",
                  md: "75%",
                },
              }}
            >
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  width: "100%",
                  my: 2,
                }}
              >
                <Box sx={{ flex: 1, height: "1px", backgroundColor: "rgba(255, 255, 255, 0.8)" }} />

                <Typography
                  sx={{
                    mx: 2,
                    fontWeight: 600,
                    fontSize: "1.8rem",
                    color: "white",
                    whiteSpace: "nowrap",
                  }}
                >
                  Volumen por músculo
                </Typography>

                <Box sx={{ flex: 1, height: "1px", backgroundColor: "rgba(255,255,255,0.8)" }} />
              </Box>

              <Box
                sx={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 2,
                  justifyContent: "center",
                }}
              >
                {muscleVolume.map((m) => (
                  <Box
                    key={m.muscle}
                    sx={{
                      width: "calc(50% - 8px)",
                      minWidth: "260px",
                    }}
                  >
                    <MuscleVolumeCard muscle={m.muscle} volume={m.volume} />
                  </Box>
                ))}
              </Box>
            </Box>
          )}

          {/* BOTÓN */}
          <Box
            sx={{
              position: "fixed",
              bottom: 20,
              left: 0,
              right: 0,
              width: "100%",
              display: "flex",
              justifyContent: "center",
              zIndex: 10,
              pb: 2,
              gap: 4,
            }}
          >
            <PrimaryButton
              label="Volver"
              to={`/workout/${userId}`}
              sx={{
                fontSize: "1.2rem",
              }}
            />

            <PrimaryButton
              label="Cerrar sesión"
              onClick={handleLogout}
              disabled={dayInProgress}
              sx={{
                fontSize: "1.2rem",
                px: 1.2,
                py: 0.2,
                background: "linear-gradient(145deg, #ff6b6b, #c62828)",
                opacity: 0.9,
              }}
            />
          </Box>
        </Stack>
      </Container>
    </Box>
  );
}
