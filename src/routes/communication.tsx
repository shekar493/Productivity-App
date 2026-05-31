import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useStore, uid, today } from "@/lib/storage";
import type { CommEntry, CommActivity, VocabEntry, WeeklyReflection } from "@/lib/types";
import { PageHeader, StatCard, Section, Empty } from "@/components/ui-bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { BarChart, Bar, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid, Legend } from "recharts";
import { Plus, Trash2, ExternalLink } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/communication")({
  head: () => ({ meta: [{ title: "Communication — Personal OS" }] }),
  component: Comm,
});

const ACTS: CommActivity[] = ["Speaking", "Reading", "Writing", "Listening"];

function Comm() {
  const [entries, setEntries] = useStore<CommEntry[]>("comm", []);
  const [vocab, setVocab] = useStore<VocabEntry[]>("vocab", []);
  const [reflections, setReflections] = useStore<WeeklyReflection[]>("reflections", []);

  const totals = ACTS.map((a) => ({
    activity: a,
    hours: +(entries.filter((e) => e.activity === a).reduce((s, e) => s + e.minutes, 0) / 60).toFixed(1),
  }));

  const last14 = Array.from({ length: 14 }).map((_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (13 - i));
    const key = d.toISOString().slice(0, 10);
    const dayEntries = entries.filter((e) => e.date === key);
    return {
      date: key.slice(5),
      Speaking: dayEntries.filter(e => e.activity === "Speaking").reduce((s,e) => s+e.minutes, 0),
      Reading: dayEntries.filter(e => e.activity === "Reading").reduce((s,e) => s+e.minutes, 0),
      Writing: dayEntries.filter(e => e.activity === "Writing").reduce((s,e) => s+e.minutes, 0),
      Listening: dayEntries.filter(e => e.activity === "Listening").reduce((s,e) => s+e.minutes, 0),
    };
  });

  return (
    <div className="space-y-6">
      <PageHeader title="Communication Tracker" description="Build English fluency across speaking, reading, writing, and listening." />

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {totals.map((t) => <StatCard key={t.activity} label={`${t.activity} hours`} value={t.hours} />)}
        <StatCard label="Vocabulary" value={vocab.length} sub={`${vocab.filter(v => v.revised).length} revised`} />
      </div>

      <Section title="Last 14 days">
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={last14}>
              <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
              <XAxis dataKey="date" stroke="var(--muted-foreground)" fontSize={11} />
              <YAxis stroke="var(--muted-foreground)" fontSize={11} />
              <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8 }} />
              <Legend />
              <Bar dataKey="Speaking" stackId="a" fill="var(--chart-1)" />
              <Bar dataKey="Reading" stackId="a" fill="var(--chart-2)" />
              <Bar dataKey="Writing" stackId="a" fill="var(--chart-3)" />
              <Bar dataKey="Listening" stackId="a" fill="var(--chart-4)" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Section>

      <Tabs defaultValue="activities">
        <TabsList>
          <TabsTrigger value="activities">Activities</TabsTrigger>
          <TabsTrigger value="vocab">Vocabulary</TabsTrigger>
          <TabsTrigger value="reflect">Weekly reflection</TabsTrigger>
        </TabsList>

        <TabsContent value="activities" className="mt-4">
          <ActivitySection entries={entries} setEntries={setEntries} />
        </TabsContent>
        <TabsContent value="vocab" className="mt-4">
          <VocabSection vocab={vocab} setVocab={setVocab} />
        </TabsContent>
        <TabsContent value="reflect" className="mt-4">
          <ReflectionSection items={reflections} setItems={setReflections} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function ActivitySection({ entries, setEntries }: any) {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState<Omit<CommEntry, "id">>({
    date: today(), activity: "Speaking", minutes: 30,
  });
  const submit = () => {
    setEntries((p: CommEntry[]) => [{ id: uid(), ...f }, ...p]);
    toast.success("Logged"); setOpen(false);
    setF({ date: today(), activity: "Speaking", minutes: 30 });
  };
  return (
    <Section title="Daily activities" action={
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild><Button size="sm"><Plus className="h-4 w-4 mr-1" />Log</Button></DialogTrigger>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Log activity</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-3">
              <div><Label>Date</Label><Input type="date" value={f.date} onChange={e => setF({...f, date: e.target.value})} /></div>
              <div><Label>Activity</Label>
                <Select value={f.activity} onValueChange={(v) => setF({...f, activity: v as CommActivity})}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{ACTS.map(a => <SelectItem key={a} value={a}>{a}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>Minutes</Label><Input type="number" value={f.minutes} onChange={e => setF({...f, minutes: +e.target.value})} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Video title</Label><Input value={f.videoTitle ?? ""} onChange={e => setF({...f, videoTitle: e.target.value})} /></div>
              <div><Label>Video URL</Label><Input value={f.videoUrl ?? ""} onChange={e => setF({...f, videoUrl: e.target.value})} /></div>
              <div><Label>Creator</Label><Input value={f.creator ?? ""} onChange={e => setF({...f, creator: e.target.value})} /></div>
              <div><Label>Self rating (1-10)</Label><Input type="number" value={f.selfRating ?? ""} onChange={e => setF({...f, selfRating: +e.target.value})} /></div>
            </div>
            <div><Label>Summary / what I learned</Label><Textarea rows={2} value={f.summary ?? ""} onChange={e => setF({...f, summary: e.target.value})} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Communication principle</Label><Textarea rows={2} value={f.principle ?? ""} onChange={e => setF({...f, principle: e.target.value})} /></div>
              <div><Label>Speaking technique</Label><Textarea rows={2} value={f.technique ?? ""} onChange={e => setF({...f, technique: e.target.value})} /></div>
              <div><Label>Pronunciation notes</Label><Textarea rows={2} value={f.pronunciation ?? ""} onChange={e => setF({...f, pronunciation: e.target.value})} /></div>
              <div><Label>Topic spoken / written</Label><Input value={f.topicSpoken ?? f.writingTopic ?? ""} onChange={e => setF({...f, topicSpoken: e.target.value})} /></div>
              <div><Label>Mistakes</Label><Textarea rows={2} value={f.mistakes ?? ""} onChange={e => setF({...f, mistakes: e.target.value})} /></div>
              <div><Label>Corrections</Label><Textarea rows={2} value={f.corrections ?? ""} onChange={e => setF({...f, corrections: e.target.value})} /></div>
            </div>
            <Button onClick={submit} className="w-full">Save</Button>
          </div>
        </DialogContent>
      </Dialog>
    }>
      {entries.length === 0 ? <Empty>No activities yet.</Empty> : (
        <ul className="space-y-2">
          {entries.slice(0, 20).map((e: CommEntry) => (
            <li key={e.id} className="flex items-center justify-between text-sm border-b border-border pb-2 last:border-0">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">{e.activity}</Badge>
                  <span className="font-medium">{e.minutes}m</span>
                  {e.videoUrl && <a href={e.videoUrl} target="_blank" rel="noreferrer" className="text-primary"><ExternalLink className="h-3 w-3" /></a>}
                  <span className="text-xs text-muted-foreground">{e.date}</span>
                </div>
                {e.summary && <div className="text-xs text-muted-foreground mt-1 line-clamp-2">{e.summary}</div>}
              </div>
              <Button size="icon" variant="ghost" onClick={() => setEntries((p: CommEntry[]) => p.filter(x => x.id !== e.id))}><Trash2 className="h-3 w-3" /></Button>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

function VocabSection({ vocab, setVocab }: any) {
  const [f, setF] = useState<Omit<VocabEntry, "id">>({ date: today(), word: "", meaning: "", revised: false });
  const add = () => {
    if (!f.word || !f.meaning) return toast.error("Word + meaning required");
    setVocab((p: VocabEntry[]) => [{ id: uid(), ...f }, ...p]);
    setF({ date: today(), word: "", meaning: "", revised: false });
  };
  return (
    <Section title="Vocabulary">
      <div className="grid grid-cols-2 md:grid-cols-5 gap-2 mb-4">
        <Input placeholder="Word" value={f.word} onChange={e => setF({...f, word: e.target.value})} />
        <Input placeholder="Meaning" value={f.meaning} onChange={e => setF({...f, meaning: e.target.value})} />
        <Input placeholder="Example" value={f.example ?? ""} onChange={e => setF({...f, example: e.target.value})} />
        <Input placeholder="Synonym / Antonym" value={f.synonym ?? ""} onChange={e => setF({...f, synonym: e.target.value})} />
        <Button onClick={add}><Plus className="h-4 w-4" />Add</Button>
      </div>
      {vocab.length === 0 ? <Empty>No words yet.</Empty> : (
        <div className="grid md:grid-cols-2 gap-2">
          {vocab.map((v: VocabEntry) => (
            <div key={v.id} className="border border-border rounded-lg p-3 flex justify-between gap-2">
              <div className="min-w-0">
                <div className="font-medium">{v.word} <span className="text-xs text-muted-foreground">— {v.meaning}</span></div>
                {v.example && <div className="text-xs text-muted-foreground italic mt-1">"{v.example}"</div>}
                {v.synonym && <div className="text-xs text-muted-foreground">≈ {v.synonym}</div>}
              </div>
              <div className="flex flex-col gap-1">
                <Button size="sm" variant={v.revised ? "default" : "outline"} onClick={() => setVocab((p: VocabEntry[]) => p.map(x => x.id === v.id ? {...x, revised: !x.revised} : x))}>
                  {v.revised ? "✓" : "Mark"}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setVocab((p: VocabEntry[]) => p.filter(x => x.id !== v.id))}><Trash2 className="h-3 w-3" /></Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </Section>
  );
}

function ReflectionSection({ items, setItems }: any) {
  const [f, setF] = useState<Omit<WeeklyReflection, "id">>({ weekStart: today() });
  const add = () => {
    setItems((p: WeeklyReflection[]) => [{ id: uid(), ...f }, ...p]);
    setF({ weekStart: today() }); toast.success("Saved");
  };
  return (
    <Section title="Weekly reflection">
      <div className="space-y-3 mb-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div><Label>Week start</Label><Input type="date" value={f.weekStart} onChange={e => setF({...f, weekStart: e.target.value})} /></div>
          <div><Label>What improved?</Label><Textarea rows={2} value={f.improved ?? ""} onChange={e => setF({...f, improved: e.target.value})} /></div>
          <div><Label>Biggest challenge?</Label><Textarea rows={2} value={f.challenge ?? ""} onChange={e => setF({...f, challenge: e.target.value})} /></div>
          <div><Label>New habits formed?</Label><Textarea rows={2} value={f.habits ?? ""} onChange={e => setF({...f, habits: e.target.value})} /></div>
          <div><Label>Areas needing work?</Label><Textarea rows={2} value={f.needsWork ?? ""} onChange={e => setF({...f, needsWork: e.target.value})} /></div>
        </div>
        <Button onClick={add}>Save reflection</Button>
      </div>
      {items.length === 0 ? <Empty>No reflections yet.</Empty> : (
        <ul className="space-y-3">
          {items.map((r: WeeklyReflection) => (
            <li key={r.id} className="border border-border rounded-lg p-3 text-sm">
              <div className="text-xs text-muted-foreground mb-1">Week of {r.weekStart}</div>
              {r.improved && <div><b>Improved:</b> {r.improved}</div>}
              {r.challenge && <div><b>Challenge:</b> {r.challenge}</div>}
              {r.habits && <div><b>Habits:</b> {r.habits}</div>}
              {r.needsWork && <div><b>Needs work:</b> {r.needsWork}</div>}
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}
