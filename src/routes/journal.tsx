import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useStore, uid, today } from "@/lib/storage";
import type { JournalEntry } from "@/lib/types";
import { PageHeader, Section, Empty } from "@/components/ui-bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";

export const Route = createFileRoute("/journal")({
  head: () => ({ meta: [{ title: "Journal — Personal OS" }] }),
  component: Journal,
});

function Journal() {
  const [items, setItems] = useStore<JournalEntry[]>("journals", []);
  const [f, setF] = useState<Omit<JournalEntry, "id">>({
    date: today(), energy: 7, mood: 7, productivity: 7,
  });
  const submit = () => {
    setItems((p) => [{ id: uid(), ...f }, ...p]);
    toast.success("Reflection saved");
    setF({ date: today(), energy: 7, mood: 7, productivity: 7 });
  };
  return (
    <div className="space-y-6">
      <PageHeader title="Daily Journal" description="Reflect daily. Compound understanding." />
      <Section title={`Today's reflection — ${f.date}`}>
        <div className="space-y-3">
          <div><Label>Date</Label><Input type="date" value={f.date} onChange={e => setF({...f, date: e.target.value})} /></div>
          <div><Label>Top 3 wins today</Label><Textarea rows={2} value={f.wins ?? ""} onChange={e => setF({...f, wins: e.target.value})} /></div>
          <div><Label>What did I learn?</Label><Textarea rows={2} value={f.learned ?? ""} onChange={e => setF({...f, learned: e.target.value})} /></div>
          <div><Label>What mistake did I make?</Label><Textarea rows={2} value={f.mistake ?? ""} onChange={e => setF({...f, mistake: e.target.value})} /></div>
          <div><Label>What should I improve tomorrow?</Label><Textarea rows={2} value={f.improve ?? ""} onChange={e => setF({...f, improve: e.target.value})} /></div>
          <div><Label>What distracted me today?</Label><Textarea rows={2} value={f.distraction ?? ""} onChange={e => setF({...f, distraction: e.target.value})} /></div>
          <div className="grid md:grid-cols-3 gap-4">
            <ScoreSlider label="Energy" value={f.energy} onChange={v => setF({...f, energy: v})} />
            <ScoreSlider label="Mood" value={f.mood} onChange={v => setF({...f, mood: v})} />
            <ScoreSlider label="Productivity" value={f.productivity} onChange={v => setF({...f, productivity: v})} />
          </div>
          <Button onClick={submit} className="w-full">Save reflection</Button>
        </div>
      </Section>

      <Section title="Past reflections">
        {items.length === 0 ? <Empty>No reflections yet.</Empty> : (
          <ul className="space-y-3">
            {items.map((j) => (
              <li key={j.id} className="border border-border rounded-lg p-4 text-sm">
                <div className="flex justify-between items-start mb-2">
                  <div className="font-semibold">{j.date}</div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">E {j.energy} · M {j.mood} · P {j.productivity}</span>
                    <Button size="icon" variant="ghost" onClick={() => setItems(p => p.filter(x => x.id !== j.id))}><Trash2 className="h-3 w-3" /></Button>
                  </div>
                </div>
                <div className="grid md:grid-cols-2 gap-2 text-xs">
                  {j.wins && <div><b>Wins:</b> {j.wins}</div>}
                  {j.learned && <div><b>Learned:</b> {j.learned}</div>}
                  {j.mistake && <div><b>Mistake:</b> {j.mistake}</div>}
                  {j.improve && <div><b>Improve:</b> {j.improve}</div>}
                  {j.distraction && <div className="md:col-span-2"><b>Distraction:</b> {j.distraction}</div>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}

function ScoreSlider({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <div>
      <Label>{label}: <span className="font-semibold">{value}</span>/10</Label>
      <Slider min={1} max={10} step={1} value={[value]} onValueChange={(v) => onChange(v[0])} className="mt-2" />
    </div>
  );
}
