import { apiRequest } from "./apiClient";

const API_URL = "/api/workouts";

export async function getWorkoutById(id) {
  return apiRequest(`${API_URL}/full/${id}`);
}

export async function createWorkout(workoutData) {
  return apiRequest(`${API_URL}/full`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(workoutData),
  });
}

export async function updateWorkout(id, workoutData) {
  return apiRequest(`${API_URL}/full/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(workoutData),
  });
}

export async function deleteWorkout(id) {
  await apiRequest(`${API_URL}/full/${id}`, {
    method: "DELETE",
  });
}

export async function syncWorkoutWeights(userId, exerciseIds) {
  const params = new URLSearchParams();

  params.append("userId", userId);

  exerciseIds.forEach((id) => {
    params.append("exerciseIds", id);
  });

  return apiRequest(`${API_URL}/sync-weights?${params.toString()}`);
}

export async function hasInProgressDays(userId) {
  return apiRequest(`${API_URL}/users/${userId}/has-in-progress-days`);
}
