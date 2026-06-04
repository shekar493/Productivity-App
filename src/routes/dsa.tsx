import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { today } from "@/lib/storage";
import type { DSAEntry } from "@/lib/types";
import { fetchDSAProblems, createDSAProblem, deleteDSAProblem, reviseDSAProblem } from "@/lib/api/dsa.functions";
import { PageHeader, StatCard, Section, Empty } from "@/components/ui-bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { BarChart, Bar, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid, PieChart, Pie, Cell, Legend } from "recharts";
import { Plus, ExternalLink, RefreshCw, Trash2, Loader } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/dsa")({
  head: () => ({ meta: [{ title: "DSA Tracker — Personal OS" }] }),
  component: DSA,
});

const PATTERNS = ["Sliding Window","Two Pointer","Binary Search","DFS","BFS","Dynamic Programming","Greedy","Monotonic Stack","Backtracking","Union Find","Graph","Hashing","Sorting","Bit Manipulation","Other"];
const PLATFORMS = ["Leetcode","GFG","Codeforces","HackerRank","Custom"] as const;
const DIFFS = ["Easy","Medium","Hard"] as const;
const STATUSES = ["Solved Alone","Solved With Hint","Editorial Needed","Could Not Solve"] as const;

const empty: Omit<DSAEntry, "id"> = {
  date: today(), platform: "Leetcode", questionName: "", questionLink: "",
  difficulty: "Medium", topic: "", pattern: "Other", timeTaken: 20,
  solvedStatus: "Solved Alone", confidence: 7, revisionCount: 0,
};

