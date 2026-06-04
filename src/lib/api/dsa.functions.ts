import type { DSAEntry } from "@/lib/types";

const API_BASE = "https://productivity-backend-purx.onrender.com";

interface DSAApiPayload {
  problem_date: string;
  platform: string;
  question_name: string;
  question_link?: string;
  difficulty: string;
  topic: string;
  pattern: string;
  time_taken: number;
  solved_status: string;
  confidence: number;
  learned?: string;
  key_observation?: string;
  important_trick?: string;
  common_mistake?: string;
  edge_cases?: string;
  interview_relevance?: string;
  articles?: string;
  videos?: string;
}

// Convert camelCase DSAEntry to snake_case API payload
function entryToPayload(entry: Omit<DSAEntry, "id">): DSAApiPayload {
  return {
    problem_date: entry.date,
    platform: entry.platform,
    question_name: entry.questionName,
    question_link: entry.questionLink,
    difficulty: entry.difficulty,
    topic: entry.topic,
    pattern: entry.pattern,
    time_taken: entry.timeTaken,
    solved_status: entry.solvedStatus,
    confidence: entry.confidence,
    learned: entry.learned,
    key_observation: entry.keyObservation,
    important_trick: entry.importantTrick,
    common_mistake: entry.commonMistake,
    edge_cases: entry.edgeCases,
    interview_relevance: entry.interviewRelevance,
    articles: entry.articles,
    videos: entry.videos,
  };
}

// Convert API response to camelCase DSAEntry
function payloadToEntry(data: any): DSAEntry {
  return {
    id: data.id,
    date: data.problem_date,
    platform: data.platform,
    questionName: data.question_name,
    questionLink: data.question_link,
    difficulty: data.difficulty,
    topic: data.topic,
    pattern: data.pattern,
    timeTaken: data.time_taken,
    solvedStatus: data.solved_status,
    confidence: data.confidence,
    learned: data.learned,
    keyObservation: data.key_observation,
    importantTrick: data.important_trick,
    commonMistake: data.common_mistake,
    edgeCases: data.edge_cases,
    interviewRelevance: data.interview_relevance,
    articles: data.articles,
    videos: data.videos,
    revisionCount: data.revision_count || 0,
    lastRevisionDate: data.last_revision_date,
  };
}

export async function fetchDSAProblems(): Promise<DSAEntry[]> {
  try {
    const response = await fetch(`${API_BASE}/dsa`, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
    });
    if (!response.ok) throw new Error("Failed to fetch DSA problems");
    const data = await response.json();
    return Array.isArray(data) ? data.map(payloadToEntry) : [];
  } catch (error) {
    console.error("Error fetching DSA problems:", error);
    throw error;
  }
}

export async function createDSAProblem(entry: Omit<DSAEntry, "id">): Promise<DSAEntry> {
  try {
    const payload = entryToPayload(entry);
    const response = await fetch(`${API_BASE}/dsa`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) throw new Error("Failed to create DSA problem");
    const data = await response.json();
    return payloadToEntry(data);
  } catch (error) {
    console.error("Error creating DSA problem:", error);
    throw error;
  }
}

export async function deleteDSAProblem(id: string): Promise<void> {
  try {
    const response = await fetch(`${API_BASE}/dsa/${id}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
    });
    if (!response.ok) throw new Error("Failed to delete DSA problem");
  } catch (error) {
    console.error("Error deleting DSA problem:", error);
    throw error;
  }
}

export async function reviseDSAProblem(id: string): Promise<DSAEntry> {
  try {
    const response = await fetch(`${API_BASE}/dsa/${id}/revise`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    });
    if (!response.ok) throw new Error("Failed to revise DSA problem");
    const data = await response.json();
    return payloadToEntry(data);
  } catch (error) {
    console.error("Error revising DSA problem:", error);
    throw error;
  }
}
