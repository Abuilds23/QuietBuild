"use client";

import { useEffect, useState, type FormEvent } from "react";

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const row = "w-full rounded-xl bg-white p-4 text-left font-bold";
const input = "w-full rounded-xl border border-neutral-300 bg-white p-3 text-base";

export default function Settings({ onTour }: { onTour: () => void }) {
  const [open, setOpen] = useState(false);
  const [account, setAccount] = useState("Checking…");
  const [token, setToken] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [sound, setSound] = useState(true);
  const [vibrate, setVibrate] = useState(true);
  const [message, setMessage] = useState("");
  const [confirmClear, setConfirmClear] = useState(false);

  // A short click and buzz on every button, following the switches below
  useEffect(() => {
    let ctx: AudioContext | null = null;
    function tap(e: MouseEvent) {
           if (localStorage.getItem("QB_VIBRATE") !== "off") navigator.vibrate?.(30);
      if (!(e.target as Element).closest("button")) return;
      if (localStorage.getItem("QB_SOUND") === "off") return;
      ctx ??= new AudioContext();
      ctx.resume();
      const tone = ctx.createOscillator();
      const volume = ctx.createGain();
           tone.frequency.value = 900;
      volume.gain.setValueAtTime(0.5, ctx.currentTime);
      volume.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
      tone.connect(volume).connect(ctx.destination);
      tone.start();
      tone.stop(ctx.currentTime + 0.08);
    }
    document.addEventListener("click", tap, true);
    return () => {
      document.removeEventListener("click", tap, true);
      ctx?.close();
    };
  }, []);

  async function show() {
    setOpen(true);
    setMessage("");
    setConfirmClear(false);
    setName(localStorage.getItem("QB_NAME") ?? "");
    setSound(localStorage.getItem("QB_SOUND") !== "off");
    setVibrate(localStorage.getItem("QB_VIBRATE") !== "off");
    const saved = localStorage.getItem("QB_AUTH");
    if (!saved) return setAccount("Not signed in");
    try {
      const res = await fetch(`${URL_}/auth/v1/token?grant_type=refresh_token`, {
        method: "POST",
        headers: { apikey: KEY!, "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: saved }),
      });
      if (!res.ok) return setAccount("Not signed in");
      const data = await res.json();
      localStorage.setItem("QB_AUTH", data.refresh_token);
      setToken(data.access_token);
      setAccount(`Signed in as ${data.user.email}`);
    } catch {
      setAccount("Couldn’t check your account. Are you online?");
    }
  }

  // Used for both signing out and switching account
  function leave() {
    localStorage.removeItem("QB_AUTH");
    localStorage.removeItem("QB_NAME");
    localStorage.removeItem("QB_WELCOME");
    window.location.reload();
  }

  async function changePassword(e: FormEvent) {
    e.preventDefault();
    try {
      const res = await fetch(`${URL_}/auth/v1/user`, {
        method: "PUT",
        headers: { apikey: KEY!, Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) return setMessage(data.msg || "Couldn’t change your password.");
      setPassword("");
      setMessage("Password changed.");
    } catch {
      setMessage("Couldn’t change your password. Are you online?");
    }
  }

  function toggle(key: string, on: boolean, set: (value: boolean) => void) {
    localStorage.setItem(key, on ? "on" : "off");
    set(on);
  }

  return (
    <>
      <button onClick={show} aria-label="Settings" className="fixed bottom-24 right-4 z-30 h-12 w-12 rounded-full border border-neutral-300 bg-white text-2xl text-black shadow-lg">⚙</button>

      {open && (
        <div role="dialog" aria-label="Settings" className="fixed inset-0 z-40 overflow-y-auto bg-[#dde1e6] p-6 text-black">
          <div className="mx-auto max-w-sm space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-3xl font-black">Settings</h2>
              <button onClick={() => setOpen(false)} className="font-bold underline">Done</button>
            </div>

            <p className="pt-3 text-sm font-bold">Account</p>
            <p className="break-all text-sm text-neutral-600">{account}</p>
            <button onClick={leave} className={row}>{token ? "Sign out" : "Sign in"}</button>

            {token && (
              <>
                <input maxLength={20} placeholder="Leaderboard nickname" aria-label="Leaderboard nickname" value={name} onChange={(e) => { setName(e.target.value); localStorage.setItem("QB_NAME", e.target.value); }} className={input} />
                <p className="text-xs text-neutral-600">A new nickname shows after you next save your steps.</p>
                <form onSubmit={changePassword} className="space-y-2">
                  <input type="password" required minLength={8} autoComplete="new-password" placeholder="New password (8+ characters)" aria-label="New password" value={password} onChange={(e) => setPassword(e.target.value)} className={input} />
                  <button className="w-full rounded-xl bg-black p-3 font-black text-white">Change password</button>
                </form>
              </>
            )}
            {message && <p role="status" className="text-sm font-bold">{message}</p>}

            <p className="pt-3 text-sm font-bold">Sound and vibration</p>
            <button onClick={() => toggle("QB_SOUND", !sound, setSound)} className={row}>Sound: {sound ? "On" : "Off"}</button>
            <button onClick={() => toggle("QB_VIBRATE", !vibrate, setVibrate)} className={row}>Vibration: {vibrate ? "On" : "Off"}</button>

            <p className="pt-3 text-sm font-bold">App</p>
            <button onClick={() => { setOpen(false); onTour(); }} className={row}>Replay tutorial</button>
            <button onClick={() => { if (!confirmClear) return setConfirmClear(true); localStorage.removeItem("QUIETBUILD"); window.location.reload(); }} className={`${row} text-red-600`}>
              {confirmClear ? "Tap again to erase workouts, habits and meals" : "Reset data on this device"}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
