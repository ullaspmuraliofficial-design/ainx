"use client";
import { useEffect, useState } from "react";

const ENDPOINT = "/api/chat"; // change to your existing assistant route
const LANGS = [
  ["en-US", "English"], ["ml-IN", "മലയാളം"], ["hi-IN", "हिन्दी"],
  ["ta-IN", "தமிழ்"], ["ar-AE", "العربية"], ["ur-PK", "اردو"],
  ["fr-FR", "Français"], ["ru-RU", "Русский"], ["zh-CN", "中文"],
];
type Msg = { role: "user" | "assistant"; content: string };
type Mode = "idle" | "listening" | "thinking" | "speaking";

export default function Layela() {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>("idle");
  const [lang, setLang] = useState("en-US");
  const [log, setLog] = useState<Msg[]>([]);

  useEffect(() => {
    const l = navigator.language;
    if (LANGS.some(([c]) => c.startsWith(l.split("-")[0]))) setLang(l);
    speechSynthesis.getVoices(); // warm up the voice list
  }, []);

  const speak = (text: string) => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    const v = speechSynthesis.getVoices()
      .find((x) => x.lang.startsWith(lang.split("-")[0]));
    if (v) u.voice = v;
    u.onstart = () => setMode("speaking");
    u.onend = () => setMode("idle");
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  };

  const ask = async (text: string) => {
    const next: Msg[] = [...log, { role: "user", content: text }];
    setLog(next);
    setMode("thinking");
    try {
      const r = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next, lang, assistant: "Layela" }),
      });
      const { reply } = await r.json();
      setLog([...next, { role: "assistant", content: reply }]);
      speak(reply);
    } catch {
      setMode("idle");
    }
  };

  const listen = () => {
    const SR = (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;
    if (!SR) return alert("Voice input needs Chrome.");
    speechSynthesis.cancel();
    const rec = new SR();
    rec.lang = lang;
    rec.onstart = () => setMode("listening");
    rec.onresult = (e: any) => ask(e.results[0][0].transcript);
    rec.onerror = () => setMode("idle");
    rec.onend = () => setMode((m) => (m === "listening" ? "idle" : m));
    rec.start();
  };

  return (
    <>
      <button className={`ly-orb ${mode}`} aria-label="Talk to Layela"
        onClick={() => (open ? listen() : setOpen(true))} />
      {open && (
        <div className="ly-panel">
          <header>
            <strong>Layela</strong>
            <select value={lang} onChange={(e) => setLang(e.target.value)}>
              {LANGS.map(([c, n]) => <option key={c} value={c}>{n}</option>)}
            </select>
            <button onClick={() => { speechSynthesis.cancel(); setOpen(false); }}>×</button>
          </header>
          <div className="ly-log">
            {log.length === 0 && <p className="ly-hint">Tap the orb and speak.</p>}
            {log.map((m, i) => <p key={i} className={m.role}>{m.content}</p>)}
          </div>
          <small>{mode === "idle" ? "AI assistant, it can make mistakes" : mode + "…"}</small>
        </div>
      )}
      <style jsx global>{`
        .ly-orb{position:fixed;right:20px;bottom:88px;width:60px;height:60px;border:0;
          border-radius:50%;z-index:60;cursor:pointer;
          background:conic-gradient(from 0deg,#111,#c9a36a,#f6f5f1,#111);
          box-shadow:0 8px 30px rgba(0,0,0,.25);animation:ly-spin 8s linear infinite}
        .ly-orb.listening{animation:ly-spin 1.2s linear infinite,ly-pulse 1s ease-in-out infinite}
        .ly-orb.thinking{animation:ly-spin .6s linear infinite}
        .ly-orb.speaking{animation:ly-spin 3s linear infinite,ly-pulse .5s ease-in-out infinite}
        @keyframes ly-spin{to{transform:rotate(360deg)}}
        @keyframes ly-pulse{50%{box-shadow:0 0 0 18px rgba(201,163,106,.25)}}
        .ly-panel{position:fixed;right:16px;left:16px;bottom:160px;max-width:380px;
          margin-left:auto;z-index:60;padding:14px;border-radius:20px;
          background:rgba(246,245,241,.86);backdrop-filter:blur(18px);
          box-shadow:0 20px 60px rgba(0,0,0,.2);animation:ly-in .35s cubic-bezier(.2,.8,.2,1)}
        @keyframes ly-in{from{opacity:0;transform:translateY(16px) scale(.96)}}
        .ly-panel header{display:flex;gap:8px;align-items:center}
        .ly-panel header strong{flex:1}
        .ly-log{max-height:40vh;overflow:auto;margin:10px 0}
        .ly-log p{padding:8px 12px;border-radius:14px;margin:6px 0;width:fit-content;max-width:85%}
        .ly-log .user{background:#111;color:#fff;margin-left:auto}
        .ly-log .assistant{background:#fff}
        .ly-hint,.ly-panel small{opacity:.6}
      `}</style>
    </>
  );
}