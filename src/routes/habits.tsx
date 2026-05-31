import { createFileRoute } from "@tanstack/react-router";
import { useStore, today } from "@/lib/storage";
import type { HabitDay } from "@/lib/types";
import { PageHeader, StatCard, Section } from "@/components/ui-bits";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/habits")({
  head: () => ({ meta: [{ title: "Habits — Personal OS" }] }),
  component: Habits,
});

const KEYS = [
  { k: "dsa", label: "DSA done" },
  { k: "communication", label: "Communication done" },
  { k: "gym", label: "Gym done" },
  { k: "reading", label: "Reading done" },
  { k: "sleep", label: "Sleep target" },
] as const;

function streak(habits: HabitDay[], field: keyof Omit<HabitDay, "date">) {
  const map = new Map(habits.map(h => [h.date, h]));
  let s = 0; const d = new Date();
  for (;;) {
    const key = d.toISOString().slice(0, 10);
    const h = map.get(key);
    if (h && (h as any)[field]) { s++; d.setDate(d.getDate() - 1); } else break;
    if (s > 999) break;
  }
  return s;
}

function Habits() {
  const [habits, setHabits] = useStore<HabitDay[]>("habits", []);
  const todayStr = today();
  const todayRow = habits.find(h => h.date === todayStr) ?? {
    date: todayStr, dsa: false, communication: false, gym: false, reading: false, sleep: false,
  };

  const toggle = (k: keyof Omit<HabitDay, "date">) => {
    const next = { ...todayRow, [k]: !(todayRow as any)[k] };
    setHabits(p => {
      const idx = p.findIndex(h => h.date === todayStr);
      if (idx === -1) return [next, ...p];
      const copy = [...p]; copy[idx] = next; return copy;
    });
  };

  // 84-day heatmap (12 weeks)
  const map = new Map(habits.map(h => [h.date, h]));
  const grid: { date: string; score: number; row: HabitDay | null }[] = [];
  for (let i = 83; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    const h = map.get(key) ?? null;
    const score = h ? Object.entries(h).filter(([k,v]) => k !== "date" && v).length : 0;
    grid.push({ date: key, score, row: h });
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Habit Tracker" description="Mark today. Build streaks. Compound consistency." />

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {KEYS.map(({ k, label }) => (
          <StatCard key={k} label={label.replace(" done", "").replace(" target", "")} value={`${streak(habits, k as any)}🔥`} accent="text-primary" />
        ))}
      </div>

      <Section title={`Today — ${todayStr}`}>
        <div className="grid md:grid-cols-5 gap-3">
          {KEYS.map(({ k, label }) => (
            <label key={k} className="flex items-center gap-3 border border-border rounded-lg p-3 cursor-pointer hover:bg-accent">
              <Checkbox checked={(todayRow as any)[k]} onCheckedChange={() => toggle(k as any)} />
              <span className="text-sm">{label}</span>
            </label>
          ))}
        </div>
      </Section>

      <Section title="12-week consistency heatmap">
        <div className="grid grid-cols-[repeat(12,_1fr)] gap-1.5">
          {Array.from({ length: 12 * 7 }).map((_, i) => {
            const cell = grid[i];
            if (!cell) return <div key={i} />;
            const intensity = cell.score / 5;
            return (
              <div
                key={i}
                title={`${cell.date}: ${cell.score}/5`}
                className={cn("aspect-square rounded-sm", cell.score === 0 ? "bg-muted" : "")}
                style={cell.score > 0 ? { backgroundColor: `oklch(0.55 0.21 270 / ${0.2 + intensity * 0.8})` } : undefined}
              />
            );
          })}
        </div>
        <div className="flex items-center gap-2 mt-3 text-xs text-muted-foreground">
          <span>Less</span>
          {[0.2, 0.4, 0.6, 0.8, 1].map(o => (
            <div key={o} className="w-3 h-3 rounded-sm" style={{ backgroundColor: `oklch(0.55 0.21 270 / ${o})` }} />
          ))}
          <span>More</span>
        </div>
      </Section>
    </div>
  );
}
