import { createFileRoute, Link } from "@tanstack/react-router";
import { readAll, today } from "@/lib/storage";
import type { DSAEntry, CommEntry, WorkoutEntry, JournalEntry, Goal, HabitDay } from "@/lib/types";
import { PageHeader, StatCard, Section, Empty } from "@/components/ui-bits";
import { Code2, MessageSquare, Dumbbell, Flame, Target, Sparkles, TrendingUp } from "lucide-react";
import { LineChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from "recharts";
import { useEffect, useState } from "react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard — Personal OS" },
      { name: "description", content: "Today's snapshot of your DSA, communication, and fitness progress." },
    ],
  }),
  component: Home,
});

function computeStreak(habits: HabitDay[], field: keyof Omit<HabitDay, "date">) {
  const map = new Map(habits.map((h) => [h.date, h]));
  let streak = 0;
  const d = new Date();
  for (;;) {
    const key = d.toISOString().slice(0, 10);
    const h = map.get(key);
    if (h && (h as any)[field]) { streak++; d.setDate(d.getDate() - 1); }
    else break;
    if (streak > 999) break;
  }
  return streak;
}

function Home() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!mounted) return <div className="text-muted-foreground">Loading…</div>;

  const dsa = readAll<DSAEntry[]>("dsa", []);
  const comm = readAll<CommEntry[]>("comm", []);
  const workouts = readAll<WorkoutEntry[]>("workouts", []);
  const journals = readAll<JournalEntry[]>("journals", []);
  const goals = readAll<Goal[]>("goals", []);
  const habits = readAll<HabitDay[]>("habits", []);

  const todayStr = today();
  const todayDSA = dsa.filter((d) => d.date === todayStr).length;
  const todayCommMin = comm.filter((c) => c.date === todayStr).reduce((s, c) => s + c.minutes, 0);
  const todayWorkout = workouts.find((w) => w.date === todayStr);

  const last30 = Array.from({ length: 30 }).map((_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (29 - i));
    const key = d.toISOString().slice(0, 10);
    return {
      date: key.slice(5),
      dsa: dsa.filter((x) => x.date === key).length,
      comm: comm.filter((x) => x.date === key).reduce((s, x) => s + x.minutes, 0),
      gym: workouts.filter((x) => x.date === key).length,
    };
  });

  const dsaStreak = computeStreak(habits, "dsa");
  const commStreak = computeStreak(habits, "communication");
  const gymStreak = computeStreak(habits, "gym");

  const weeklyGoals = goals.filter((g) => g.scope === "Weekly" && !g.done);
  const monthlyGoals = goals.filter((g) => g.scope === "Monthly" && !g.done);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Today"
        description={new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="DSA today" value={todayDSA} sub="problems solved" icon={<Code2 className="h-4 w-4" />} />
        <StatCard label="Communication" value={`${todayCommMin}m`} sub="practice today" icon={<MessageSquare className="h-4 w-4" />} />
        <StatCard label="Gym" value={todayWorkout ? "✓" : "—"} sub={todayWorkout ? `${todayWorkout.duration}m ${todayWorkout.type}` : "no session yet"} icon={<Dumbbell className="h-4 w-4" />} />
        <StatCard label="Journal" value={journals.find(j => j.date === todayStr) ? "✓" : "—"} sub="daily reflection" icon={<Sparkles className="h-4 w-4" />} />
      </div>

      <div className="grid grid-cols-3 gap-3">
        <StatCard label="DSA streak" value={`${dsaStreak}🔥`} accent="text-primary" icon={<Flame className="h-4 w-4" />} />
        <StatCard label="Comm streak" value={`${commStreak}🔥`} accent="text-primary" icon={<Flame className="h-4 w-4" />} />
        <StatCard label="Gym streak" value={`${gymStreak}🔥`} accent="text-primary" icon={<Flame className="h-4 w-4" />} />
      </div>

      <Section title="Last 30 days" action={<TrendingUp className="h-4 w-4 text-muted-foreground" />}>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={last30}>
              <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
              <XAxis dataKey="date" stroke="var(--muted-foreground)" fontSize={11} />
              <YAxis stroke="var(--muted-foreground)" fontSize={11} />
              <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8 }} />
              <Line type="monotone" dataKey="dsa" stroke="var(--chart-1)" strokeWidth={2} dot={false} name="DSA" />
              <Line type="monotone" dataKey="comm" stroke="var(--chart-2)" strokeWidth={2} dot={false} name="Comm (min)" />
              <Line type="monotone" dataKey="gym" stroke="var(--chart-3)" strokeWidth={2} dot={false} name="Gym" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Section>

      <div className="grid lg:grid-cols-2 gap-4">
        <Section title="Weekly goals" action={<Link to="/goals" className="text-xs text-primary">Manage →</Link>}>
          {weeklyGoals.length === 0 ? <Empty>No active weekly goals.</Empty> : (
            <ul className="space-y-3">
              {weeklyGoals.slice(0, 5).map((g) => (
                <li key={g.id}>
                  <div className="flex justify-between text-sm mb-1">
                    <span>{g.title}</span><span className="text-muted-foreground">{g.progress}%</span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-primary" style={{ width: `${g.progress}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title="Monthly goals" action={<Link to="/goals" className="text-xs text-primary">Manage →</Link>}>
          {monthlyGoals.length === 0 ? <Empty>No active monthly goals.</Empty> : (
            <ul className="space-y-3">
              {monthlyGoals.slice(0, 5).map((g) => (
                <li key={g.id}>
                  <div className="flex justify-between text-sm mb-1">
                    <span>{g.title}</span><span className="text-muted-foreground">{g.progress}%</span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-chart-2" style={{ width: `${g.progress}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>

      <Section title="Quick stats">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
          <div><div className="text-muted-foreground text-xs">Total DSA</div><div className="text-lg font-semibold">{dsa.length}</div></div>
          <div><div className="text-muted-foreground text-xs">Comm hours</div><div className="text-lg font-semibold">{(comm.reduce((s, c) => s + c.minutes, 0) / 60).toFixed(1)}</div></div>
          <div><div className="text-muted-foreground text-xs">Workouts</div><div className="text-lg font-semibold">{workouts.length}</div></div>
          <div><div className="text-muted-foreground text-xs">Active goals</div><div className="text-lg font-semibold">{goals.filter(g => !g.done).length}</div></div>
        </div>
      </Section>

      <div className="rounded-xl border border-border bg-gradient-to-br from-accent to-card p-6">
        <div className="flex items-start gap-3">
          <Target className="h-5 w-5 text-primary mt-0.5" />
          <div>
            <div className="font-semibold">Need direction?</div>
            <p className="text-sm text-muted-foreground mt-1">Ask the AI Coach for a weekly performance review and personalized recommendations based on all your data.</p>
            <Link to="/coach" className="inline-block mt-3 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm hover:opacity-90">Open AI Coach</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
