"use client";

import { useEffect, useState, type FormEvent } from "react";

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

type Row = { user_id: string; name: string; day: string; steps: number };

const isoDay = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const input = "w-full rounded-xl border border-neutral-300 bg-neutral-100 p-3 text-base";
const card = "rounded-2xl border border-neutral-300 bg-white p-4";

export default function Leaderboard() {
  const [auth, setAuth] = useState<{ token: string; id: string } | null>(null);
  const [status, setStatus] = useState("Loading…");
  const [rows, setRows] = useState<Row[]>([]);
  const [range, setRange] = useState<"today" | "week">("week");
  const [name, setName] = useState("");
  const [steps, setSteps] = useState("");

  const today = isoDay(new Date());

  async function load(token: string) {
    const monday = new Date();
    monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
    const res = await fetch(`${URL_}/rest/v1/steps?day=gte.${isoDay(monday)}&select=user_id,name,day,steps&order=day.desc&limit=1000`, {
      headers: { apikey: KEY!, Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error();
    setRows(await res.json());
    setStatus("");
  }

  useEffect(() => {
    async function connect() {
      const saved = localStorage.getItem("QB_AUTH");
      if (!URL_ || !KEY || !saved) return setStatus("signin");
      const res = await fetch(`${URL_}/auth/v1/token?grant_type=refresh_token`, {
        method: "POST",
        headers: { apikey: KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: saved }),
      });
      if (!res.ok) return setStatus("signin");
      const data = await res.json();
      localStorage.setItem("QB_AUTH", data.refresh_token);
      setName(localStorage.getItem("QB_NAME") ?? "");
      setAuth({ token: data.access_token, id: data.user.id });
      await load(data.access_token);
    }
    connect().catch(() => setStatus("Couldn’t load the leaderboard. Check your connection and try again."));
  }, []);

  function signIn() {
    localStorage.removeItem("QB_WELCOME");
    window.location.reload();
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!auth || !name.trim()) return;
    setStatus("Saving…");
    try {
      const res = await fetch(`${URL_}/rest/v1/steps?on_conflict=user_id,day`, {
        method: "POST",
        headers: { apikey: KEY!, Authorization: `Bearer ${auth.token}`, "Content-Type": "application/json", Prefer: "resolution=merge-duplicates" },
        body: JSON.stringify({ user_id: auth.id, day: today, name: name.trim(), steps: Math.round(Number(steps)) }),
      });
      if (!res.ok) throw new Error();
      localStorage.setItem("QB_NAME", name.trim());
      setSteps("");
      await load(auth.token);
    } catch {
      setStatus("That didn’t save. Reopen this tab and try again.");
    }
  }

  const totals = new Map<string, { name: string; steps: number }>();
  rows.filter((r) => range === "week" || r.day === today).forEach((r) => {
    const person = totals.get(r.user_id) ?? { name: r.name, steps: 0 };
    person.steps += r.steps;
    totals.set(r.user_id, person);
  });
  const ranked = [...totals].sort((a, b) => b[1].steps - a[1].steps);

  if (status === "signin") {
    return (
      <div className={`${card} space-y-3 text-center`}>
        <h2 className="text-2xl font-black">Step leaderboard</h2>
        <p className="text-sm text-neutral-600">Sign in to compare your steps with other people.</p>
        <button onClick={signIn} className="w-full rounded-xl bg-black p-4 font-black text-white">Sign in</button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-3xl font-black">Step leaderboard</h2>

      {auth && (
        <form onSubmit={save} className={`${card} space-y-2`}>
          <input required maxLength={20} placeholder="Nickname (everyone sees this)" aria-label="Nickname" value={name} onChange={(e) => setName(e.target.value)} className={input} />
          <input required type="number" inputMode="numeric" min="0" max="100000" placeholder="Today's steps so far" aria-label="Today's steps" value={steps} onChange={(e) => setSteps(e.target.value)} className={input} />
          <button className="w-full rounded-xl bg-black p-3 font-black text-white">Save steps</button>
          <p className="text-xs text-neutral-600">Find your total in Apple Health or your phone’s step counter.</p>
        </form>
      )}

      <div className="grid grid-cols-2 gap-1 rounded-2xl bg-white p-1">
        {(["today", "week"] as const).map((r) => (
          <button key={r} onClick={() => setRange(r)} className={`rounded-xl p-3 text-sm font-bold ${range === r ? "bg-black text-white" : "text-neutral-600"}`}>
            {r === "today" ? "Today" : "This week"}
          </button>
        ))}
      </div>

      {status && <p role="status" className="text-sm font-bold">{status}</p>}
      {!status && ranked.length === 0 && <p className="text-sm text-neutral-600">No steps yet. Be the first.</p>}

      {ranked.map(([id, person], i) => (
        <div key={id} className={`flex items-center justify-between rounded-2xl p-4 ${id === auth?.id ? "bg-black text-white" : "bg-white"}`}>
          <span className="font-black">{["🥇", "🥈", "🥉"][i] ?? i + 1} <span className="ml-2">{person.name}</span></span>
          <span className="font-black">{person.steps.toLocaleString()}</span>
        </div>
      ))}
    </div>
  );
}
