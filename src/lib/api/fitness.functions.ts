import { uid } from "@/lib/storage";
import type { Exercise, WorkoutEntry, WorkoutType, Muscle } from "@/lib/types";

const API_BASE = "https://productivity-backend-purx.onrender.com";

interface WorkoutApiPayload {
  date: string;
  duration: number;
  type: string;
  muscles: Muscle[];
  notes?: string;
  exercises: {
    name: string;
    sets: { weight: number; reps: number }[];
  }[];
}

function entryToPayload(entry: Omit<WorkoutEntry, "id">): WorkoutApiPayload {
  return {
    date: entry.date,
    duration: entry.duration,
    type: entry.type,
    muscles: entry.muscles,
    notes: entry.notes,
    exercises: entry.exercises.map((exercise) => ({
      name: exercise.name,
      sets: exercise.sets.map((set) => ({ weight: set.weight, reps: set.reps })),
    })),
  };
}

function payloadToEntry(data: any): WorkoutEntry {
  return {
    id: data.id ?? uid(),
    date: data.date,
    duration: data.duration,
    type: data.type as WorkoutType,
    muscles: Array.isArray(data.muscles) ? data.muscles : [],
    notes: data.notes,
    exercises: Array.isArray(data.exercises) ? data.exercises.map((exercise: any) => ({
      name: exercise.name,
      sets: Array.isArray(exercise.sets) ? exercise.sets.map((set: any) => ({
        weight: set.weight ?? 0,
        reps: set.reps ?? 0,
      })) : [],
    })) : [],
  };
}

export async function fetchWorkouts(): Promise<WorkoutEntry[]> {
  const response = await fetch(`${API_BASE}/workout/`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
  });
  if (!response.ok) {
    throw new Error("Failed to fetch workouts");
  }
  const data = await response.json();
  return Array.isArray(data) ? data.map(payloadToEntry) : [];
}

export async function createWorkout(entry: Omit<WorkoutEntry, "id">): Promise<WorkoutEntry> {
  const response = await fetch(`${API_BASE}/workout/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(entryToPayload(entry)),
  });
  if (!response.ok) {
    throw new Error("Failed to create workout");
  }
  const data = await response.json();
  return payloadToEntry(data);
}

export async function deleteWorkout(id: string): Promise<void> {
  const response = await fetch(`${API_BASE}/workout/${id}`, {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
  });
  if (!response.ok) {
    throw new Error("Failed to delete workout");
  }
}
