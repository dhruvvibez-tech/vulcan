export enum MuscleGroup {
  CHEST = 'Chest',
  BACK = 'Back',
  LEGS = 'Legs',
  SHOULDERS = 'Shoulders',
  ARMS = 'Arms',
  CORE = 'Core',
  OTHER = 'Other'
}

export interface WorkoutLog {
  id?: string;
  userId: string;
  exerciseName: string;
  muscleGroup: MuscleGroup;
  weight: number;
  reps: number;
  sets: number;
  timestamp: any; // Firestore Timestamp
  oneRepMax: number;
  volume: number;
}

export interface BodyMetric {
  id?: string;
  userId: string;
  weight: number;
  timestamp: any;
}

export interface Split {
  id?: string;
  userId: string;
  name: string;
  exerciseNames: string[];
}

export interface RoutineExercise {
  name: string;
  muscleGroup: MuscleGroup;
  defaultWeight: number;
  defaultReps: number;
  defaultSets: number;
}

export interface Routine {
  id?: string;
  userId: string;
  name: string;
  exercises: RoutineExercise[];
}

export interface PersonalBest {
  exerciseName: string;
  maxWeight: number;
  maxVolume: number;
}

export interface NutritionLog {
  id?: string;
  userId: string;
  foodName: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  description?: string;
  timestamp: any;
}
