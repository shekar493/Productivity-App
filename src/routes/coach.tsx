import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { readAll } from "@/lib/storage";
import type { DSAEntry, CommEntry, WorkoutEntry, JournalEntry, HabitDay, Goal } from "@/lib/types";
import { generateInsights } from "@/lib/ai.functions";
import { PageHeader, Section } from "@/components/ui-bits";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Sparkles, Loader2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/coach")({
  head: () => ({ meta: [{ title: "AI Coach — Personal OS" }] }),
  component: Coach,
});

const PRESETS = [
  "Give me a weekly performance summary across DSA, communication, and fitness. Highlight wins and red flags.",
  "Detect my weakest DSA patterns and recommend 5 specific problems to tackle this week.",
  "Analyze my communication practice mix. Where am I underinvesting? Suggest a 7-day plan.",
  "Review my workout split, frequency, and progressive overload. What should I change?",
  "Find inconsistencies between my goals, journal, and what I actually did. Be brutally honest.",
];

function summarize() {
  const dsa = readAll<DSAEntry[]>("dsa", []);
  const comm = readAll<CommEntry[]>("comm", []);
  const workouts = readAll<WorkoutEntry[]>("workouts", []);
  const journals = readAll<JournalEntry[]>("journals", []);
  const habits = readAll<HabitDay[]>("habits", []);
  const goals = readAll<Goal[]>("goals", []);
  return {
    dsa_summary: {
      total: dsa.length,
      byDifficulty: { Easy: dsa.filter(x=>x.difficulty==="Easy").length, Medium: dsa.filter(x=>x.difficulty==="Medium").length, Hard: dsa.filter(x=>x.difficulty==="Hard").length },
      byStatus: Object.fromEntries(["Solved Alone","Solved With Hint","Editorial Needed","Could Not Solve"].map(s => [s, dsa.filter(x=>x.solvedStatus===s).length])),
      patternBreakdown: Object.fromEntries([...new Set(dsa.map(x => x.pattern))].map(p => [p, dsa.filter(x => x.pattern === p).length])),
      avgConfidence: dsa.length ? +(dsa.reduce((s,x)=>s+x.confidence,0)/dsa.length).toFixed(1) : 0,
      recent: dsa.slice(0, 15).map(x => ({ date: x.date, name: x.questionName, diff: x.difficulty, pattern: x.pattern, status: x.solvedStatus, time: x.timeTaken, conf: x.confidence })),
    },
    communication_summary: {
      total: comm.length,
      byActivity: Object.fromEntries(["Speaking","Reading","Writing","Listening"].map(a => [a, comm.filter(c=>c.activity===a).reduce((s,c)=>s+c.minutes,0)])),
      recent: comm.slice(0, 10).map(c => ({ date: c.date, activity: c.activity, minutes: c.minutes })),
    },
    fitness_summary: {
      total: workouts.length,
      byType: Object.fromEntries(workouts.reduce((m, w) => { m.set(w.type, (m.get(w.type) ?? 0) + 1); return m; }, new Map())),
      recent: workouts.slice(0, 8).map(w => ({ date: w.date, type: w.type, duration: w.duration, muscles: w.muscles })),
    },
    habits_last_14: habits.slice(-14),
    recent_journals: journals.slice(0, 5),
    active_goals: goals.filter(g => !g.done),
  };
}

function Coach() {
  const callAi = useServerFn(generateInsights);
  const [q, setQ] = useState(PRESETS[0]);
  const [loading, setLoading] = useState(false);
  const [answer, setAnswer] = useState<string>("");

  const ask = async () => {
    if (!q.trim()) return;
    setLoading(true); setAnswer("");
    try {
      const ctx = summarize();
      const res = await callAi({ data: { context: JSON.stringify(ctx), question: q } });
      setAnswer(res.text);
    } catch (e: any) {
      toast.error(e.message ?? "AI request failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="AI Coach" description="Your data, analyzed. Ask anything." />

      <Section title="Quick prompts">
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p, i) => (
            <button key={i} onClick={() => setQ(p)} className="text-xs border border-border rounded-full px-3 py-1.5 hover:bg-accent">
              {p.slice(0, 60)}…
            </button>
          ))}
        </div>
      </Section>

      <Section title="Ask your coach">
        <Textarea rows={3} value={q} onChange={e => setQ(e.target.value)} placeholder="Ask anything about your growth data…" />
        <Button onClick={ask} disabled={loading} className="mt-3">
          {loading ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Sparkles className="h-4 w-4 mr-1" />}
          {loading ? "Thinking…" : "Get insights"}
        </Button>
      </Section>

      {answer && (
        <Section title="Insights">
          <div className="prose prose-sm dark:prose-invert max-w-none whitespace-pre-wrap text-sm leading-relaxed">{answer}</div>
        </Section>
      )}
    </div>
  );
}