function DSA() {
  const [items, setItems] = useState<DSAEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Omit<DSAEntry, "id">>(empty);

  // Fetch problems on mount
  useEffect(() => {
    const loadProblems = async () => {
      try {
        setLoading(true);
        const data = await fetchDSAProblems();
        setItems(data);
      } catch (error) {
        toast.error("Failed to load problems");
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    loadProblems();
  }, []);

  const submit = async () => {
    if (!form.questionName.trim()) { toast.error("Question name required"); return; }
    try {
      setSubmitting(true);
      const newEntry = await createDSAProblem(form);
      setItems((prev) => [newEntry, ...prev]);
      toast.success("Problem logged");
      setForm(empty);
      setOpen(false);
    } catch (error) {
      toast.error("Failed to create problem");
      console.error(error);
    } finally {
      setSubmitting(false);
    }
  };

  const remove = async (id: string) => {
    try {
      await deleteDSAProblem(id);
      setItems((p) => p.filter((x) => x.id !== id));
      toast.success("Problem deleted");
    } catch (error) {
      toast.error("Failed to delete problem");
      console.error(error);
    }
  };

  const revise = async (id: string) => {
    try {
      const updated = await reviseDSAProblem(id);
      setItems((p) => p.map((x) => (x.id === id ? updated : x)));
      toast.success("Problem revised");
    } catch (error) {
      toast.error("Failed to revise problem");
      console.error(error);
    }
  };

  // Analytics
  const totalTimeToday = items.filter((x) => x.date === today()).reduce((s, x) => s + x.timeTaken, 0);
  const successRate = items.length
    ? Math.round((items.filter((x) => x.solvedStatus === "Solved Alone").length / items.length) * 100)
    : 0;
  const avgTime = items.length ? Math.round(items.reduce((s, x) => s + x.timeTaken, 0) / items.length) : 0;

  const diffData = DIFFS.map((d) => ({ name: d, value: items.filter((x) => x.difficulty === d).length }));
  const patternData = PATTERNS.map((p) => ({
    pattern: p,
    solved: items.filter((x) => x.pattern === p && x.solvedStatus === "Solved Alone").length,
    failed: items.filter((x) => x.pattern === p && x.solvedStatus === "Could Not Solve").length,
  })).filter((d) => d.solved + d.failed > 0);

  const last7 = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i));
    const key = d.toISOString().slice(0, 10);
    return { day: key.slice(5), count: items.filter((x) => x.date === key).length };
  });

  const needsRevision = items.filter((x) => x.confidence <= 5 || x.solvedStatus !== "Solved Alone").slice(0, 8);
  const COLORS = ["var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];

  return (
    <div className="space-y-6">
      <PageHeader
        title="DSA Tracker"
        description="Log every problem. Capture learning. Build patterns."
        action={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button disabled={loading}><Plus className="h-4 w-4 mr-1" />{loading ? "Loading..." : "Log problem"}</Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader><DialogTitle>New DSA problem</DialogTitle></DialogHeader>
              <DSAForm form={form} setForm={setForm} onSubmit={submit} loading={submitting} />
            </DialogContent>
          </Dialog>
        }
      />

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <StatCard label="Total problems" value={items.length} />
            <StatCard label="Success rate" value={`${successRate}%`} accent="text-success" />
            <StatCard label="Avg solve time" value={`${avgTime}m`} />
            <StatCard label="Time today" value={`${totalTimeToday}m`} sub="across all problems" />
          </div>

          <div className="grid lg:grid-cols-2 gap-4">
            <Section title="Weekly progress">
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={last7}>
                    <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
                    <XAxis dataKey="day" stroke="var(--muted-foreground)" fontSize={11} />
                    <YAxis stroke="var(--muted-foreground)" fontSize={11} />
                    <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8 }} />
                    <Bar dataKey="count" fill="var(--chart-1)" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Section>

            <Section title="Difficulty distribution">
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={diffData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70} label>
                      {diffData.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
                    </Pie>
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </Section>
          </div>

          <Section title="Pattern performance">
            {patternData.length === 0 ? <Empty>Log problems to see your pattern strengths.</Empty> : (
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={patternData} layout="vertical">
                    <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
                    <XAxis type="number" stroke="var(--muted-foreground)" fontSize={11} />
                    <YAxis type="category" dataKey="pattern" stroke="var(--muted-foreground)" fontSize={11} width={120} />
                    <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8 }} />
                    <Legend />
                    <Bar dataKey="solved" stackId="a" fill="var(--chart-3)" name="Solved" />
                    <Bar dataKey="failed" stackId="a" fill="var(--chart-5)" name="Failed" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Section>

          <Section title="Needs revision">
            {needsRevision.length === 0 ? <Empty>You're on top of everything 💪</Empty> : (
              <ul className="space-y-2">
                {needsRevision.map((x) => (
                  <li key={x.id} className="flex items-center justify-between gap-2 text-sm border-b border-border pb-2 last:border-0">
                    <div className="min-w-0">
                      <div className="font-medium truncate">{x.questionName}</div>
                      <div className="text-xs text-muted-foreground">{x.topic} · confidence {x.confidence}/10 · revised {x.revisionCount}×</div>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => revise(x.id)}><RefreshCw className="h-3 w-3 mr-1" />Revise</Button>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section title="All problems">
            {items.length === 0 ? <Empty>No problems yet. Log your first!</Empty> : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-left text-xs uppercase text-muted-foreground">
                    <tr><th className="py-2 pr-2">Date</th><th className="pr-2">Problem</th><th className="pr-2">Pattern</th><th className="pr-2">Diff</th><th className="pr-2">Time</th><th className="pr-2">Status</th><th className="pr-2">Conf</th><th className="pr-2">Rev</th><th></th></tr>
                  </thead>
                  <tbody>
                    {items.map((x) => (
                      <tr key={x.id} className="border-t border-border">
                        <td className="py-2 pr-2 text-xs text-muted-foreground">{x.date}</td>
                        <td className="pr-2">
                          <div className="flex items-center gap-1">
                            <span className="font-medium">{x.questionName}</span>
                            {x.questionLink && <a href={x.questionLink} target="_blank" rel="noreferrer" className="text-primary"><ExternalLink className="h-3 w-3" /></a>}
                          </div>
                          <div className="text-xs text-muted-foreground">{x.platform} · {x.topic}</div>
                        </td>
                        <td className="pr-2"><Badge variant="secondary">{x.pattern}</Badge></td>
                        <td className="pr-2">
                          <Badge className={x.difficulty === "Easy" ? "bg-success/20 text-success" : x.difficulty === "Hard" ? "bg-destructive/20 text-destructive" : "bg-warning/20 text-warning"} variant="outline">{x.difficulty}</Badge>
                        </td>
                        <td className="pr-2">{x.timeTaken}m</td>
                        <td className="pr-2 text-xs">{x.solvedStatus}</td>
                        <td className="pr-2">{x.confidence}</td>
                        <td className="pr-2">{x.revisionCount}</td>
                        <td>
                          <Button size="icon" variant="ghost" onClick={() => remove(x.id)}><Trash2 className="h-3 w-3" /></Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Section>
        </>
      )}
    </div>
  );
}

function DSAForm({ form, setForm, onSubmit, loading }: { form: Omit<DSAEntry, "id">; setForm: any; onSubmit: () => void; loading?: boolean }) {
  const u = (k: keyof typeof form, v: any) => setForm({ ...form, [k]: v });
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div><Label>Date</Label><Input type="date" value={form.date} onChange={(e) => u("date", e.target.value)} disabled={loading} /></div>
        <div><Label>Platform</Label>
          <Select value={form.platform} onValueChange={(v) => u("platform", v)} disabled={loading}>
            <SelectTrigger disabled={loading}><SelectValue /></SelectTrigger>
            <SelectContent>{PLATFORMS.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      </div>
      <div><Label>Question name *</Label><Input value={form.questionName} onChange={(e) => u("questionName", e.target.value)} disabled={loading} /></div>
      <div><Label>Link</Label><Input value={form.questionLink} onChange={(e) => u("questionLink", e.target.value)} placeholder="https://..." disabled={loading} /></div>
      <div className="grid grid-cols-3 gap-3">
        <div><Label>Difficulty</Label>
          <Select value={form.difficulty} onValueChange={(v) => u("difficulty", v)} disabled={loading}>
            <SelectTrigger disabled={loading}><SelectValue /></SelectTrigger>
            <SelectContent>{DIFFS.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div><Label>Topic</Label><Input value={form.topic} onChange={(e) => u("topic", e.target.value)} placeholder="Arrays" disabled={loading} /></div>
        <div><Label>Pattern</Label>
          <Select value={form.pattern} onValueChange={(v) => u("pattern", v)} disabled={loading}>
            <SelectTrigger disabled={loading}><SelectValue /></SelectTrigger>
            <SelectContent>{PATTERNS.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div><Label>Time (min)</Label><Input type="number" value={form.timeTaken} onChange={(e) => u("timeTaken", +e.target.value)} disabled={loading} /></div>
        <div><Label>Status</Label>
          <Select value={form.solvedStatus} onValueChange={(v) => u("solvedStatus", v)} disabled={loading}>
            <SelectTrigger disabled={loading}><SelectValue /></SelectTrigger>
            <SelectContent>{STATUSES.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div><Label>Confidence (1-10)</Label><Input type="number" min={1} max={10} value={form.confidence} onChange={(e) => u("confidence", +e.target.value)} disabled={loading} /></div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div><Label>What did I learn?</Label><Textarea rows={2} value={form.learned ?? ""} onChange={(e) => u("learned", e.target.value)} disabled={loading} /></div>
        <div><Label>Key observation</Label><Textarea rows={2} value={form.keyObservation ?? ""} onChange={(e) => u("keyObservation", e.target.value)} disabled={loading} /></div>
        <div><Label>Important trick</Label><Textarea rows={2} value={form.importantTrick ?? ""} onChange={(e) => u("importantTrick", e.target.value)} disabled={loading} /></div>
        <div><Label>Common mistake</Label><Textarea rows={2} value={form.commonMistake ?? ""} onChange={(e) => u("commonMistake", e.target.value)} disabled={loading} /></div>
        <div><Label>Edge cases</Label><Textarea rows={2} value={form.edgeCases ?? ""} onChange={(e) => u("edgeCases", e.target.value)} disabled={loading} /></div>
        <div><Label>Interview relevance</Label><Textarea rows={2} value={form.interviewRelevance ?? ""} onChange={(e) => u("interviewRelevance", e.target.value)} disabled={loading} /></div>
        <div><Label>Articles read</Label><Textarea rows={2} value={form.articles ?? ""} onChange={(e) => u("articles", e.target.value)} disabled={loading} /></div>
        <div><Label>Videos watched</Label><Textarea rows={2} value={form.videos ?? ""} onChange={(e) => u("videos", e.target.value)} disabled={loading} /></div>
      </div>
      <Button onClick={onSubmit} className="w-full" disabled={loading}>{loading ? "Saving..." : "Save"}</Button>
    </div>
  );
}
