"use client";

import { useEffect, useRef, useState, type Dispatch, type SetStateAction, type FormEvent } from "react";
import Leaderboard from "./Leaderboard";

type Habit = { id: number; name: string; xp: number; done: boolean };
type Meal = { id: number; name: string; calories: number; protein: number; carbs: number; fats: number };
type Tab = "today" | "workouts" | "leaderboard" | "nutrition";

const box = "rounded-2xl border border-neutral-300 bg-white p-4";
const eyebrow = "text-xs font-bold tracking-widest text-black";
const css = `
.qb button { transition: transform .15s, box-shadow .2s, background-color .2s; }
.qb button:not(:disabled):hover { box-shadow: 0 8px 20px rgb(0 0 0 / .14); transform: translateY(-2px); }
.qb button:not(:disabled):active { transform: scale(.96); }
.qb :focus-visible { outline: 3px solid #000; outline-offset: 2px; }
.qb h1 span { display: inline-block; animation: pop .7s cubic-bezier(.2,1.8,.4,1) backwards; }
.qb .pop { animation: pop .45s cubic-bezier(.2,1.8,.4,1) backwards; }
@keyframes pop { from { opacity: 0; transform: scale(.5); } }
@media (prefers-reduced-motion: reduce) { .qb * { animation: none !important; transition: none !important; } }
`;
const emptyMeal = { name: "", calories: "", protein: "", carbs: "", fats: "" };

const ICONS = {
  today: "M3 11l9-8 9 8M5 10v10h14V10",
  workouts: "M6 6v12M18 6v12M3 9v6M21 9v6M6 12h12",
  leaderboard: "M8 4h8v6a4 4 0 01-8 0V4zM8 6H4a4 4 0 004 4M16 6h4a4 4 0 01-4 4M12 14v6M8 20h8",
  nutrition: "M12 8c-6-4-10 2-7 8 2 5 5 5 7 3 2 2 5 2 7-3 3-6-1-12-7-8zM12 8c0-3 1-5 4-5",
  flame: "M12 3c1 5 7 6 6 12a6 6 0 01-12 0c0-3 2-4 3-6 0 2 1 3 2 3 2-3 1-6 1-9z",
  bolt: "M13 2L4 14h7l-1 8 10-13h-7l0-7z",
};

function Icon({ name, className = "h-5 w-5" }: { name: keyof typeof ICONS; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d={ICONS[name]} />
    </svg>
  );
}

function Progress({ value, target, color = "bg-black" }: { value: number; target: number; color?: string }) {
  return (
    <div className="h-3 w-full overflow-hidden rounded-full bg-neutral-200">
      <div className={`h-full rounded-full transition-all duration-500 ${color}`} style={{ width: `${Math.min((value / target) * 100, 100)}%` }} />
    </div>
  );
}

