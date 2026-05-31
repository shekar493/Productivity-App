export type ID = string;

export interface DSAEntry {
  id: ID;
  date: string; // YYYY-MM-DD
  platform: "Leetcode" | "GFG" | "Codeforces" | "HackerRank" | "Custom";
  questionName: string;
  questionLink?: string;
  difficulty: "Easy" | "Medium" | "Hard";
  topic: string;
  pattern: string;
  timeTaken: number; // minutes
  solvedStatus: "Solved Alone" | "Solved With Hint" | "Editorial Needed" | "Could Not Solve";
  confidence: number; // 1-10
  learned?: string;
  keyObservation?: string;
  importantTrick?: string;
  commonMistake?: string;
  edgeCases?: string;
  interviewRelevance?: string;
  research?: string;
  articles?: string;
  videos?: string;
  newConcepts?: string;
  revisionCount: number;
  lastRevisionDate?: string;
  revisionNotes?: string;
}

export type CommActivity = "Speaking" | "Reading" | "Writing" | "Listening";

export interface CommEntry {
  id: ID;
  date: string;
  activity: CommActivity;
  minutes: number;
  videoTitle?: string;
  videoUrl?: string;
  creator?: string;
  summary?: string;
  learned?: string;
  principle?: string;
  technique?: string;
  pronunciation?: string;
  topicSpoken?: string;
  selfRating?: number;
  recordingLink?: string;
  writingTopic?: string;
  wordCount?: number;
  mistakes?: string;
  corrections?: string;
}

export interface VocabEntry {
  id: ID;
  date: string;
  word: string;
  meaning: string;
  example?: string;
  synonym?: string;
  antonym?: string;
  revised: boolean;
}

export interface WeeklyReflection {
  id: ID;
  weekStart: string;
  improved?: string;
  challenge?: string;
  habits?: string;
  needsWork?: string;
}

export type WorkoutType = "Push" | "Pull" | "Legs" | "Upper" | "Lower" | "Full Body" | "Cardio";
export const MUSCLES = [
  "Chest","Back","Shoulders","Biceps","Triceps","Forearms","Abs","Quads","Hamstrings","Glutes","Calves",
] as const;
export type Muscle = (typeof MUSCLES)[number];

export interface ExerciseSet { weight: number; reps: number; }
export interface Exercise { name: string; sets: ExerciseSet[]; }

export interface WorkoutEntry {
  id: ID;
  date: string;
  duration: number; // minutes
  type: WorkoutType;
  muscles: Muscle[];
  exercises: Exercise[];
  notes?: string;
}

export interface BodyMetric {
  id: ID;
  date: string;
  weight?: number;
  chest?: number;
  waist?: number;
  arms?: number;
  thighs?: number;
  bodyFat?: number;
  calories?: number;
  protein?: number;
  water?: number;
  sleepHours?: number;
  energy?: number;
  stress?: number;
  photoFront?: string;
  photoSide?: string;
  photoBack?: string;
}

export interface JournalEntry {
  id: ID;
  date: string;
  wins?: string;
  learned?: string;
  mistake?: string;
  improve?: string;
  distraction?: string;
  energy: number;
  mood: number;
  productivity: number;
}

export type GoalScope = "Daily" | "Weekly" | "Monthly" | "Yearly";
export interface Goal {
  id: ID;
  scope: GoalScope;
  title: string;
  priority: "Low" | "Medium" | "High";
  progress: number; // 0-100
  deadline?: string;
  notes?: string;
  createdAt: string;
  done: boolean;
}

export interface HabitDay {
  date: string;
  dsa: boolean;
  communication: boolean;
  gym: boolean;
  reading: boolean;
  sleep: boolean;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  unlockedAt?: string;
}
