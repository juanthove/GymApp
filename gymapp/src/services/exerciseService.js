//Funciones sobre ejercicios
import { apiRequest, buildAuthorizedAssetUrl } from "./apiClient";

export async function getExercises() {
  return apiRequest("/api/exercises");
}

export async function getExerciseById(id) {
  return apiRequest(`/api/exercises/${id}`);
}

// Crear ejercicio
export async function createExercise(exercise) {
  const formData = new FormData();

  const exerciseData = {
    name: exercise.name,
    description: exercise.description,
    muscle: exercise.muscle,
    type: exercise.type,
    mode: exercise.mode || null,
    bodyWeightFactor: exercise.bodyWeightFactor ?? 0.0,
  };

  formData.append(
    "exercise",
    new Blob([JSON.stringify(exerciseData)], {
      type: "application/json",
    }),
  );

  if (exercise.image) {
    formData.append("image", exercise.image);
  }

  if (exercise.video) {
    formData.append("video", exercise.video);
  }

  if (exercise.icon) {
    formData.append("icon", exercise.icon);
  }

  return apiRequest("/api/exercises", {
    method: "POST",
    body: formData,
  });
}

// Actualizar ejercicio
export async function updateExercise(id, exercise) {
  const formData = new FormData();

  const exerciseData = {
    name: exercise.name,
    description: exercise.description,
    muscle: exercise.muscle,
    type: exercise.type,
    mode: exercise.mode || null,
    bodyWeightFactor: exercise.bodyWeightFactor ?? 0.0,
  };

  formData.append(
    "exercise",
    new Blob([JSON.stringify(exerciseData)], {
      type: "application/json",
    }),
  );

  if (exercise.image) {
    formData.append("image", exercise.image);
  }

  if (exercise.video) {
    formData.append("video", exercise.video);
  }

  if (exercise.icon) {
    formData.append("icon", exercise.icon);
  }

  formData.append("deleteImage", exercise.deleteImage ?? false);
  formData.append("deleteVideo", exercise.deleteVideo ?? false);
  formData.append("deleteIcon", exercise.deleteIcon ?? false);

  return apiRequest(`/api/exercises/${id}`, {
    method: "PUT",
    body: formData,
  });
}

export async function deleteExercise(id) {
  await apiRequest(`/api/exercises/${id}`, {
    method: "DELETE",
  });
}

//Obtener URL de la imagen de un ejercicio
export function getExerciseImageUrl(filename) {
  if (!filename) return null;
  return buildAuthorizedAssetUrl(`/api/exercises/image/${filename}`);
}

//Obtener URL del video de un ejercicio
export function getExerciseVideoUrl(filename) {
  if (!filename) return null;
  return buildAuthorizedAssetUrl(`/api/exercises/video/${filename}`);
}

//Obtener URL del icono de un ejercicio
export function getExerciseIconUrl(filename) {
  if (!filename) return null;
  return buildAuthorizedAssetUrl(`/api/exercises/icon/${filename}`);
}

// Obtener ejercicios ordenados
export async function getExercisesOrdered() {
  return apiRequest("/api/exercises/ordered");
}

// Actualizar orden de ejercicios
export async function updateExercisesOrder(exerciseIds) {
  return apiRequest("/api/exercises/order", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(exerciseIds),
  });
}
