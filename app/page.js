"use client";
import { useEffect, useState, useCallback } from "react";

const PUB = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
const TYPES = { above: "Price goes above", below: "Price goes below", drop: "Drops by %", rise: "Rises by %", spread: "Differs from market by %" };
const PRESETS = [["Drop 5% / 15m", "drop", 5, 15], ["Drop 10% / 15m", "drop", 10, 15], ["Rise 5% / 15m", "rise", 5, 15]];
const usd = (n) => (n == null ? "—" : "$" + Number(n).toFixed(6));
const pc = (n) => (n == null ? "—" : (n > 0 ? "+" : "") + Number(n).toFixed(2) + "%");
const u8 = (s) => { const p = "=".repeat((4 - (s.length % 4)) % 4); return Uint8Array.from([...atob((s + p).replace(/-/g, "+").replace(/_/g, "/"))].map((c) => c.charCodeAt(0))); };
const ago = (t) => { if (!t) return "never"; const s = Math.max(0, Math.round((Date.now() - t) / 1000)); return s < 60 ? s + "s ago" : Math.round(s / 60) + "m ago"; };
const describe = (a) => a.type === "above" ? `Above ${usd(a.target)}` : a.type === "below" ? `Below ${usd(a.target)}` : a.type === "spread" ? `Market gap ≥ ${a.pct}%` : `${a.type === "drop" ? "Drop" : "Rise"} ${a.pct}% within ${a.window_min} min`;

