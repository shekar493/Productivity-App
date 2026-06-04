import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useStore, uid, today } from "@/lib/storage";
import { fetchWorkouts, createWorkout, deleteWorkout } from "@/lib/api/fitness.functions";
import { MUSCLES, type WorkoutEntry, type WorkoutType, type Muscle, type BodyMetric, type Exercise } from "@/lib/types";
import { PageHeader, StatCard, Section, Empty } from "@/components/ui-bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { LineChart, Line, BarChart, Bar, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from "recharts";
import { Plus, Trash2, Dumbbell } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/fitness")({
  head: () => ({ meta: [{ title: "Fitness — Personal OS" }] }),
  component: Fitness,
});

const TYPES: WorkoutType[] = ["Push","Pull","Legs","Upper","Lower","Full Body","Cardio"];

function Fitness() {
  const [workouts, setWorkouts] = useState<WorkoutEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useStore<BodyMetric[]>("metrics", []);

  useEffect(() => {
    const loadWorkouts = async () => {
      try {
        const data = await fetchWorkouts();
        setWorkouts(data);
      } catch (error) {
        toast.error("Failed to load workouts");
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    loadWorkouts();
  }, []);

  // PRs by exercise
  const prMap = new Map<string, number>();
  workouts.forEach(w => w.exercises.forEach(ex => {
    ex.sets.forEach(s => {
      const cur = prMap.get(ex.name) ?? 0;
      if (s.weight > cur) prMap.set(ex.name, s.weight);
    });
  }));

  const totalVolume = workouts.reduce((sum, w) =>
    sum + w.exercises.reduce((s, ex) => s + ex.sets.reduce((ss, st) => ss + st.weight * st.reps, 0), 0), 0);

  const muscleFreq = MUSCLES.map((m) => ({
    muscle: m, count: workouts.filter(w => w.muscles.includes(m)).length,
  })).filter(d => d.count > 0);

  const weightSeries = [...metrics].sort((a,b) => a.date.localeCompare(b.date))
    .filter(m => m.weight !== undefined)
    .map(m => ({ date: m.date.slice(5), weight: m.weight }));

  return (
    <div className="space-y-6">
      <PageHeader title="Fitness Tracker" description="Workouts, body metrics, recovery, and progression." />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Workouts" value={workouts.length} icon={<Dumbbell className="h-4 w-4" />} />
        <StatCard label="Total volume" value={`${(totalVolume/1000).toFixed(1)}k`} sub="kg × reps" />
        <StatCard label="Personal records" value={prMap.size} />
        <StatCard label="Body logs" value={metrics.length} />
      </div>

      <Tabs defaultValue="workouts">
        <TabsList>
          <TabsTrigger value="workouts">Workouts</TabsTrigger>
          <TabsTrigger value="body">Body & Recovery</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
        </TabsList>

        <TabsContent value="workouts" className="mt-4 space-y-4">
          <WorkoutLogger workouts={workouts} setWorkouts={setWorkouts} />
        </TabsContent>

        <TabsContent value="body" className="mt-4 space-y-4">
          <BodyLogger metrics={metrics} setMetrics={setMetrics} />
        </TabsContent>

        <TabsContent value="analytics" className="mt-4 space-y-4">
          <Section title="Muscle group frequency">
            {muscleFreq.length === 0 ? <Empty>Log workouts to see breakdown.</Empty> : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={muscleFreq}>
                    <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
                    <XAxis dataKey="muscle" stroke="var(--muted-foreground)" fontSize={11} />
                    <YAxis stroke="var(--muted-foreground)" fontSize={11} />
                    <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8 }} />
                    <Bar dataKey="count" fill="var(--chart-1)" radius={[6,6,0,0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Section>

          <Section title="Weight trend">
            {weightSeries.length === 0 ? <Empty>Log body weight to see trend.</Empty> : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={weightSeries}>
                    <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
                    <XAxis dataKey="date" stroke="var(--muted-foreground)" fontSize={11} />
                    <YAxis stroke="var(--muted-foreground)" fontSize={11} domain={['auto','auto']} />
                    <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8 }} />
                    <Line type="monotone" dataKey="weight" stroke="var(--chart-2)" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </Section>

          <Section title="Personal records">
            {prMap.size === 0 ? <Empty>No PRs yet.</Empty> : (
              <ul className="grid md:grid-cols-2 gap-2 text-sm">
                {[...prMap.entries()].sort((a,b) => b[1]-a[1]).map(([name, w]) => (
                  <li key={name} className="flex justify-between border-b border-border pb-1">
                    <span>{name}</span><span className="font-semibold">{w} kg</span>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function WorkoutLogger({ workouts, setWorkouts }: { workouts: WorkoutEntry[]; setWorkouts: any }) {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [f, setF] = useState<Omit<WorkoutEntry, "id">>({
    date: today(), duration: 60, type: "Push", muscles: [], exercises: [{ name: "", sets: [{ weight: 0, reps: 0 }] }], notes: "",
  });

  const toggleMuscle = (m: Muscle) => setF({
    ...f, muscles: f.muscles.includes(m) ? f.muscles.filter(x => x !== m) : [...f.muscles, m]
  });
  const addExercise = () => setF({ ...f, exercises: [...f.exercises, { name: "", sets: [{ weight: 0, reps: 0 }] }] });
  const addSet = (i: number) => {
    const ex = [...f.exercises]; ex[i].sets.push({ weight: 0, reps: 0 });
    setF({ ...f, exercises: ex });
  };
  const updateSet = (i: number, j: number, k: keyof typeof f.exercises[0]["sets"][0], v: number) => {
    const ex = [...f.exercises]; ex[i].sets[j] = { ...ex[i].sets[j], [k]: v };
    setF({ ...f, exercises: ex });
  };
  const updateName = (i: number, v: string) => {
    const ex = [...f.exercises]; ex[i].name = v; setF({ ...f, exercises: ex });
  };
  const submit = async () => {
    try {
      setSubmitting(true);
      const newWorkout = await createWorkout(f);
      setWorkouts((p: WorkoutEntry[]) => [newWorkout, ...p]);
      toast.success("Workout saved");
      setOpen(false);
      setF({ date: today(), duration: 60, type: "Push", muscles: [], exercises: [{ name: "", sets: [{ weight: 0, reps: 0 }] }], notes: "" });
    } catch (error) {
      toast.error("Failed to save workout");
      console.error(error);
    } finally {
      setSubmitting(false);
    }
  };

  const removeWorkout = async (id: string) => {
    try {
      await deleteWorkout(id);
      setWorkouts((p: WorkoutEntry[]) => p.filter((x) => x.id !== id));
      toast.success("Workout removed");
    } catch (error) {
      toast.error("Failed to remove workout");
      console.error(error);
    }
  };

  return (
    <>
      <div className="flex justify-end">
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button><Plus className="h-4 w-4 mr-1" />Log workout</Button></DialogTrigger>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader><DialogTitle>New workout</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-3">
                <div><Label>Date</Label><Input type="date" value={f.date} onChange={e => setF({...f, date: e.target.value})} /></div>
                <div><Label>Duration (min)</Label><Input type="number" value={f.duration} onChange={e => setF({...f, duration: +e.target.value})} /></div>
                <div><Label>Type</Label>
                  <Select value={f.type} onValueChange={(v) => setF({...f, type: v as WorkoutType})}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label>Muscles trained</Label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {MUSCLES.map(m => (
                    <label key={m} className="flex items-center gap-1.5 text-sm border border-border rounded-md px-2 py-1 cursor-pointer hover:bg-accent">
                      <Checkbox checked={f.muscles.includes(m)} onCheckedChange={() => toggleMuscle(m)} />{m}
                    </label>
                  ))}
                </div>
              </div>
              <div>
                <div className="flex justify-between items-center mb-2">
                  <Label>Exercises</Label>
                  <Button size="sm" variant="outline" onClick={addExercise}><Plus className="h-3 w-3 mr-1" />Add exercise</Button>
                </div>
                <div className="space-y-3">
                  {f.exercises.map((ex, i) => (
                    <div key={i} className="border border-border rounded-lg p-3 space-y-2">
                      <Input placeholder="Exercise name (e.g. Bench Press)" value={ex.name} onChange={e => updateName(i, e.target.value)} />
                      <div className="space-y-1">
                        {ex.sets.map((s, j) => (
                          <div key={j} className="grid grid-cols-[40px_1fr_1fr] gap-2 items-center">
                            <span className="text-xs text-muted-foreground">Set {j+1}</span>
                            <Input type="number" placeholder="Weight (kg)" value={s.weight || ""} onChange={e => updateSet(i, j, "weight", +e.target.value)} />
                            <Input type="number" placeholder="Reps" value={s.reps || ""} onChange={e => updateSet(i, j, "reps", +e.target.value)} />
                          </div>
                        ))}
                        <Button size="sm" variant="ghost" onClick={() => addSet(i)}>+ Set</Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div><Label>Notes</Label><Textarea rows={2} value={f.notes ?? ""} onChange={e => setF({...f, notes: e.target.value})} /></div>
              <Button onClick={submit} className="w-full" disabled={submitting}>{submitting ? "Saving..." : "Save workout"}</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Section title="Recent workouts">
        {workouts.length === 0 ? <Empty>No workouts logged.</Empty> : (
          <ul className="space-y-3">
            {workouts.slice(0, 15).map(w => {
              const volume = w.exercises.reduce((s, ex) => s + ex.sets.reduce((ss, st) => ss + st.weight*st.reps, 0), 0);
              return (
                <li key={w.id} className="border border-border rounded-lg p-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="flex items-center gap-2 text-sm">
                        <Badge>{w.type}</Badge>
                        <span className="font-medium">{w.date}</span>
                        <span className="text-muted-foreground">· {w.duration}m · {volume.toLocaleString()} vol</span>
                      </div>
                      <div className="flex flex-wrap gap-1 mt-2">
                        {w.muscles.map(m => <Badge key={m} variant="secondary" className="text-xs">{m}</Badge>)}
                      </div>
                      <div className="mt-2 text-xs text-muted-foreground space-y-0.5">
                        {w.exercises.filter(e => e.name).map((ex, i) => (
                          <div key={i}><span className="text-foreground">{ex.name}</span>: {ex.sets.map(s => `${s.weight}×${s.reps}`).join(", ")}</div>
                        ))}
                      </div>
                    </div>
                    <Button size="icon" variant="ghost" onClick={() => removeWorkout(w.id)}><Trash2 className="h-3 w-3" /></Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Section>
    </>
  );
}

function BodyLogger({ metrics, setMetrics }: { metrics: BodyMetric[]; setMetrics: any }) {
  const [f, setF] = useState<Omit<BodyMetric, "id">>({ date: today() });
  const submit = () => {
    setMetrics((p: BodyMetric[]) => [{ id: uid(), ...f }, ...p]);
    toast.success("Logged"); setF({ date: today() });
  };
  return (
    <Section title="Daily body & recovery">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3">
        <div><Label>Date</Label><Input type="date" value={f.date} onChange={e => setF({...f, date: e.target.value})} /></div>
        <div><Label>Weight (kg)</Label><Input type="number" step="0.1" value={f.weight ?? ""} onChange={e => setF({...f, weight: +e.target.value || undefined})} /></div>
        <div><Label>Body fat %</Label><Input type="number" step="0.1" value={f.bodyFat ?? ""} onChange={e => setF({...f, bodyFat: +e.target.value || undefined})} /></div>
        <div><Label>Chest (cm)</Label><Input type="number" step="0.1" value={f.chest ?? ""} onChange={e => setF({...f, chest: +e.target.value || undefined})} /></div>
        <div><Label>Waist (cm)</Label><Input type="number" step="0.1" value={f.waist ?? ""} onChange={e => setF({...f, waist: +e.target.value || undefined})} /></div>
        <div><Label>Arms (cm)</Label><Input type="number" step="0.1" value={f.arms ?? ""} onChange={e => setF({...f, arms: +e.target.value || undefined})} /></div>
        <div><Label>Thighs (cm)</Label><Input type="number" step="0.1" value={f.thighs ?? ""} onChange={e => setF({...f, thighs: +e.target.value || undefined})} /></div>
        <div><Label>Calories</Label><Input type="number" value={f.calories ?? ""} onChange={e => setF({...f, calories: +e.target.value || undefined})} /></div>
        <div><Label>Protein (g)</Label><Input type="number" value={f.protein ?? ""} onChange={e => setF({...f, protein: +e.target.value || undefined})} /></div>
        <div><Label>Water (L)</Label><Input type="number" step="0.1" value={f.water ?? ""} onChange={e => setF({...f, water: +e.target.value || undefined})} /></div>
        <div><Label>Sleep (h)</Label><Input type="number" step="0.1" value={f.sleepHours ?? ""} onChange={e => setF({...f, sleepHours: +e.target.value || undefined})} /></div>
        <div><Label>Energy (1-10)</Label><Input type="number" min={1} max={10} value={f.energy ?? ""} onChange={e => setF({...f, energy: +e.target.value || undefined})} /></div>
        <div><Label>Stress (1-10)</Label><Input type="number" min={1} max={10} value={f.stress ?? ""} onChange={e => setF({...f, stress: +e.target.value || undefined})} /></div>
        <div className="md:col-span-3"><Label>Photo URLs (front | side | back)</Label>
          <div className="grid grid-cols-3 gap-2 mt-1">
            <Input placeholder="Front" value={f.photoFront ?? ""} onChange={e => setF({...f, photoFront: e.target.value})} />
            <Input placeholder="Side" value={f.photoSide ?? ""} onChange={e => setF({...f, photoSide: e.target.value})} />
            <Input placeholder="Back" value={f.photoBack ?? ""} onChange={e => setF({...f, photoBack: e.target.value})} />
          </div>
        </div>
      </div>
      <Button onClick={submit}>Save</Button>

      <div className="mt-6">
        <h3 className="text-sm font-semibold mb-2">Recent logs</h3>
        {metrics.length === 0 ? <Empty>No body data yet.</Empty> : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="text-muted-foreground"><tr>
                <th className="text-left p-1">Date</th><th>Wt</th><th>BF%</th><th>Sleep</th><th>Cal</th><th>Pro</th><th>Energy</th><th></th>
              </tr></thead>
              <tbody>
                {metrics.slice(0, 15).map(m => (
                  <tr key={m.id} className="border-t border-border text-center">
                    <td className="text-left p-1">{m.date}</td>
                    <td>{m.weight ?? "—"}</td><td>{m.bodyFat ?? "—"}</td><td>{m.sleepHours ?? "—"}</td>
                    <td>{m.calories ?? "—"}</td><td>{m.protein ?? "—"}</td><td>{m.energy ?? "—"}</td>
                    <td><Button size="icon" variant="ghost" onClick={() => setMetrics((p: BodyMetric[]) => p.filter(x => x.id !== m.id))}><Trash2 className="h-3 w-3" /></Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Section>
  );
}
