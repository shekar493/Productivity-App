import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useStore, uid, today } from "@/lib/storage";
import type { Goal, GoalScope } from "@/lib/types";
import { PageHeader, Section, Empty } from "@/components/ui-bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/goals")({
  head: () => ({ meta: [{ title: "Goals — Personal OS" }] }),
  component: GoalsPage,
});

const SCOPES: GoalScope[] = ["Daily", "Weekly", "Monthly", "Yearly"];

function GoalsPage() {
  const [items, setItems] = useStore<Goal[]>("goals", []);
  const [f, setF] = useState<Omit<Goal, "id" | "createdAt" | "done">>({
    scope: "Weekly", title: "", priority: "Medium", progress: 0, notes: "",
  });
  const add = () => {
    if (!f.title.trim()) return toast.error("Title required");
    setItems(p => [{ id: uid(), createdAt: today(), done: false, ...f }, ...p]);
    setF({ scope: f.scope, title: "", priority: "Medium", progress: 0, notes: "" });
    toast.success("Goal added");
  };
  const update = (id: string, patch: Partial<Goal>) =>
    setItems(p => p.map(g => g.id === id ? { ...g, ...patch } : g));

  return (
    <div className="space-y-6">
      <PageHeader title="Goals" description="Daily, weekly, monthly, yearly — track all four horizons." />

      <Section title="New goal">
        <div className="grid md:grid-cols-4 gap-3">
          <div><Label>Scope</Label>
            <Select value={f.scope} onValueChange={(v) => setF({...f, scope: v as GoalScope})}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{SCOPES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="md:col-span-2"><Label>Title</Label><Input value={f.title} onChange={e => setF({...f, title: e.target.value})} /></div>
          <div><Label>Priority</Label>
            <Select value={f.priority} onValueChange={(v) => setF({...f, priority: v as Goal["priority"]})}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{["Low","Medium","High"].map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div><Label>Deadline</Label><Input type="date" value={f.deadline ?? ""} onChange={e => setF({...f, deadline: e.target.value})} /></div>
          <div className="md:col-span-3"><Label>Notes</Label><Textarea rows={2} value={f.notes ?? ""} onChange={e => setF({...f, notes: e.target.value})} /></div>
        </div>
        <Button onClick={add} className="mt-3"><Plus className="h-4 w-4 mr-1" />Add goal</Button>
      </Section>

      {SCOPES.map(scope => {
        const list = items.filter(g => g.scope === scope);
        return (
          <Section key={scope} title={`${scope} (${list.filter(g => !g.done).length} active)`}>
            {list.length === 0 ? <Empty>No {scope.toLowerCase()} goals.</Empty> : (
              <ul className="space-y-3">
                {list.map(g => (
                  <li key={g.id} className={`border border-border rounded-lg p-3 ${g.done ? "opacity-60" : ""}`}>
                    <div className="flex items-start gap-3">
                      <Checkbox checked={g.done} onCheckedChange={(v) => update(g.id, { done: !!v, progress: v ? 100 : g.progress })} className="mt-1" />
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between gap-2">
                          <div className={`font-medium ${g.done ? "line-through" : ""}`}>{g.title}</div>
                          <div className="flex items-center gap-2 shrink-0">
                            <Badge variant={g.priority === "High" ? "destructive" : g.priority === "Medium" ? "default" : "secondary"}>{g.priority}</Badge>
                            {g.deadline && <span className="text-xs text-muted-foreground">due {g.deadline}</span>}
                            <Button size="icon" variant="ghost" onClick={() => setItems(p => p.filter(x => x.id !== g.id))}><Trash2 className="h-3 w-3" /></Button>
                          </div>
                        </div>
                        {g.notes && <div className="text-xs text-muted-foreground mt-1">{g.notes}</div>}
                        <div className="mt-2 flex items-center gap-3">
                          <Slider min={0} max={100} step={5} value={[g.progress]} onValueChange={v => update(g.id, { progress: v[0] })} className="flex-1" />
                          <span className="text-xs tabular-nums w-10 text-right">{g.progress}%</span>
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        );
      })}
    </div>
  );
}
