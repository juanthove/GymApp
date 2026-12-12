export const muscleLabels = {
  CHEST: "Pectorales",
  BACK: "Dorsales",
  SHOULDERS: "Hombros",
  TRAPS: "Trapecios",
  BICEPS: "Bíceps",
  TRICEPS: "Tríceps",
  FOREARMS: "Antebrazos",
  QUADRICEPS: "Cuádriceps",
  GLUTES: "Glúteos",
  HAMSTRINGS: "Femorales",
  ADDUCTORS: "Aductores",
  ABDUCTORS: "Abductores",
  CALVES: "Gemelos",
  ABDOMINALS: "Abdominales",
};

export const muscleColors = {
  CHEST: "#ef5350",
  BACK: "#42a5f5",
  SHOULDERS: "#ffb74d",
  TRAPS: "#78909c",
  BICEPS: "#66bb6a",
  TRICEPS: "#26a69a",
  FOREARMS: "#8d6e63",
  QUADRICEPS: "#7e57c2",
  GLUTES: "#ab47bc",
  HAMSTRINGS: "#5c6bc0",
  ADDUCTORS: "#8bc34a",
  ABDUCTORS: "#4db6ac",
  CALVES: "#29b6f6",
  ABDOMINALS: "#ec407a",
};

export const muscleGroups = {
  CHEST: "CHEST",
  BACK: "CHEST",
  ABDOMINALS: "CHEST",

  SHOULDERS: "ARM",
  TRAPS: "ARM",
  BICEPS: "ARM",
  TRICEPS: "ARM",
  FOREARMS: "ARM",

  QUADRICEPS: "LEG",
  GLUTES: "LEG",
  HAMSTRINGS: "LEG",
  ADDUCTORS: "LEG",
  ABDUCTORS: "LEG",
  CALVES: "LEG",
};

export const typeLabels = {
  PRIMARY: "Primario",
  SECONDARY: "Secundario",
  TERTIARY: "Terciario",
  ABDOMINAL: "Abdominal",
};

export const typeOrder = {
  PRIMARY: 1,
  SECONDARY: 2,
  TERTIARY: 3,
  ABDOMINAL: 4,
};

export const modeLabels = {
  COMMON: "Común",
  DUMBBEL: "Mancuernas",
  UNILATERAL: "Unilateral",
};

export const muscleOrder = Object.keys(muscleLabels);

export const sortMuscles = (muscles = []) =>
  [...muscles].sort((a, b) => muscleOrder.indexOf(a) - muscleOrder.indexOf(b));