export default function Page() {
  const [tab, setTab] = useState<Tab>("today");
  const [xp, setXp] = useState(0);
  const [streak, setStreak] = useState(0);
  const [habits, setHabits] = useState<Habit[]>([
    { id: 1, name: "Hit protein goal", xp: 30, done: false },
    { id: 2, name: "10,000 steps", xp: 25, done: false },
    { id: 3, name: "Drink 3L water", xp: 15, done: false },
    { id: 4, name: "Take creatine", xp: 10, done: false },
    { id: 5, name: "Get 8 hours sleep", xp: 20, done: false },
  ]);
  const [routines, setRoutines] = useState<Routine[]>(STARTER);
  const [session, setSession] = useState<Session | null>(null);
  const [meals, setMeals] = useState<Meal[]>([]);
  const [newHabit, setNewHabit] = useState("");
  const [form, setForm] = useState(emptyMeal);
  const [lastWorkout, setLastWorkout] = useState("");
  const [history, setHistory] = useState<{ day: string; volume: number }[]>([]);
  const [premium, setPremium] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const [gain, setGain] = useState(0);
  const previousXp = useRef<number | null>(null);

  useEffect(() => {
    if (!loaded) return;
    if (previousXp.current !== null && xp > previousXp.current) setGain(xp - previousXp.current);
    previousXp.current = xp;
  }, [xp, loaded]);

  useEffect(() => {
    if (!gain) return;
    const timer = setTimeout(() => setGain(0), 1400);
    return () => clearTimeout(timer);
  }, [gain, xp]);

  const mainRef = useRef<HTMLElement>(null);
  const tabs: Tab[] = ["today", "workouts", "leaderboard", "nutrition"];
  const previousTab = useRef(0);

  // Slide the page in from the side you are heading towards
  useEffect(() => {
    const index = tabs.indexOf(tab);
    const from = index > previousTab.current ? 60 : -60;
    const moved = index !== previousTab.current;
    previousTab.current = index;
    if (!moved || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    window.scrollTo({ top: 0 });
    mainRef.current?.animate(
      [{ opacity: 0, transform: `translateX(${from}px)` }, { opacity: 1, transform: "none" }],
      { duration: 380, easing: "cubic-bezier(.2,.8,.2,1)" }
    );
  }, [tab]);

  // Reveal cards and headings as they scroll into view
  useEffect(() => {
    const main = mainRef.current;
    if (!main || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const seen = new WeakSet<Element>();
    const viewer = new IntersectionObserver((entries) => {
      entries.filter((entry) => entry.isIntersecting).forEach(({ target }, i) => {
        viewer.unobserve(target);
        const heading = target.tagName === "H2" || target.tagName === "H3";
        target.animate(
          heading
            ? [
                { opacity: 0, letterSpacing: "0.12em", clipPath: "inset(0 100% 0 0)" },
                { opacity: 1, letterSpacing: "normal", clipPath: "inset(0 0 0 0)" },
              ]
            : [{ opacity: 0, transform: "translateY(36px) scale(.96)" }, { opacity: 1, transform: "none" }],
          { duration: heading ? 800 : 550, delay: i * 70, easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" }
        );
      });
    });
    const watch = () => main.querySelectorAll("section, h2, h3").forEach((el) => {
      if (!seen.has(el)) {
        seen.add(el);
        viewer.observe(el);
      }
    });
    watch();
    const changes = new MutationObserver(watch);
    changes.observe(main, { childList: true, subtree: true });
    return () => {
      viewer.disconnect();
      changes.disconnect();
    };
  }, []);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("QUIETBUILD");
      if (saved) {
        const data = JSON.parse(saved);
        setXp(data.xp ?? 0);
        setStreak(data.streak ?? 0);
        // Ticks and meals start fresh each day
        const newDay = data.day && data.day !== new Date().toDateString();
        setHabits((data.habits ?? []).map((h: Habit) => (newDay ? { ...h, done: false } : h)));
        setRoutines(data.routines ?? STARTER);
        setSession(data.session ?? null);
        setMeals(newDay ? [] : data.meals ?? []);
        setLastWorkout(data.lastWorkout ?? "");
        setHistory(data.history ?? []);
      }
    } catch {
      console.log("Could not load saved progress");
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) {
      localStorage.setItem("QUIETBUILD", JSON.stringify({ xp, streak, habits, routines, session, meals, lastWorkout, history, day: new Date().toDateString() }));
    }
  }, [xp, streak, habits, routines, session, meals, lastWorkout, history, loaded]);

  function toggleHabit(id: number) {
    const habit = habits.find((h) => h.id === id);
    if (!habit) return;
    setHabits((old) => old.map((h) => (h.id === id ? { ...h, done: !habit.done } : h)));
    setXp((old) => Math.max(0, old + (habit.done ? -habit.xp : habit.xp)));
  }

  function addHabit(e: FormEvent) {
    e.preventDefault();
    if (!newHabit.trim()) return;
    setHabits((old) => [...old, { id: Date.now(), name: newHabit.trim(), xp: 15, done: false }]);
    setNewHabit("");
  }

  // Rest days are fine: the streak ends after more than 3 days without a workout
  const streakAlive = lastWorkout !== "" && Date.now() - new Date(lastWorkout).getTime() < 4 * 86400000;
  const liveStreak = streakAlive ? streak : 0;

  function finishWorkout(volume: number) {
    const today = new Date().toDateString();
    setHistory((old) => [...old, { day: today, volume }].slice(-30));
    if (lastWorkout === today) return; // XP and streak count once a day
    setXp((old) => old + 100);
    setStreak(liveStreak + 1);
    setLastWorkout(today);
  }

  const week = Array.from({ length: 7 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - ((date.getDay() + 6) % 7) + i);
    return { letter: "MTWTFSS"[i], trained: history.some((h) => h.day === date.toDateString()) };
  });
  const recent = history.slice(-7);
  const biggest = Math.max(1, ...recent.map((h) => h.volume));

  function addMeal(e: FormEvent) {
    e.preventDefault();
    if (!form.name.trim() || Number(form.calories) <= 0) return;
    setMeals((old) => [...old, {
      id: Date.now(),
      name: form.name.trim(),
      calories: Number(form.calories),
      protein: Number(form.protein) || 0,
      carbs: Number(form.carbs) || 0,
      fats: Number(form.fats) || 0,
    }]);
    setXp((old) => old + 15);
    setForm(emptyMeal);
  }

  const completedHabits = habits.filter((h) => h.done).length;
  const total = (key: "calories" | "protein" | "carbs" | "fats") => meals.reduce((sum, m) => sum + m[key], 0);

  return (
    <div className="qb min-h-screen bg-[#dde1e6] text-black">
      <style>{css}</style>
      {gain > 0 && (
        <div key={xp} role="status" className="pointer-events-none fixed inset-x-0 bottom-24 z-30 flex justify-center">
          <span className="pop rounded-full bg-black px-6 py-3 text-lg font-black text-white shadow-2xl">+{gain} XP</span>
        </div>
      )}
      <div className="mx-auto min-h-screen max-w-5xl border-x border-neutral-300 bg-[#eceef1]">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-neutral-300 bg-white p-5">
          <div>
            <h1 className="text-2xl font-black tracking-tight">QUIETBUILD <span className="text-black">FIT</span></h1>
            <p className="text-xs tracking-widest text-neutral-600">BUILD YOUR STANDARD</p>
          </div>
          <div className="flex gap-2">
            <span className="rounded-full bg-neutral-100 px-3 py-2 text-xs font-bold text-black"><Icon name="flame" className="mr-1 inline h-4 w-4" />{liveStreak}d</span>
            <span className="rounded-full bg-neutral-100 px-3 py-2 text-xs font-bold text-black"><Icon name="bolt" className="mr-1 inline h-4 w-4" /><span key={xp} className="pop inline-block">{xp}</span> XP</span>
          </div>
        </header>


        <main ref={mainRef} className="overflow-x-clip space-y-5 p-4 sm:p-6">
          {tab === "today" && (
            <>
              <section className="rounded-3xl bg-black p-6 text-white shadow-xl">
                <div className="flex items-end justify-between">
                  <p className="text-5xl font-black">Level {Math.floor(xp / 100) + 1}</p>
                  <p className="text-sm text-neutral-300">{100 - (xp % 100)} XP to go</p>
                </div>
                <div className="mt-4 h-3 overflow-hidden rounded-full bg-neutral-700">
                  <div className="h-full rounded-full bg-white transition-all duration-700" style={{ width: `${xp % 100}%` }} />
                </div>
                <button onClick={() => setTab("workouts")} className="mt-5 w-full rounded-xl bg-white p-4 text-lg font-black text-black">
                  {session ? "Resume workout" : "Start workout"}
                </button>
                <p className="mt-3 text-center text-sm text-neutral-300">
                  {lastWorkout === new Date().toDateString() ? "Workout done today" : `${liveStreak} day workout streak`}
                </p>
              </section>
              <section className={box}>
                <h2 className="text-xl font-black">This week</h2>
                <div className="mt-3 flex justify-between">
                  {week.map((d, i) => (
                    <div key={i} className="flex flex-col items-center gap-1 text-xs font-bold">
                      <span aria-label={d.trained ? "Trained" : "No workout"} className={`flex h-9 w-9 items-center justify-center rounded-full ${d.trained ? "pop bg-black text-white" : "bg-neutral-200"}`}>{d.trained ? "✓" : ""}</span>
                      {d.letter}
                    </div>
                  ))}
                </div>
              </section>

              <section className={box}>
                <h2 className="text-xl font-black">Your progress</h2>
                <p className="text-xs text-neutral-600">Total kg lifted in your last 7 workouts</p>
                {recent.length === 0 ? (
                  <p className="mt-4 text-sm">Finish a workout to start your chart.</p>
                ) : (
                  <div className="mt-4 flex h-36 items-end gap-2">
                    {recent.map((h, i) => (
                      <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                        <span className="text-[10px] font-bold">{h.volume.toLocaleString()}</span>
                        <div className="w-full rounded-t-lg bg-black transition-all duration-700" style={{ height: `${(h.volume / biggest) * 80}%`, minHeight: 4 }} />
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className={box}>
                <h2 className="text-xl font-black">Daily habits</h2>
                <p className="mb-3 mt-1 text-sm text-neutral-600">{completedHabits} of {habits.length} done</p>
                <div className="mb-4"><Progress value={completedHabits} target={habits.length || 1} /></div>
                <div className="space-y-2">
                  {habits.map((habit) => (
                    <button key={habit.id} onClick={() => toggleHabit(habit.id)} className={`flex w-full items-center justify-between rounded-xl border p-4 text-left ${habit.done ? "border-black bg-neutral-100" : "border-neutral-300 bg-neutral-100"}`}>
                      <span className="flex items-center gap-3">
                        <span key={String(habit.done)} className={`flex h-7 w-7 items-center justify-center rounded-full border-2 border-black ${habit.done ? "pop bg-black text-white" : ""}`}>{habit.done ? "✓" : ""}</span>
                        <span className={habit.done ? "line-through text-neutral-600" : ""}>{habit.name}</span>
                      </span>
                      <span className="text-xs font-bold text-black">+{habit.xp} XP</span>
                    </button>
                  ))}
                </div>
                <form onSubmit={addHabit} className="mt-4 flex gap-2">
                  <input value={newHabit} onChange={(e) => setNewHabit(e.target.value)} placeholder="Add a new habit..." className="min-w-0 flex-1 rounded-xl border border-neutral-300 bg-neutral-100 p-3 text-sm" />
                  <button className="rounded-xl bg-black px-4 font-black text-white">ADD</button>
                </form>
              </section>
            </>
          )}

          {/* Stays mounted so the rest timer keeps running on other tabs */}
          <div hidden={tab !== "workouts"}>
            <WorkoutBuilder routines={routines} setRoutines={setRoutines} session={session} setSession={setSession} onFinish={finishWorkout} />
          </div>

          {tab === "leaderboard" && <Leaderboard />}

          {tab === "nutrition" && (
            <>
              <section className="flex items-center justify-between gap-3">
                <div>
                  <p className={eyebrow}>NUTRITION TRACKER</p>
                  <h2 className="mt-2 text-3xl font-black">Fuel your progress.</h2>
                </div>
                <button onClick={() => setPremium(!premium)} className="rounded-xl border border-black bg-white p-3 text-xs font-bold text-black">PREMIUM</button>
              </section>

              <section className="grid grid-cols-2 gap-3">
                {[["CALORIES", `${total("calories")} kcal`], ["PROTEIN", `${total("protein")}g`], ["CARBS", `${total("carbs")}g`], ["FATS", `${total("fats")}g`]].map(([label, value]) => (
                  <div key={label} className={box}>
                    <p className="text-xs text-neutral-600">{label}</p>
                    <p className="mt-2 text-2xl font-black">{value}</p>
                  </div>
                ))}
              </section>

              <section className={`${box} space-y-5`}>
                <h3 className="text-xl font-black">Daily macro progress</h3>
                {([
                  ["Calories", "calories", 2500, "bg-black", "kcal"],
                  ["Protein", "protein", 180, "bg-neutral-700", "g"],
                  ["Carbs", "carbs", 250, "bg-neutral-500", "g"],
                  ["Fats", "fats", 80, "bg-neutral-400", "g"],
                ] as const).map(([name, key, target, color, unit]) => (
                  <div key={key}>
                    <div className="mb-2 flex justify-between text-sm">
                      <span className="font-bold">{name}</span>
                      <span className="text-neutral-600">{total(key)} / {target} {unit}</span>
                    </div>
                    <Progress value={total(key)} target={target} color={color} />
                  </div>
                ))}
              </section>

              {premium && (
                <section className="rounded-2xl border border-black bg-white p-5">
                  <h3 className="text-xl font-black text-black">QUIETBUILD PREMIUM</h3>
                  <p className="mt-2 text-sm text-neutral-600">Premium preview:</p>
                  <ul className="mt-3 space-y-2 text-sm">
                    {["Advanced macro tracking", "Personal nutrition targets", "Meal planning", "Food diary", "Nutrition progress reports"].map((item) => <li key={item}>✓ {item}</li>)}
                  </ul>
                  <p className="mt-3 text-xs text-neutral-600">Subscription payments are not connected yet.</p>
                </section>
              )}

              <section className={box}>
                <h3 className="mb-4 text-xl font-black">Add a meal</h3>
                <form onSubmit={addMeal} className="grid grid-cols-2 gap-2">
                  {([["name", "Meal name"], ["calories", "Calories"], ["protein", "Protein (g)"], ["carbs", "Carbs (g)"], ["fats", "Fats (g)"]] as const).map(([key, label]) => (
                    <input
                      key={key}
                      type={key === "name" ? "text" : "number"}
                      min={key === "calories" ? 1 : 0}
                      required={key === "name" || key === "calories"}
                      value={form[key]}
                      onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                      placeholder={label}
                      className={`rounded-xl border border-neutral-300 bg-neutral-100 p-3 text-sm ${key === "name" ? "col-span-2" : ""}`}
                    />
                  ))}
                  <button className="col-span-2 rounded-xl bg-black p-4 font-black text-white">ADD MEAL · +15 XP</button>
                </form>
              </section>

              <section className={box}>
                <h3 className="mb-3 text-xl font-black">Food diary</h3>
                {meals.length === 0 && <p className="text-sm text-neutral-600">No meals logged yet.</p>}
                {meals.map((meal) => (
                  <div key={meal.id} className="mb-2 flex items-center justify-between rounded-xl bg-neutral-100 p-3">
                    <div>
                      <p className="font-bold">{meal.name}</p>
                      <p className="mt-1 text-xs text-neutral-600">{meal.calories} kcal · P {meal.protein}g · C {meal.carbs}g · F {meal.fats}g</p>
                    </div>
                    <button onClick={() => setMeals((old) => old.filter((m) => m.id !== meal.id))} className="text-xs font-bold text-red-600">DELETE</button>
                  </div>
                ))}
              </section>
            </>
          )}
        </main>

        <footer className="border-t border-neutral-300 px-5 pb-28 pt-5 text-center text-xs tracking-widest text-neutral-600">QUIETBUILD · BUILD YOUR STANDARD</footer>
        <nav className="fixed inset-x-0 bottom-0 z-20 mx-auto grid max-w-5xl grid-cols-4 gap-1 border-t border-neutral-300 bg-white p-2">
          <span
            aria-hidden="true"
            className="absolute bottom-2 left-2 top-2 rounded-xl bg-black transition-transform duration-300 ease-out"
            style={{ width: "calc((100% - 1.75rem) / 4)", transform: `translateX(calc(${tabs.indexOf(tab)} * (100% + 0.25rem)))` }}
          />
          {([["today", "Today"], ["workouts", "Workouts"], ["leaderboard", "Ranks"], ["nutrition", "Nutrition"]] as const).map(([id, label]) => (
            <button key={id} onClick={() => setTab(id)} className={`relative flex flex-col items-center gap-1 rounded-xl py-2 text-xs font-bold transition-colors ${tab === id ? "text-white" : "text-neutral-600"}`}>
              <Icon name={id} />
              {label}
            </button>
          ))}
        </nav>
      </div>
    </div>
  );
}



type Entry = { reps: number; weight: number };
type Move = { id: number; name: string; sets: number; rest: number; last?: Entry[]; best?: number };

const bestOf = (m: Move) => Math.max(m.best ?? 0, ...(m.last ?? []).map((s) => s.weight));
type Routine = { id: number; name: string; exercises: Move[] };
type Session = { routineId: number; exercises: (Move & { logged: Entry[] })[] };

const LIBRARY = [
  "Bench Press", "Incline Bench Press", "Dumbbell Bench Press", "Chest Fly", "Push Up", "Dip",
  "Deadlift", "Romanian Deadlift", "Barbell Row", "Seated Cable Row", "Lat Pulldown", "Pull Up",
  "Barbell Shoulder Press", "Dumbbell Shoulder Press", "Lateral Raises", "Face Pull",
  "Barbell Curl", "Dumbbell Curl", "Hammer Curl", "Cable Tricep Pushdown", "Skull Crusher",
  "Squat", "Front Squat", "Leg Press", "Lunge", "Leg Extension", "Leg Curl", "Hip Thrust",
  "Calf Raise", "Plank", "Cable Crunch", "Hanging Leg Raise",
];

const STARTER: Routine[] = [{
  id: 1,
  name: "Upper body",
  exercises: ["Incline Bench Press", "Lat Pulldown", "Lateral Raises", "Cable Tricep Pushdown", "Dumbbell Shoulder Press"]
    .map((name, i) => ({ id: i + 1, name, sets: 3, rest: 90 })),
}];

const input = "w-full min-w-0 rounded-xl border border-neutral-300 bg-neutral-100 p-3 text-sm";
const card = "rounded-2xl border border-neutral-300 bg-white p-4";
const primary = "w-full rounded-xl bg-black p-4 font-black text-white disabled:opacity-40";

type Props = {
  routines: Routine[];
  setRoutines: Dispatch<SetStateAction<Routine[]>>;
  session: Session | null;
  setSession: Dispatch<SetStateAction<Session | null>>;
  onFinish: (volume: number) => void;
};

function WorkoutBuilder({ routines, setRoutines, session, setSession, onFinish }: Props) {
  const [openId, setOpenId] = useState<number | null>(null);
  const [newName, setNewName] = useState("");
  const [search, setSearch] = useState("");
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [left, setLeft] = useState(0);
  const audio = useRef<AudioContext | null>(null);
  const [summary, setSummary] = useState<{ sets: number; volume: number; bests: string[] } | null>(null);
  const [deleting, setDeleting] = useState<number | null>(null);

  const open = routines.find((r) => r.id === openId);
  const query = search.trim();
  const matches = query ? LIBRARY.filter((n) => n.toLowerCase().includes(query.toLowerCase())).slice(0, 6) : [];

  useEffect(() => {
    if (!endsAt) return;
    const timer = setInterval(() => {
      const seconds = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setLeft(seconds);
      if (seconds > 0) return;
      setEndsAt(null);
      if (localStorage.getItem("QB_VIBRATE") !== "off") navigator.vibrate?.([300, 150, 300]);
      const ctx = audio.current;
      if (!ctx || localStorage.getItem("QB_SOUND") === "off") return;
      [0, 0.35, 0.7].forEach((delay) => {
        const beep = ctx.createOscillator();
        beep.frequency.value = 880;
        beep.connect(ctx.destination);
        beep.start(ctx.currentTime + delay);
        beep.stop(ctx.currentTime + delay + 0.2);
      });
    }, 250);
    return () => clearInterval(timer);
  }, [endsAt]);

  function createRoutine() {
    const id = Date.now();
    setRoutines((old) => [...old, { id, name: newName.trim(), exercises: [] }]);
    setNewName("");
    setOpenId(id);
  }

  function changeMoves(change: (moves: Move[]) => Move[]) {
    setRoutines((old) => old.map((r) => (r.id === openId ? { ...r, exercises: change(r.exercises) } : r)));
  }

  function addMove(name: string) {
    changeMoves((moves) => [...moves, { id: Date.now(), name, sets: 3, rest: 90 }]);
    setSearch("");
  }

  function start(routine: Routine) {
    setSummary(null);
    setDrafts({});
    setSession({ routineId: routine.id, exercises: routine.exercises.map((m) => ({ ...m, logged: [] })) });
  }

  function logSet(id: number, rest: number) {
    const reps = Number(drafts[`${id}r`]);
    const weight = Number(drafts[`${id}w`]) || 0;
    setSession((old) => old && {
      ...old,
      exercises: old.exercises.map((m) => (m.id === id ? { ...m, logged: [...m.logged, { reps, weight }] } : m)),
    });
    setDrafts((old) => ({ ...old, [`${id}w`]: "", [`${id}r`]: "" }));
    audio.current ??= new AudioContext();
    audio.current.resume();
    setLeft(rest);
    setEndsAt(rest > 0 ? Date.now() + rest * 1000 : null);
  }

  function endSession(save: boolean) {
    if (save && session) {
      const all = session.exercises.flatMap((m) => m.logged);
      setSummary({
        sets: all.length,
        volume: all.reduce((sum, x) => sum + x.weight * x.reps, 0),
        bests: session.exercises.filter((m) => bestOf(m) > 0 && m.logged.some((x) => x.weight > bestOf(m))).map((m) => m.name),
      });
      setRoutines((old) => old.map((r) => r.id !== session.routineId ? r : {
        ...r,
        exercises: r.exercises.map((m) => {
          const done = session.exercises.find((x) => x.id === m.id);
          return done?.logged.length ? { ...m, last: done.logged, best: Math.max(bestOf(m), ...done.logged.map((x) => x.weight)) } : m;
        }),
      }));
      onFinish(all.reduce((sum, x) => sum + x.weight * x.reps, 0));
    }
    setSession(null);
    setEndsAt(null);
  }

  // 1. Workout in progress
  if (session) {
    const logged = session.exercises.reduce((n, m) => n + m.logged.length, 0);
    return (
      <div className="space-y-4">
        <h2 className="text-3xl font-black">{routines.find((r) => r.id === session.routineId)?.name}</h2>
        <div role="progressbar" aria-label="Sets completed" aria-valuenow={logged} aria-valuemax={session.exercises.reduce((n, m) => n + m.sets, 0)} className="h-3 overflow-hidden rounded-full bg-white">
          <div className="h-full rounded-full bg-black transition-all duration-500" style={{ width: `${(logged / Math.max(1, session.exercises.reduce((n, m) => n + m.sets, 0))) * 100}%` }} />
        </div>

        {endsAt && (
          <div className="sticky top-24 z-10 rounded-2xl bg-black p-4 text-center text-white">
            <p className="text-3xl font-black">Rest {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</p>
            <button onClick={() => setEndsAt(null)} className="text-xs underline">Skip rest</button>
          </div>
        )}

        {session.exercises.map((m) => {
          const set = m.logged.length;
          const previous = m.last?.[Math.min(set, m.last.length - 1)];
          return (
            <section key={m.id} className={`${card} space-y-2`}>
              <p className="font-black">{m.name}</p>
              {m.logged.map((s, i) => (
                <p key={i} className="pop rounded-lg bg-neutral-100 p-2 text-xs font-bold">✓ Set {i + 1}: {s.weight}kg × {s.reps}{bestOf(m) > 0 && s.weight > bestOf(m) && " New best"}</p>
              ))}
              {set < m.sets && (
                <>
                  <p className="text-xs text-neutral-600">
                    Set {set + 1} of {m.sets}{previous && `. Last time: ${previous.weight}kg × ${previous.reps}`}
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    <input type="number" inputMode="decimal" min="0" placeholder="0 kg" aria-label="Weight in kg" value={drafts[`${m.id}w`] ?? ""} onChange={(e) => setDrafts({ ...drafts, [`${m.id}w`]: e.target.value })} className={input} />
                    <input type="number" inputMode="numeric" min="1" placeholder="0 reps" aria-label="Reps" value={drafts[`${m.id}r`] ?? ""} onChange={(e) => setDrafts({ ...drafts, [`${m.id}r`]: e.target.value })} className={input} />
                    <button onClick={() => logSet(m.id, m.rest)} disabled={!(Number(drafts[`${m.id}r`]) > 0)} className="rounded-xl bg-black text-sm font-black text-white disabled:opacity-40">Log set</button>
                  </div>
                </>
              )}
              <button onClick={() => setSession((old) => old && { ...old, exercises: old.exercises.map((x) => (x.id === m.id ? { ...x, sets: x.sets + 1 } : x)) })} className="w-full rounded-xl border border-neutral-300 p-2 text-sm font-bold">+ Add set</button>
            </section>
          );
        })}

        <button onClick={() => endSession(true)} disabled={!logged} className={primary}>Finish workout</button>
        <button onClick={() => endSession(false)} className="w-full p-3 text-sm font-bold text-red-600">Discard workout</button>
      </div>
    );
  }

  // 2. Editing one routine
  if (open) {
    return (
      <div className="space-y-4">
        <button onClick={() => setOpenId(null)} className="text-sm font-bold">← My routines</button>
        <label className="block text-xs text-neutral-600">
          Routine name
          <input
            value={open.name}
            onChange={(e) => setRoutines((old) => old.map((r) => (r.id === open.id ? { ...r, name: e.target.value } : r)))}
            onBlur={() => !open.name.trim() && setRoutines((old) => old.map((r) => (r.id === open.id ? { ...r, name: "My routine" } : r)))}
            className={`${input} mt-1 !text-2xl font-black text-black`}
          />
        </label>

        {open.exercises.map((m) => (
          <section key={m.id} className={`${card} space-y-2`}>
            <div className="flex justify-between gap-3">
              <p className="font-bold">{m.name}</p>
              <button onClick={() => changeMoves((all) => all.filter((x) => x.id !== m.id))} className="text-xs font-bold text-red-600">Remove</button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {([["Sets", "sets"], ["Rest (seconds)", "rest"]] as const).map(([label, key]) => (
                <label key={key} className="text-xs text-neutral-600">
                  {label}
                  <input type="number" min="0" value={m[key] || ""} onChange={(e) => changeMoves((all) => all.map((x) => (x.id === m.id ? { ...x, [key]: Math.max(0, Number(e.target.value)) } : x)))} className={`${input} mt-1`} />
                </label>
              ))}
            </div>
          </section>
        ))}

        <section className={`${card} space-y-3`}>
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search exercises" className={input} />
          <div className="flex flex-wrap gap-2">
            {matches.map((name) => (
              <button key={name} onClick={() => addMove(name)} className="rounded-full border border-neutral-300 px-3 py-2 text-xs font-bold">+ {name}</button>
            ))}
            {query && !LIBRARY.some((n) => n.toLowerCase() === query.toLowerCase()) && (
              <button onClick={() => addMove(query)} className="rounded-full bg-black px-3 py-2 text-xs font-bold text-white">+ Add “{query}” as custom</button>
            )}
          </div>
        </section>

        <button onClick={() => start(open)} disabled={!open.exercises.some((m) => m.sets > 0)} className={primary}>Start routine</button>
      </div>
    );
  }

  // 3. List of routines
  return (
    <div className="space-y-4">
      <h2 className="text-3xl font-black">My routines</h2>

      {summary && (
        <div role="status" className="pop rounded-3xl bg-black p-6 text-white">
          <p className="text-2xl font-black">Workout complete</p>
          <p className="mt-2 text-sm">{summary.sets} sets, {summary.volume.toLocaleString()} kg lifted in total</p>
          {summary.bests.length > 0 && <p className="mt-2 text-sm font-bold">New best: {summary.bests.join(", ")}</p>}
          <button onClick={() => setSummary(null)} className="mt-3 text-xs underline">Close</button>
        </div>
      )}

      {routines.map((r) => (
        <section key={r.id} className={`${card} space-y-3`}>
          <p className="text-xl font-black">{r.name}</p>
          <p className="text-xs text-neutral-600">{r.exercises.map((m) => m.name).join(", ") || "No exercises yet"}</p>
          <div className="flex gap-2">
            <button onClick={() => start(r)} disabled={!r.exercises.some((m) => m.sets > 0)} className="flex-1 rounded-xl bg-black p-3 font-black text-white disabled:opacity-40">Start</button>
            <button onClick={() => setOpenId(r.id)} className="rounded-xl border border-neutral-300 px-4 font-bold">Edit</button>
            <button onClick={() => (deleting === r.id ? setRoutines((old) => old.filter((x) => x.id !== r.id)) : setDeleting(r.id))} onBlur={() => setDeleting(null)} className="px-2 text-xs font-bold text-red-600">{deleting === r.id ? "Tap again" : "Delete"}</button>
          </div>
        </section>
      ))}

      <section className={`${card} space-y-2`}>
        <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="New routine name, e.g. Leg day" className={input} />
        <button onClick={createRoutine} disabled={!newName.trim()} className={primary}>Create routine</button>
      </section>
    </div>
  );
}