async function api(key, action, extra = {}) {
  const r = await fetch("/api/data", { method: "POST", headers: { "content-type": "application/json", "x-app-key": key }, body: JSON.stringify({ action, ...extra }) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || "Error " + r.status);
  return d;
}

function Spark({ data }) {
  if (!data || data.length < 2) return null;
  const v = data.map((x) => Number(x.price)), mn = Math.min(...v), mx = Math.max(...v), rg = mx - mn || 1;
  const pts = v.map((y, i) => `${(i / (v.length - 1)) * 300},${66 - ((y - mn) / rg) * 60}`).join(" ");
  return <svg className="spark" viewBox="0 0 300 70" preserveAspectRatio="none" aria-label="Recent price"><polyline points={pts} fill="none" stroke="var(--brand)" strokeWidth="2" vectorEffect="non-scaling-stroke" /></svg>;
}

export default function Home() {
  const [key, setKey] = useState(null), [pw, setPw] = useState(""), [price, setPrice] = useState(null), [priceAt, setPriceAt] = useState(0);
  const [d, setD] = useState({ alerts: [], logs: [], history: [], state: {}, subs: 0 }), [msg, setMsg] = useState(""), [, tick] = useState(0);
  const [f, setF] = useState({ type: "below", value: "", window: 15, message: "", repeat: true, cooldown: 5 });
  const toast = (m) => { setMsg(m); setTimeout(() => setMsg(""), 3200); };

  useEffect(() => {
    setKey(localStorage.getItem("key") || "");
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);

  const loadState = useCallback(async (k) => { try { setD(await api(k, "state")); } catch (e) { if (e.message === "Wrong password") { localStorage.removeItem("key"); setKey(""); } } }, []);
  const loadPrice = useCallback(async (k) => { try { setPrice(await api(k, "price")); setPriceAt(Date.now()); } catch {} }, []);
  useEffect(() => {
    if (!key) return;
    loadState(key); loadPrice(key);
    const a = setInterval(() => loadPrice(key), 8000), b = setInterval(() => loadState(key), 20000), c = setInterval(() => tick((x) => x + 1), 1000);
    return () => { clearInterval(a); clearInterval(b); clearInterval(c); };
  }, [key, loadState, loadPrice]);

  const login = async (e) => { e.preventDefault(); try { await api(pw, "state"); localStorage.setItem("key", pw); setKey(pw); } catch (er) { toast(er.message); } };
  const run = async (action, extra, ok) => { try { const r = await api(key, action, extra); if (ok) toast(ok); loadState(key); return r; } catch (e) { toast(e.message); } };
  const theme = () => { const t = document.documentElement.dataset.theme === "dark" ? "light" : "dark"; document.documentElement.dataset.theme = t; localStorage.setItem("theme", t); };

  async function enablePush() {
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) return toast("Open this site in Chrome and install the app first");
    if ((await Notification.requestPermission()) !== "granted") return toast("Notifications are blocked. Allow them in site settings.");
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: u8(PUB) }));
      await run("subscribe", { sub: sub.toJSON() }, "Notifications turned on");
    } catch (e) { toast(e.message); }
  }
  const create = async () => {
    const r = await run("create", { alert: f }, "Alert created");
    if (r) setF({ ...f, value: "", message: "" });
  };

  if (key === null) return null;
  if (!key) return (
    <form className="login" onSubmit={login}>
      <div className="card"><h2>B3TR Alerts</h2><p className="mute">Enter your app password to continue.</p>
        <input type="password" placeholder="Password" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus />
        <button className="pri full" type="submit">Sign in</button></div>
      {msg && <div className="toast">{msg}</div>}
    </form>
  );

  const lastOk = d.state.last_ok, running = lastOk && Date.now() - lastOk < 120000;
  const pct = f.type === "drop" || f.type === "rise" || f.type === "spread", isPrice = f.type === "above" || f.type === "below";
  return (
    <>
      <header className="top"><div className="wrap"><div className="brand"><span className={"dot" + (running ? "" : " off")} />B3TR Alerts</div>
        <button className="sm" onClick={theme}>Theme</button><button className="sm ghost" onClick={() => { localStorage.removeItem("key"); setKey(""); }}>Sign out</button></div></header>
      <main className="wrap">
        <section className="card">
          <div className="row"><span className="mute">B3TR on BetterSwap</span><span className="sp" /><span className="mute">Updated {ago(priceAt)}</span></div>
          <div className="price">{usd(price?.price)}</div>
          <div className="row" style={{ marginTop: 8 }}>
            <span className={"chip " + (price?.c1h >= 0 ? "up" : "down")}>1h {pc(price?.c1h)}</span>
            <span className={"chip " + (price?.c24h >= 0 ? "up" : "down")}>24h {pc(price?.c24h)}</span></div>
          <Spark data={d.history} />
        </section>

        <section className="card">
          <h2>Notifications</h2>
          <div className="row"><span className="mute sp">{d.subs ? `Turned on for ${d.subs} device${d.subs > 1 ? "s" : ""}` : "Not turned on yet"} · Checker {running ? "running" : "stopped"} (last check {ago(lastOk)})</span></div>
          <div className="row" style={{ marginTop: 12 }}><button className="pri" onClick={enablePush}>Turn on notifications</button><button onClick={() => run("test", {}, "Test sent")}>Send test</button></div>
        </section>

        <section className="card">
          <h2>New alert</h2>
          <div className="row">{PRESETS.map(([n, t, v, w]) => <button key={n} className="sm" onClick={() => setF({ ...f, type: t, value: v, window: w })}>{n}</button>)}</div>
          <label>Alert me when</label>
          <select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}>{Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          <div className={pct && f.type !== "spread" ? "g2" : ""}>
            <div><label>{isPrice ? "Price (USD)" : "Percent"}</label><input inputMode="decimal" placeholder={isPrice ? "0.00191" : "5"} value={f.value} onChange={(e) => setF({ ...f, value: e.target.value })} /></div>
            {(f.type === "drop" || f.type === "rise") && <div><label>Within (minutes)</label><input inputMode="numeric" value={f.window} onChange={(e) => setF({ ...f, window: e.target.value })} /></div>}
          </div>
          {f.type === "spread" && <p className="mute">Compares BetterSwap with the CoinGecko market price. Useful for spotting arbitrage gaps.</p>}
          <label>Notification message (optional)</label>
          <textarea placeholder="e.g. B3TR is {price} — check the pool now" value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} />
          <div className="mute">You can use {"{price}"}, {"{target}"} and {"{change}"} in the message.</div>
          <div className="g2"><div><label>Wait between alerts (min)</label><input inputMode="numeric" value={f.cooldown} onChange={(e) => setF({ ...f, cooldown: e.target.value })} /></div></div>
          <label className="chk"><input type="checkbox" checked={f.repeat} onChange={(e) => setF({ ...f, repeat: e.target.checked })} />Keep alerting each time it happens</label>
          <button className="pri full" onClick={create}>Create alert</button>
        </section>

        <section className="card">
          <h2>Your alerts</h2>
          {!d.alerts.length && <p className="mute">No alerts yet. Create one above.</p>}
          {d.alerts.map((a) => (
            <div className="item" key={a.id}>
              <div className="sp"><b>{describe(a)}</b><span className="m">{a.message || "Default message"}{!a.repeat ? " · one time" : ""}{a.last_triggered ? " · last " + ago(new Date(a.last_triggered).getTime()) : ""}</span></div>
              <label className="sw" style={{ margin: 0 }}><input type="checkbox" checked={a.active} onChange={(e) => run("toggle", { id: a.id, active: e.target.checked })} aria-label="Active" /><span /></label>
              <button className="sm ghost" onClick={() => confirm("Delete this alert?") && run("remove", { id: a.id }, "Alert deleted")}>Delete</button>
            </div>))}
        </section>

        <section className="card">
          <h2>Recent alerts</h2>
          {!d.logs.length && <p className="mute">Triggered alerts will show up here.</p>}
          {d.logs.map((l) => <div className="item" key={l.id}><div className="sp"><b>{l.message}</b><span className="m">{new Date(l.created_at).toLocaleString()} · sent to {l.sent} device{l.sent === 1 ? "" : "s"}</span></div></div>)}
        </section>
      </main>
      {msg && <div className="toast" role="status">{msg}</div>}
    </>
  );
}
