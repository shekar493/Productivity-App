import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { readAll } from "@/lib/storage";
import type { DSAEntry, CommEntry, WorkoutEntry, HabitDay } from "@/lib/types";
import { PageHeader, Section } from "@/components/ui-bits";
import { Trophy, Lock } from "lucide-react";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/achievements")({
  head: () => ({ meta: [{ title: "Achievements — Personal OS" }] }),
  component: Page,
});

interface Def { id: string; title: string; desc: string; check: () => boolean; }

function Page() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;

  const dsa = readAll<DSAEntry[]>("dsa", []);
  const comm = readAll<CommEntry[]>("comm", []);
  const workouts = readAll<WorkoutEntry[]>("workouts", []);
  const habits = readAll<HabitDay[]>("habits", []);

  const commStreak = (() => {
    const map = new Map(habits.map(h => [h.date, h]));
    let s = 0; const d = new Date();
    for (;;) {
      const k = d.toISOString().slice(0,10);
      const h = map.get(k);
      if (h && h.communication) { s++; d.setDate(d.getDate()-1); } else break;
      if (s > 999) break;
    }
    return s;
  })();

  const defs: Def[] = [
    { id: "dsa10", title: "DSA Apprentice", desc: "Solve 10 DSA problems", check: () => dsa.length >= 10 },
    { id: "dsa50", title: "DSA Adept", desc: "Solve 50 DSA problems", check: () => dsa.length >= 50 },
    { id: "dsa100", title: "DSA Centurion", desc: "Solve 100 DSA problems", check: () => dsa.length >= 100 },
    { id: "dsa500", title: "DSA Master", desc: "Solve 500 DSA problems", check: () => dsa.length >= 500 },
    { id: "hard5", title: "Hard Hitter", desc: "Solve 5 Hard problems", check: () => dsa.filter(x => x.difficulty === "Hard").length >= 5 },
    { id: "comm7", title: "Week of Words", desc: "7-day communication streak", check: () => commStreak >= 7 },
    { id: "comm30", title: "Fluent Foundation", desc: "30-day communication streak", check: () => commStreak >= 30 },
    { id: "gym10", title: "Iron Initiate", desc: "10 gym workouts", check: () => workouts.length >= 10 },
    { id: "gym50", title: "Iron Adept", desc: "50 gym workouts", check: () => workouts.length >= 50 },
    { id: "gym100", title: "Iron Centurion", desc: "100 gym workouts", check: () => workouts.length >= 100 },
    { id: "comm50", title: "Polyglot Practice", desc: "50 communication sessions", check: () => comm.length >= 50 },
    { id: "balance", title: "Triple Threat", desc: "Logged DSA + Comm + Gym in one day", check: () => habits.some(h => h.dsa && h.communication && h.gym) },
  ];

  const unlocked = defs.filter(d => d.check());
  const locked = defs.filter(d => !d.check());

  return (
    <div className="space-y-6">
      <PageHeader title="Achievements" description={`${unlocked.length} of ${defs.length} unlocked.`} />
      <Section title="Unlocked">
        <div className="grid md:grid-cols-3 gap-3">
          {unlocked.map(d => <Card key={d.id} d={d} unlocked />)}
          {unlocked.length === 0 && <div className="text-sm text-muted-foreground">None yet — get to work.</div>}
        </div>
      </Section>
      <Section title="Locked">
        <div className="grid md:grid-cols-3 gap-3">
          {locked.map(d => <Card key={d.id} d={d} />)}
        </div>
      </Section>
    </div>
  );
}

function Card({ d, unlocked }: { d: Def; unlocked?: boolean }) {
  return (
    <div className={cn("border border-border rounded-xl p-4 flex items-start gap-3", unlocked ? "bg-gradient-to-br from-accent to-card" : "opacity-60")}>
      <div className={cn("h-10 w-10 rounded-lg flex items-center justify-center shrink-0", unlocked ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
        {unlocked ? <Trophy className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
      </div>
      <div>
        <div className="font-semibold">{d.title}</div>
        <div className="text-xs text-muted-foreground">{d.desc}</div>
      </div>
    </div>
  );
}
