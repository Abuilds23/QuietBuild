"use client";

import { useEffect, useState, type FormEvent } from "react";

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const STEPS = [
  { title: "Welcome to QuietBuild", sample: ["Build your standard"], points: ["Plan workouts and log every set.", "Tick off daily habits and record meals.", "Earn XP as you stay consistent."] },
  { title: "Your Today screen", sample: ["Level 1", "Start workout"], points: ["The black card shows your level. Every 100 XP moves you up one.", "Tap Start workout to jump to your routines.", "The tabs at the bottom take you around the app."] },
  { title: "Daily habits", sample: ["✓ Drink 3L water", "○ 10,000 steps"], points: ["Tap a habit to tick it off and earn its XP. Tap again to undo.", "Type in the box underneath to add your own, worth 15 XP.", "Ticks clear when you open the app on a new day."] },
  { title: "Build a routine", sample: ["Leg day", "+ Squat", "3 sets, 90s rest"], points: ["In Workouts, name a routine and tap Create routine.", "Search for an exercise, or add your own.", "Set the sets and rest time. Tap Edit to rename or change it later."] },
  { title: "Log your workout", sample: ["60 kg × 8 reps", "Rest 1:30"], points: ["Tap Start, then enter weight and reps and tap Log set.", "The rest timer starts by itself. Skip it whenever you like.", "Use + Add set for extra sets, then tap Finish workout."] },
  { title: "Beat your best", sample: ["✓ 65 kg × 8  New best"], points: ["Last time's numbers appear above the boxes.", "Lift heavier than before to earn a New best.", "Your first finished workout of the day gives 100 XP and adds to your streak."] },
  { title: "Food and ranks", sample: ["Protein 40 / 180g", "1. Marcus_Lifts"], points: ["In Nutrition, add meals to total calories and macros. Each earns 15 XP.", "Ranks compares your XP with demo accounts for now.", "Replay this guide any time with the ? button."] },
];

const input = "w-full rounded-xl border border-neutral-300 bg-white p-4 text-base text-black";
const primary = "w-full rounded-xl bg-black p-4 font-black text-white disabled:opacity-40";
const screen = "fixed inset-0 z-50 overflow-y-auto bg-[#dde1e6] p-6 text-black";

export default function Welcome({ children }: { children: React.ReactNode }) {
  const [stage, setStage] = useState<"loading" | "auth" | "tour" | "app">("loading");
  const [seen, setSeen] = useState(false); // has the app been opened before
  const [step, setStep] = useState(0);
  const [signUp, setSignUp] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let done = false;
    try { done = localStorage.getItem("QB_WELCOME") === "done"; } catch {}
    setSeen(done);
    setStage(done ? "app" : "auth");
  }, []);

  function startTour() {
    setStep(0);
    setStage("tour");
  }

  function finish() {
    try { localStorage.setItem("QB_WELCOME", "done"); } catch {}
    setSeen(true);
    setStage("app");
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const res = await fetch(`${URL_}/auth/v1/${signUp ? "signup" : "token?grant_type=password"}`, {
        method: "POST",
        headers: { apikey: KEY!, "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.msg || data.error_description || "That didn't work. Try again.");
      setPassword("");
      if (data.access_token) {
        if (signUp) startTour();
        else finish();
      } else {
        setSignUp(false);
        setMessage("Check your email to confirm your account, then sign in here.");
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Check your connection and try again.");
    }
    setBusy(false);
  }

  if (stage === "loading") return <div className={screen} />;

  const current = STEPS[step];

  return (
    <>
      {seen && children}

      {stage === "app" && (
        <button onClick={startTour} aria-label="How it works" className="fixed bottom-24 right-4 z-30 h-11 w-11 rounded-full border border-neutral-300 bg-white text-lg font-black text-black shadow-lg">?</button>
      )}

      {stage === "auth" && (
        <main className={screen}>
          <div className="mx-auto flex min-h-full max-w-sm flex-col justify-center gap-5">
            <div className="text-center">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-black text-3xl font-black text-white">QB</div>
              <h1 className="mt-4 text-3xl font-black">QUIETBUILD FIT</h1>
              <p className="mt-1 text-neutral-600">{signUp ? "Create your account to get started." : "Welcome back."}</p>
            </div>

            {URL_ && KEY ? (
              <>
                <div className="grid grid-cols-2 gap-1 rounded-2xl bg-white p-1">
                  {[true, false].map((up) => (
                    <button key={String(up)} onClick={() => { setSignUp(up); setMessage(""); }} className={`rounded-xl p-3 text-sm font-bold ${signUp === up ? "bg-black text-white" : "text-neutral-600"}`}>
                      {up ? "Sign up" : "Sign in"}
                    </button>
                  ))}
                </div>
                <form onSubmit={submit} className="space-y-3">
                  <input type="email" required autoComplete="email" placeholder="Email" aria-label="Email" value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
                  <input type={show ? "text" : "password"} required minLength={signUp ? 8 : undefined} autoComplete={signUp ? "new-password" : "current-password"} placeholder={signUp ? "Password (8+ characters)" : "Password"} aria-label="Password" value={password} onChange={(e) => setPassword(e.target.value)} className={input} />
                  <button type="button" onClick={() => setShow(!show)} className="text-sm underline">{show ? "Hide password" : "Show password"}</button>
                  {message && <p role="alert" className="rounded-xl bg-white p-3 text-sm font-bold">{message}</p>}
                  <button disabled={busy} className={primary}>{busy ? "Please wait…" : signUp ? "Create account" : "Sign in"}</button>
                </form>
              </>
            ) : (
              <p className="rounded-xl bg-white p-4 text-center text-sm">Accounts aren’t switched on yet.</p>
            )}

            <button onClick={startTour} className="p-2 text-sm font-bold underline">Continue as guest</button>
          </div>
        </main>
      )}

      {stage === "tour" && (
        <main className={screen}>
          <div className="mx-auto flex min-h-full max-w-sm flex-col gap-5">
            <div className="flex items-center justify-between text-sm font-bold">
              <span>Step {step + 1} of {STEPS.length}</span>
              <button onClick={finish} className="underline">Skip</button>
            </div>
            <div className="flex gap-1">
              {STEPS.map((s, i) => <span key={s.title} className={`h-2 flex-1 rounded-full transition-colors ${i <= step ? "bg-black" : "bg-white"}`} />)}
            </div>

            <div key={step} className="flex-1 space-y-5" style={{ animation: "tour .35s ease-out" }}>
              <style>{"@keyframes tour { from { opacity: 0; transform: translateX(30px); } } @media (prefers-reduced-motion: reduce) { @keyframes tour { from { opacity: 1; } } }"}</style>
              <div aria-hidden="true" className="space-y-2 rounded-3xl bg-black p-6">
                {current.sample.map((line) => <p key={line} className="rounded-xl bg-white p-3 text-center font-black">{line}</p>)}
              </div>
              <h2 className="text-3xl font-black">{current.title}</h2>
              <ul className="space-y-3">
                {current.points.map((point) => <li key={point} className="rounded-2xl bg-white p-4 text-sm">{point}</li>)}
              </ul>
            </div>

            <div className="flex gap-2">
              {step > 0 && <button onClick={() => setStep(step - 1)} className="rounded-xl bg-white px-6 font-bold">Back</button>}
              <button onClick={() => (step === STEPS.length - 1 ? finish() : setStep(step + 1))} className={primary}>
                {step === STEPS.length - 1 ? "Let’s train" : "Next"}
              </button>
            </div>
          </div>
        </main>
      )}
    </>
  );
}
