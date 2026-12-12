"use client";
import { useEffect, useState, useCallback, useMemo } from "react";
import "./globals.css";

const PUB = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
const TOKEN = "0x5ef79995fe8a89e0812330e4378eb2660cede699";
const SESSION_MS = 30 * 24 * 60 * 60 * 1000;

const I18N = {
  en: {
    appName: "B3TR Alerts",
    tagline: "Never miss a B3TR price move",
    live: "Live",
    offline: "Offline",
    signIn: "Sign in",
    password: "App password",
    enter: "Continue",
    wrongPw: "Wrong password",
    home: "Home",
    alerts: "Alerts",
    trades: "Trades",
    activity: "Activity",
    settings: "Settings",
    priceChart: "Price chart",
    high: "High",
    low: "Low",
    change: "Change",
    levelsHint: "Your alert levels appear as dashed lines on the chart.",
    turnOnNotif: "Turn on notifications",
    notifHint: "Allow notifications on this phone to receive alerts when the app is closed.",
    turnOn: "Turn on",
    notifOn: "Notifications on",
    devices: "device(s)",
    sendTest: "Send test",
    quickAlerts: "Quick alerts",
    drop5: "Drops 5%",
    rise5: "Rises 5%",
    below5: "5% below",
    in15: "in 15 min",
    now: "now",
    yourAlerts: "Your alerts",
    noAlerts: "No alerts yet. Create one to get started.",
    newAlert: "New alert",
    create: "Create alert",
    alertWhen: "Alert me when",
    priceUsd: "Price (USD)",
    percent: "Percent",
    withinMin: "Within (minutes)",
    message: "Notification message (optional)",
    msgHint: "Use {price}, {target} and {change} placeholders.",
    cooldown: "Cooldown (minutes)",
    repeat: "Keep alerting each time it happens",
    delete: "Delete",
    recentAlerts: "Recent alerts",
    noLogs: "Triggered alerts will show up here.",
    clearHistory: "Clear view",
    sentTo: "Sent to",
    language: "Language",
    theme: "Theme",
    light: "Light",
    dark: "Dark",
    signOut: "Sign out",
    sessionNote: "You stay signed in for 30 days on this device.",
    about: "About",
    aboutText: "Monitors B3TR on BetterSwap every 30 seconds and pushes alerts even when the app is closed.",
    checker: "Price checker",
    running: "Running",
    stopped: "Stopped",
    lastCheck: "Last check",
    above: "Goes above",
    below: "Goes below",
    exact: "Hits exact price",
    drop: "Drops by %",
    rise: "Rises by %",
    spread: "Market gap %",
    aboveDesc: "When price rises to or past a level",
    belowDesc: "When price falls to or under a level",
    exactDesc: "When price reaches a specific value",
    dropDesc: "Sudden drop within a time window",
    riseDesc: "Sudden rise within a time window",
    spreadDesc: "Gap vs CoinGecko market price",
    buy: "Buy",
    sell: "Sell",
    noTrades: "No recent trades found.",
    refresh: "Refresh",
    loading: "Loading…",
    updated: "Updated",
    oneTime: "one time",
    last: "last",
    never: "never",
    nextIn: "Next in",
    range: "Range",
    custom: "Custom",
    apply: "Apply",
    allTime: "All",
    min: "min",
    hour: "hour",
    day: "day",
    week: "week",
    month: "month",
    year: "year",
    forBVET: "for",
    sortBy: "Sort",
    sortTime: "Time",
    sortAmount: "Amount",
    sortUsd: "USD value",
    prev: "Prev",
    next: "Next",
    page: "Page",
    of: "of",
    noMore: "No more trades",
    showing: "Showing",
    bvet: "VET",
    wallet: "Wallet",
    tx: "Tx",
    insufficientData: "Not enough data for this range yet",
    points: "points",
  },
  bn: {
    appName: "B3TR অ্যালার্ট",
    tagline: "B3TR দামের কোনো পরিবর্তন মিস করবেন না",
    live: "লাইভ",
    offline: "অফলাইন",
    signIn: "সাইন ইন",
    password: "অ্যাপ পাসওয়ার্ড",
    enter: "এগিয়ে যান",
    wrongPw: "পাসওয়ার্ড ভুল",
    home: "হোম",
    alerts: "অ্যালার্ট",
    trades: "ট্রেড",
    activity: "অ্যাক্টিভিটি",
    settings: "সেটিংস",
    priceChart: "প্রাইস চার্ট",
    high: "উচ্চ",
    low: "নিম্ন",
    change: "পরিবর্তন",
    levelsHint: "আপনার অ্যালার্ট লেভেল চার্টে ড্যাশড লাইন হিসেবে দেখা যায়।",
    turnOnNotif: "নোটিফিকেশন চালু করুন",
    notifHint: "অ্যাপ বন্ধ থাকলেও অ্যালার্ট পেতে ফোনে নোটিফিকেশন অনুমতি দিন।",
    turnOn: "চালু করুন",
    notifOn: "নোটিফিকেশন চালু",
    devices: "ডিভাইস",
    sendTest: "টেস্ট পাঠান",
    quickAlerts: "কুইক অ্যালার্ট",
    drop5: "৫% পতন",
    rise5: "৫% বৃদ্ধি",
    below5: "৫% নিচে",
    in15: "১৫ মিনিটে",
    now: "এখন",
    yourAlerts: "আপনার অ্যালার্ট",
    noAlerts: "এখনো কোনো অ্যালার্ট নেই। একটি তৈরি করুন।",
    newAlert: "নতুন অ্যালার্ট",
    create: "অ্যালার্ট তৈরি",
    alertWhen: "কখন জানাবে",
    priceUsd: "দাম (USD)",
    percent: "শতাংশ",
    withinMin: "সময়সীমা (মিনিট)",
    message: "নোটিফিকেশন মেসেজ (ঐচ্ছিক)",
    msgHint: "{price}, {target}, {change} ব্যবহার করতে পারেন।",
    cooldown: "অপেক্ষা (মিনিট)",
    repeat: "প্রতিবার ঘটলে আবার অ্যালার্ট দিন",
    delete: "মুছুন",
    recentAlerts: "সাম্প্রতিক অ্যালার্ট",
    noLogs: "ট্রিগার হওয়া অ্যালার্ট এখানে দেখাবে।",
    clearHistory: "ক্লিয়ার",
    sentTo: "পাঠানো হয়েছে",
    language: "ভাষা",
    theme: "থিম",
    light: "লাইট",
    dark: "ডার্ক",
    signOut: "সাইন আউট",
    sessionNote: "এই ডিভাইসে ৩০ দিন সাইন ইন থাকবে।",
    about: "সম্পর্কে",
    aboutText: "BetterSwap-এ B3TR দাম প্রতি ৩০ সেকেন্ডে পরীক্ষা করে এবং অ্যাপ বন্ধ থাকলেও পুশ অ্যালার্ট পাঠায়।",
    checker: "প্রাইস চেকার",
    running: "চলছে",
    stopped: "বন্ধ",
    lastCheck: "শেষ চেক",
    above: "উপরে উঠলে",
    below: "নিচে নামলে",
    exact: "সঠিক দামে",
    drop: "% পতন",
    rise: "% বৃদ্ধি",
    spread: "মার্কেট গ্যাপ %",
    aboveDesc: "দাম নির্দিষ্ট লেভেলে বা উপরে গেলে",
    belowDesc: "দাম নির্দিষ্ট লেভেলে বা নিচে নামলে",
    exactDesc: "দাম নির্দিষ্ট মানে পৌঁছালে",
    dropDesc: "নির্দিষ্ট সময়ে হঠাৎ পতন",
    riseDesc: "নির্দিষ্ট সময়ে হঠাৎ বৃদ্ধি",
    spreadDesc: "CoinGecko মার্কেট দামের সাথে পার্থক্য",
    buy: "কিনছে",
    sell: "বিক্রি",
    noTrades: "সাম্প্রতিক ট্রেড পাওয়া যায়নি।",
    refresh: "রিফ্রেশ",
    loading: "লোড হচ্ছে…",
    updated: "আপডেট",
    oneTime: "একবার",
    last: "শেষ",
    never: "কখনো না",
    nextIn: "পরবর্তী",
    range: "রেঞ্জ",
    custom: "কাস্টম",
    apply: "প্রয়োগ",
    allTime: "সব",
    min: "মিনিট",
    hour: "ঘণ্টা",
    day: "দিন",
    week: "সপ্তাহ",
    month: "মাস",
    year: "বছর",
    forBVET: "বিনিময়ে",
    sortBy: "সাজান",
    sortTime: "সময়",
    sortAmount: "পরিমাণ",
    sortUsd: "USD মূল্য",
    prev: "আগে",
    next: "পরে",
    page: "পৃষ্ঠা",
    of: "এর",
    noMore: "আর ট্রেড নেই",
    showing: "দেখানো হচ্ছে",
    bvet: "VET",
    wallet: "ওয়ালেট",
    tx: "Tx",
    insufficientData: "এই রেঞ্জের জন্য এখনো পর্যাপ্ত ডেটা নেই",
    points: "পয়েন্ট",
  },
};

const TYPE_KEYS = ["above", "below", "exact", "drop", "rise", "spread"];

function t(lang, key) {
  return (I18N[lang] || I18N.en)[key] || I18N.en[key] || key;
}

const usd = (n, d = 6) =>
  n == null || !isFinite(n) ? "—" : "$" + Number(n).toFixed(d);
const pc = (n) =>
  n == null || !isFinite(n)
    ? "—"
    : (n > 0 ? "+" : "") + Number(n).toFixed(2) + "%";
const u8 = (s) => {
  const p = "=".repeat((4 - (s.length % 4)) % 4);
  return Uint8Array.from(
    [...atob((s + p).replace(/-/g, "+").replace(/_/g, "/"))].map((c) =>
      c.charCodeAt(0)
    )
  );
};
const ago = (ts, lang) => {
  if (!ts) return t(lang, "never");
  const s = Math.max(0, Math.round((Date.now() - ts) / 1000));
  if (s < 60) return s + "s";
  if (s < 3600) return Math.round(s / 60) + "m";
  return Math.round(s / 3600) + "h";
};

const RANGE_PRESETS = [
  { id: "15m", ms: 15 * 60 * 1000, label: "15m" },
  { id: "1h", ms: 60 * 60 * 1000, label: "1H" },
  { id: "4h", ms: 4 * 60 * 60 * 1000, label: "4H" },
  { id: "12h", ms: 12 * 60 * 60 * 1000, label: "12H" },
  { id: "24h", ms: 24 * 60 * 60 * 1000, label: "24H" },
  { id: "7d", ms: 7 * 24 * 60 * 60 * 1000, label: "7D" },
  { id: "30d", ms: 30 * 24 * 60 * 60 * 1000, label: "30D" },
  { id: "all", ms: null, label: "All" },
];

const UNIT_MS = {
  min: 60 * 1000,
  hour: 60 * 60 * 1000,
  day: 24 * 60 * 60 * 1000,
  week: 7 * 24 * 60 * 60 * 1000,
  month: 30 * 24 * 60 * 60 * 1000,
  year: 365 * 24 * 60 * 60 * 1000,
};

function filterHistory(history, rangeMs) {
  if (!history?.length) return [];
  if (!rangeMs) return history;
  const cut = Date.now() - rangeMs;
  return history.filter((h) => new Date(h.ts).getTime() >= cut);
}

function rangeStats(history, current) {
  const prices = (history || []).map((x) => Number(x.price)).filter((n) => n > 0);
  if (current > 0) prices.push(Number(current));
  if (!prices.length) return { hi: null, lo: null, change: null };
  const hi = Math.max(...prices);
  const lo = Math.min(...prices);
  const first = Number(history?.[0]?.price);
  const last = current > 0 ? Number(current) : Number(history?.[history.length - 1]?.price);
  const change = first > 0 && last > 0 ? ((last - first) / first) * 100 : null;
  return { hi, lo, change };
}

async function api(key, action, extra = {}) {
  const r = await fetch("/api/data", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-app-key": key,
    },
    body: JSON.stringify({ action, ...extra }),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || "Error " + r.status);
  return d;
}

/* ——— Icons (inline SVG) ——— */
const Icon = {
  bell: (p) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </svg>
  ),
  home: (p) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <polyline points="9 22 9 12 15 12 15 22" />
    </svg>
  ),
  activity: (p) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
    </svg>
  ),
  settings: (p) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4" />
    </svg>
  ),
  trades: (p) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M16 3h5v5" /><path d="M8 21H3v-5" />
      <path d="M21 3l-7 7" /><path d="M3 21l7-7" />
    </svg>
  ),
  sun: (p) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  ),
  moon: (p) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M21 14.5A8.5 8.5 0 1 1 9.5 3 7 7 0 0 0 21 14.5z" />
    </svg>
  ),
  plus: (p) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" {...p}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  ),
  close: (p) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" {...p}>
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  ),
  drop: (p) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M12 5v14M19 12l-7 7-7-7" />
    </svg>
  ),
  rise: (p) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M12 19V5M5 12l7-7 7 7" />
    </svg>
  ),
  chart: (p) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M3 3v18h18" /><path d="m7 14 4-4 4 3 5-6" />
    </svg>
  ),
};

function PriceChart({ history, alerts, current, emptyLabel }) {
  const data = history?.length ? history : [];
  const prices = data.map((x) => Number(x.price)).filter((n) => n > 0);
  if (current > 0) prices.push(Number(current));
  if (prices.length < 2) {
    return (
      <div className="chart-wrap chart-empty">
        {emptyLabel || "—"}
      </div>
    );
  }
  const mn = Math.min(...prices);
  const mx = Math.max(...prices);
  // always leave visual room even when flat
  const pad = Math.max((mx - mn) * 0.12, mx * 0.002, 1e-9);
  const lo = mn - pad;
  const hi = mx + pad;
  const rg = hi - lo || 1;
  const W = 320, H = 140;
  const pts = prices.map((y, i) => {
    const x = (i / (prices.length - 1)) * W;
    const py = H - ((y - lo) / rg) * (H - 8) - 4;
    return [x, py];
  });
  const line = pts.map((p) => p.join(",")).join(" ");
  const area = `0,${H} ${line} ${W},${H}`;
  const levels = (alerts || [])
    .filter((a) => a.active && ["above", "below", "exact"].includes(a.type) && a.target)
    .slice(0, 4);
  const yOf = (v) => H - ((v - lo) / rg) * (H - 8) - 4;
  const last = pts[pts.length - 1];

  return (
    <div className="chart-wrap">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
        <defs>
          <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--brand)" stopOpacity="0.25" />
            <stop offset="100%" stopColor="var(--brand)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon points={area} fill="url(#fill)" />
        <polyline points={line} fill="none" stroke="var(--brand)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        {levels.map((a) => {
          const y = yOf(Number(a.target));
          const color = a.type === "above" ? "var(--up)" : a.type === "below" ? "var(--down)" : "var(--brand)";
          return (
            <line key={a.id} x1="0" x2={W} y1={y} y2={y} stroke={color} strokeWidth="1.2" strokeDasharray="5 4" opacity="0.85" />
          );
        })}
        <circle cx={last[0]} cy={last[1]} r="4" fill="var(--brand)" stroke="var(--bg2)" strokeWidth="2" />
      </svg>
    </div>
  );
}

function describe(a, lang) {
  if (a.type === "above") return `${t(lang, "above")} ${usd(a.target)}`;
  if (a.type === "below") return `${t(lang, "below")} ${usd(a.target)}`;
  if (a.type === "exact") return `${t(lang, "exact")} ${usd(a.target)}`;
  if (a.type === "spread") return `${t(lang, "spread")} ≥ ${a.pct}%`;
  return `${t(lang, a.type)} ${a.pct}% / ${a.window_min}m`;
}

export default function Home() {
  const [key, setKey] = useState(null);
  const [pw, setPw] = useState("");
  const [loginErr, setLoginErr] = useState("");
  const [lang, setLang] = useState("en");
  const [theme, setTheme] = useState("light");
  const [tab, setTab] = useState("home");
  const [price, setPrice] = useState(null);
  const [priceAt, setPriceAt] = useState(0);
  const [d, setD] = useState({ alerts: [], logs: [], history: [], state: {}, subs: 0 });
  const [trades, setTrades] = useState([]);
  const [msg, setMsg] = useState("");
  const [sheet, setSheet] = useState(false);
  const [f, setF] = useState({
    type: "below",
    value: "",
    window: 15,
    message: "",
    repeat: true,
    cooldown: 5,
  });
  const [rangeId, setRangeId] = useState("1h");
  const [customVal, setCustomVal] = useState("5");
  const [customUnit, setCustomUnit] = useState("hour");
  const [customOpen, setCustomOpen] = useState(false);
  const [tick, setTick] = useState(0);
  const [tradePage, setTradePage] = useState(1);
  const [tradeSort, setTradeSort] = useState("time");
  const [tradeHasMore, setTradeHasMore] = useState(false);
  const [tradeLoading, setTradeLoading] = useState(false);
  const [chartHistory, setChartHistory] = useState([]);
  const [chartLoading, setChartLoading] = useState(false);
  const [chartSource, setChartSource] = useState("");

  const L = useCallback((k) => t(lang, k), [lang]);
  const toast = (m) => {
    setMsg(m);
    setTimeout(() => setMsg(""), 3200);
  };

  // session restore
  useEffect(() => {
    try {
      const raw = localStorage.getItem("b3tr-session");
      if (raw) {
        const s = JSON.parse(raw);
        if (s.key && s.exp && Date.now() < s.exp) setKey(s.key);
        else localStorage.removeItem("b3tr-session");
      }
      const th = localStorage.getItem("b3tr-theme") || "light";
      const lg = localStorage.getItem("b3tr-lang") || "en";
      setTheme(th);
      setLang(lg);
      document.documentElement.setAttribute("data-theme", th === "dark" ? "dark" : "light");
      document.documentElement.lang = lg;
    } catch {}
  }, []);

  const persistSession = (k) => {
    const exp = Date.now() + SESSION_MS;
    localStorage.setItem("b3tr-session", JSON.stringify({ key: k, exp }));
    setKey(k);
  };

  const signOut = () => {
    localStorage.removeItem("b3tr-session");
    setKey(null);
  };

  const applyTheme = (th) => {
    setTheme(th);
    localStorage.setItem("b3tr-theme", th);
    document.documentElement.setAttribute("data-theme", th === "dark" ? "dark" : "light");
  };

  const applyLang = (lg) => {
    setLang(lg);
    localStorage.setItem("b3tr-lang", lg);
    document.documentElement.lang = lg;
  };

  const load = useCallback(async () => {
    if (!key) return;
    try {
      const [st, pr] = await Promise.all([
        api(key, "state"),
        api(key, "price").catch(() => null),
      ]);
      setD(st);
      if (pr) {
        setPrice(pr);
        setPriceAt(Date.now());
      }
    } catch (e) {
      if (String(e.message).includes("Wrong")) signOut();
    }
  }, [key]);

  const loadTrades = useCallback(async (page = 1) => {
    if (!key) return;
    setTradeLoading(true);
    try {
      const r = await api(key, "trades", { page, pageSize: 50 });
      setTrades(r.trades || []);
      setTradePage(r.page || page);
      setTradeHasMore(!!r.hasMore);
    } catch {}
    setTradeLoading(false);
  }, [key]);

  useEffect(() => {
    if (!key) return;
    load();
    const id = setInterval(load, 20000);
    return () => clearInterval(id);
  }, [key, load]);

  useEffect(() => {
    if (key && tab === "trades") loadTrades(1);
  }, [key, tab, loadTrades]);

  const loadChart = useCallback(async () => {
    if (!key) return;
    setChartLoading(true);
    try {
      const payload = { range: rangeId };
      if (rangeId === "custom") {
        const n = Math.max(1, Number(customVal) || 1);
        payload.ms = n * (UNIT_MS[customUnit] || UNIT_MS.hour);
      }
      const r = await api(key, "chart", payload);
      setChartHistory(r.history || []);
      setChartSource(r.source || "");
    } catch {
      setChartHistory([]);
      setChartSource("");
    }
    setChartLoading(false);
  }, [key, rangeId, customVal, customUnit]);

  useEffect(() => {
    if (key) loadChart();
  }, [key, loadChart]);

  // refresh chart with price poll
  useEffect(() => {
    if (!key) return;
    const id = setInterval(loadChart, 60000);
    return () => clearInterval(id);
  }, [key, loadChart]);

  // countdown tick every second
  useEffect(() => {
    const id = setInterval(() => setTick((x) => x + 1), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  const run = async (action, extra, okMsg) => {
    try {
      await api(key, action, extra);
      if (okMsg) toast(okMsg);
      await load();
    } catch (e) {
      toast(e.message);
    }
  };

  const login = async (e) => {
    e?.preventDefault();
    setLoginErr("");
    try {
      await api(pw, "state");
      persistSession(pw);
    } catch {
      setLoginErr(L("wrongPw"));
    }
  };

  const enablePush = async () => {
    try {
      if (!PUB) throw new Error("VAPID key missing");
      const perm = await Notification.requestPermission();
      if (perm !== "granted") throw new Error("Permission denied");
      const reg = await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: u8(PUB),
        });
      }
      await api(key, "subscribe", { sub: sub.toJSON() });
      toast(L("notifOn"));
      await load();
    } catch (e) {
      toast(e.message);
    }
  };

  const create = async () => {
    try {
      await api(key, "create", { alert: f });
      setSheet(false);
      setF({ type: "below", value: "", window: 15, message: "", repeat: true, cooldown: 5 });
      toast("✓");
      await load();
    } catch (e) {
      toast(e.message);
    }
  };

  const quick = async (type, value, window) => {
    try {
      await api(key, "create", {
        alert: { type, value, window: window || 15, repeat: true, cooldown: 5 },
      });
      toast("✓");
      await load();
    } catch (e) {
      toast(e.message);
    }
  };

  const lastOk = d.state?.last_ok;
  const running = lastOk && Date.now() - lastOk < 120000;
  const isPct = f.type === "drop" || f.type === "rise" || f.type === "spread";
  const isPrice = f.type === "above" || f.type === "below" || f.type === "exact";

  // chart range label only (data comes from API)
  const activeRangeMs = useMemo(() => {
    if (rangeId === "custom") {
      const n = Math.max(1, Number(customVal) || 1);
      return n * (UNIT_MS[customUnit] || UNIT_MS.hour);
    }
    const p = RANGE_PRESETS.find((x) => x.id === rangeId);
    return p ? p.ms : 60 * 60 * 1000;
  }, [rangeId, customVal, customUnit]);

  const rangedHistory = chartHistory;
  const { hi, lo, change: rangeChange } = useMemo(
    () => rangeStats(rangedHistory, price?.price),
    [rangedHistory, price?.price]
  );

  // next update countdown (30s cadence from last priceAt)
  const nextIn = useMemo(() => {
    void tick;
    if (!priceAt) return 30;
    const elapsed = Math.floor((Date.now() - priceAt) / 1000);
    // frontend refreshes ~20s; cron ~30s — show cycle based on 30s
    const cycle = 30;
    const left = cycle - (elapsed % cycle);
    return left === 0 ? cycle : left;
  }, [priceAt, tick]);

  const sortedTrades = useMemo(() => {
    const arr = [...(trades || [])];
    if (tradeSort === "amount") arr.sort((a, b) => (b.b3tr || 0) - (a.b3tr || 0));
    else if (tradeSort === "usd") arr.sort((a, b) => (b.usd || 0) - (a.usd || 0));
    else arr.sort((a, b) => new Date(b.time || 0) - new Date(a.time || 0));
    return arr;
  }, [trades, tradeSort]);

  /* ——— Login screen ——— */
  if (!key) {
    return (
      <div className="login">
        <form className="login-card" onSubmit={login}>
          <div className="login-logo">{Icon.bell({})}</div>
          <h1>{L("appName")}</h1>
          <p>{L("tagline")}</p>
          {loginErr && <div className="err">{loginErr}</div>}
          <label>{L("password")}</label>
          <input
            type="password"
            autoComplete="current-password"
            value={pw}
            onChange={(e) => setPw(e.target.value)}
            placeholder="••••••••"
          />
          <div style={{ height: 14 }} />
          <button className="btn btn-primary btn-full" type="submit">
            {L("enter")}
          </button>
          <p className="hint" style={{ textAlign: "center", marginTop: 14 }}>
            {L("sessionNote")}
          </p>
        </form>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <div className="brand-icon">{Icon.bell({})}</div>
          <div className="brand-text">
            <strong>{L("appName")}</strong>
            <span>{L("tagline")}</span>
          </div>
        </div>
        <span className={"live-pill" + (running ? "" : " off")}>
          <i />
          {running ? L("live") : L("offline")}
        </span>
        <button
          className="icon-btn"
          aria-label="Theme"
          onClick={() => applyTheme(theme === "dark" ? "light" : "dark")}
        >
          {theme === "dark" ? Icon.sun({}) : Icon.moon({})}
        </button>
      </header>

      <main className="pad">
        {/* HOME */}
        {tab === "home" && (
          <>
            {!d.subs ? (
              <div className="banner">
                <div className="ico">{Icon.bell({})}</div>
                <div className="txt">
                  <strong>{L("turnOnNotif")}</strong>
                  <span>{L("notifHint")}</span>
                </div>
                <button className="btn" onClick={enablePush}>
                  {L("turnOn")}
                </button>
              </div>
            ) : null}

            <section className="card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h2 style={{ margin: 0 }}>{L("priceChart")}</h2>
                <div className="countdown" title={L("updated") + " " + ago(priceAt, lang)}>
                  <span className="cd-ring" style={{ ["--p"]: String((30 - nextIn) / 30) }}>
                    <span className="cd-num">{nextIn}</span>
                  </span>
                  <span className="cd-label">{L("nextIn")}</span>
                </div>
              </div>
              <div className="price-block" style={{ marginTop: 8 }}>
                <div className="price-main">{usd(price?.price)}</div>
                <div className="price-row">
                  <span className={"chip " + (price?.c1h >= 0 ? "up" : "down")}>
                    1H {pc(price?.c1h)}
                  </span>
                  <span className={"chip " + (price?.c24h >= 0 ? "up" : "down")}>
                    24H {pc(price?.c24h)}
                  </span>
                </div>
              </div>

              <div className="range-bar">
                {RANGE_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className={"range-chip" + (rangeId === p.id ? " on" : "")}
                    onClick={() => { setRangeId(p.id); setCustomOpen(false); }}
                  >
                    {p.id === "all" ? L("allTime") : p.label}
                  </button>
                ))}
                <button
                  type="button"
                  className={"range-chip" + (rangeId === "custom" || customOpen ? " on" : "")}
                  onClick={() => setCustomOpen((v) => !v)}
                >
                  {L("custom")}
                </button>
              </div>
              {customOpen && (
                <div className="custom-range">
                  <input
                    inputMode="numeric"
                    value={customVal}
                    onChange={(e) => setCustomVal(e.target.value)}
                    placeholder="5"
                  />
                  <select value={customUnit} onChange={(e) => setCustomUnit(e.target.value)}>
                    <option value="min">{L("min")}</option>
                    <option value="hour">{L("hour")}</option>
                    <option value="day">{L("day")}</option>
                    <option value="week">{L("week")}</option>
                    <option value="month">{L("month")}</option>
                    <option value="year">{L("year")}</option>
                  </select>
                  <button
                    className="btn btn-sm"
                    type="button"
                    onClick={() => { setRangeId("custom"); setCustomOpen(false); }}
                  >
                    {L("apply")}
                  </button>
                </div>
              )}

              {chartLoading && !rangedHistory.length ? (
                <div className="chart-wrap chart-empty">{L("loading")}</div>
              ) : (
                <PriceChart
                  history={rangedHistory}
                  alerts={d.alerts}
                  current={price?.price}
                  emptyLabel={L("insufficientData")}
                />
              )}
              <div className="range-meta">
                {chartLoading ? L("loading") : `${rangedHistory.length} ${L("points")}`}
                {rangeId === "custom"
                  ? ` · ${customVal} ${L(customUnit)}`
                  : rangeId !== "all"
                    ? ` · ${RANGE_PRESETS.find((p) => p.id === rangeId)?.label || rangeId}`
                    : ` · ${L("allTime")}`}
              </div>
              <div className="stats">
                <div className="stat up">
                  <b>{usd(hi)}</b>
                  <span>{L("high")}</span>
                </div>
                <div className="stat down">
                  <b>{usd(lo)}</b>
                  <span>{L("low")}</span>
                </div>
                <div className={"stat " + ((rangeChange ?? 0) >= 0 ? "up" : "down")}>
                  <b>{pc(rangeChange)}</b>
                  <span>{L("change")}</span>
                </div>
              </div>
              <p className="hint" style={{ marginTop: 10 }}>{L("levelsHint")}</p>
            </section>

            <div className="section-title">{L("quickAlerts")}</div>
            <div className="quick">
              <button className="quick-btn" onClick={() => quick("drop", 5, 15)}>
                <div className="qi drop">{Icon.drop({})}</div>
                <strong>{L("drop5")}</strong>
                <span>{L("in15")}</span>
              </button>
              <button className="quick-btn" onClick={() => quick("rise", 5, 15)}>
                <div className="qi rise">{Icon.rise({})}</div>
                <strong>{L("rise5")}</strong>
                <span>{L("in15")}</span>
              </button>
              <button
                className="quick-btn"
                onClick={() => {
                  const v = price?.price ? (price.price * 0.95).toFixed(6) : "";
                  setF({ ...f, type: "below", value: v });
                  setSheet(true);
                }}
              >
                <div className="qi below">{Icon.drop({})}</div>
                <strong>{L("below5")}</strong>
                <span>{L("now")}</span>
              </button>
            </div>

            <div style={{ height: 12 }} />
            <button className="btn btn-primary btn-full new-alert-btn" onClick={() => setSheet(true)}>
              {Icon.plus({})} {L("newAlert")}
            </button>
          </>
        )}

        {/* ALERTS */}
        {tab === "alerts" && (
          <>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <div className="section-title" style={{ margin: 0 }}>{L("yourAlerts")}</div>
              <button className="btn btn-sm btn-primary" onClick={() => setSheet(true)}>
                {Icon.plus({})} {L("newAlert")}
              </button>
            </div>
            <section className="card">
              {!d.alerts?.length && <div className="empty">{L("noAlerts")}</div>}
              {d.alerts?.map((a) => (
                <div className="item" key={a.id}>
                  <div className={"item-ico " + (a.type === "rise" || a.type === "above" ? "up" : a.type === "drop" || a.type === "below" ? "down" : "")}>
                    {a.type === "rise" || a.type === "above" ? Icon.rise({}) : a.type === "drop" || a.type === "below" ? Icon.drop({}) : Icon.bell({})}
                  </div>
                  <div className="item-body">
                    <b>{describe(a, lang)}</b>
                    <span>
                      {a.message || "Default"}
                      {!a.repeat ? ` · ${L("oneTime")}` : ""}
                      {a.last_triggered
                        ? ` · ${L("last")} ${ago(new Date(a.last_triggered).getTime(), lang)}`
                        : ""}
                    </span>
                  </div>
                  <label className="sw">
                    <input
                      type="checkbox"
                      checked={!!a.active}
                      onChange={(e) =>
                        run("toggle", { id: a.id, active: e.target.checked })
                      }
                    />
                    <span />
                  </label>
                  <button
                    className="btn btn-sm btn-ghost"
                    onClick={() =>
                      confirm("Delete?") &&
                      run("remove", { id: a.id }, L("delete"))
                    }
                  >
                    {L("delete")}
                  </button>
                </div>
              ))}
            </section>
          </>
        )}

        {/* TRADES */}
        {tab === "trades" && (
          <>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, gap: 8, flexWrap: "wrap" }}>
              <div className="section-title" style={{ margin: 0 }}>BetterSwap · B3TR/VET</div>
              <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                <select
                  className="sort-select"
                  value={tradeSort}
                  onChange={(e) => setTradeSort(e.target.value)}
                  aria-label={L("sortBy")}
                >
                  <option value="time">{L("sortTime")}</option>
                  <option value="amount">{L("sortAmount")}</option>
                  <option value="usd">{L("sortUsd")}</option>
                </select>
                <button className="btn btn-sm btn-ghost" onClick={() => loadTrades(tradePage)} disabled={tradeLoading}>
                  {L("refresh")}
                </button>
              </div>
            </div>
            <section className="card">
              {!sortedTrades.length && !tradeLoading && <div className="empty">{L("noTrades")}</div>}
              {tradeLoading && !sortedTrades.length && <div className="empty">{L("loading")}</div>}
              {sortedTrades.map((tr) => (
                <div className="trade" key={tr.id}>
                  <div className={"side " + tr.side}>
                    {tr.side === "buy" ? L("buy") : L("sell")}
                  </div>
                  <div className="trade-mid">
                    <b>
                      {(tr.b3tr || tr.amount || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })} B3TR
                    </b>
                    <div className="meta">
                      {L("forBVET")}{" "}
                      {(tr.bvet || 0).toLocaleString(undefined, { maximumFractionDigits: 4 })} {L("bvet")}
                      {" · "}
                      {usd(tr.usd, 2)}
                      {" · "}
                      {tr.time
                        ? new Date(tr.time).toLocaleString(lang === "bn" ? "bn-BD" : "en-US", {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : ""}
                    </div>
                    {(tr.wallet || tr.txId) && (
                      <div className="meta trade-ids">
                        {tr.wallet && (
                          <span title={tr.wallet}>
                            {L("wallet")}: {tr.wallet.slice(0, 6)}…{tr.wallet.slice(-4)}
                          </span>
                        )}
                        {tr.wallet && tr.txId && <span className="dot">·</span>}
                        {tr.txId && (
                          <a
                            className="tx-link"
                            href={`https://explore.vechain.org/transactions/${tr.txId}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={tr.txId}
                          >
                            {L("tx")}: {tr.txId.slice(0, 8)}…
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="usd">{usd(tr.usd, 2)}</div>
                </div>
              ))}
              {(sortedTrades.length > 0 || tradePage > 1) && (
                <div className="pager">
                  <button
                    className="btn btn-sm btn-ghost"
                    disabled={tradePage <= 1 || tradeLoading}
                    onClick={() => loadTrades(tradePage - 1)}
                  >
                    {L("prev")}
                  </button>
                  <span className="pager-info">
                    {L("page")} {tradePage}
                  </span>
                  <button
                    className="btn btn-sm btn-ghost"
                    disabled={!tradeHasMore || tradeLoading}
                    onClick={() => loadTrades(tradePage + 1)}
                  >
                    {L("next")}
                  </button>
                </div>
              )}
            </section>
          </>
        )}

        {/* ACTIVITY */}
        {tab === "activity" && (
          <>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <div className="section-title" style={{ margin: 0 }}>{L("recentAlerts")}</div>
              {d.logs?.length > 0 && (
                <button
                  className="btn btn-sm btn-ghost"
                  onClick={async () => {
                    try {
                      await api(key, "clearLogs");
                      toast("✓");
                      await load();
                    } catch (e) {
                      toast(e.message);
                    }
                  }}
                >
                  {L("clearHistory")}
                </button>
              )}
            </div>
            <section className="card">
              {!d.logs?.length && <div className="empty">{L("noLogs")}</div>}
              {d.logs?.map((l) => (
                <div className="item" key={l.id}>
                  <div className="item-ico">{Icon.bell({})}</div>
                  <div className="item-body">
                    <b>{l.message}</b>
                    <span>
                      {new Date(l.created_at).toLocaleString(
                        lang === "bn" ? "bn-BD" : "en-US"
                      )}{" "}
                      · {L("sentTo")} {l.sent} {L("devices")}
                    </span>
                  </div>
                </div>
              ))}
            </section>
          </>
        )}

        {/* SETTINGS */}
        {tab === "settings" && (
          <>
            <section className="card">
              <div className="set-row">
                <div className="left">
                  <strong>{L("language")}</strong>
                  <span>English / বাংলা</span>
                </div>
                <div className="seg">
                  <button className={lang === "en" ? "on" : ""} onClick={() => applyLang("en")}>
                    EN
                  </button>
                  <button className={lang === "bn" ? "on" : ""} onClick={() => applyLang("bn")}>
                    বাং
                  </button>
                </div>
              </div>
              <div className="set-row">
                <div className="left">
                  <strong>{L("theme")}</strong>
                  <span>{theme === "dark" ? L("dark") : L("light")}</span>
                </div>
                <div className="seg">
                  <button className={theme === "light" ? "on" : ""} onClick={() => applyTheme("light")}>
                    {L("light")}
                  </button>
                  <button className={theme === "dark" ? "on" : ""} onClick={() => applyTheme("dark")}>
                    {L("dark")}
                  </button>
                </div>
              </div>
              <div className="set-row">
                <div className="left">
                  <strong>{L("notifOn")}</strong>
                  <span>
                    {d.subs || 0} {L("devices")}
                  </span>
                </div>
                <div style={{ display: "flex", gap: 6 }}>
                  <button className="btn btn-sm btn-ghost" onClick={enablePush}>
                    {L("turnOn")}
                  </button>
                  <button
                    className="btn btn-sm btn-ghost"
                    onClick={() => run("test", {}, "✓")}
                  >
                    {L("sendTest")}
                  </button>
                </div>
              </div>
              <div className="set-row">
                <div className="left">
                  <strong>{L("checker")}</strong>
                  <span>
                    {running ? L("running") : L("stopped")} · {L("lastCheck")}{" "}
                    {ago(lastOk, lang)}
                  </span>
                </div>
              </div>
            </section>

            <section className="card">
              <h2>{L("about")}</h2>
              <p className="hint">{L("aboutText")}</p>
              <p className="hint" style={{ marginTop: 8 }}>{L("sessionNote")}</p>
              <div style={{ height: 12 }} />
              <button className="btn btn-ghost btn-full" onClick={signOut}>
                {L("signOut")}
              </button>
            </section>
          </>
        )}
      </main>

      {/* Create sheet */}
      {sheet && (
        <div className="sheet-bg" onClick={() => setSheet(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-handle" />
            <div className="sheet-head">
              <h3>{L("newAlert")}</h3>
              <button className="icon-btn" onClick={() => setSheet(false)}>
                {Icon.close({})}
              </button>
            </div>

            <label>{L("alertWhen")}</label>
            <div className="type-grid">
              {TYPE_KEYS.map((k) => (
                <button
                  key={k}
                  type="button"
                  className={"type-opt" + (f.type === k ? " on" : "")}
                  onClick={() => setF({ ...f, type: k })}
                >
                  <strong>{L(k)}</strong>
                  <span>{L(k + "Desc")}</span>
                </button>
              ))}
            </div>

            <div className={isPct && f.type !== "spread" ? "g2" : ""}>
              <div>
                <label>{isPrice ? L("priceUsd") : L("percent")}</label>
                <input
                  inputMode="decimal"
                  placeholder={isPrice ? "0.00191" : "5"}
                  value={f.value}
                  onChange={(e) => setF({ ...f, value: e.target.value })}
                />
              </div>
              {(f.type === "drop" || f.type === "rise") && (
                <div>
                  <label>{L("withinMin")}</label>
                  <input
                    inputMode="numeric"
                    value={f.window}
                    onChange={(e) => setF({ ...f, window: e.target.value })}
                  />
                </div>
              )}
            </div>

            <label>{L("message")}</label>
            <textarea
              placeholder="B3TR {price} — {change}"
              value={f.message}
              onChange={(e) => setF({ ...f, message: e.target.value })}
            />
            <p className="hint">{L("msgHint")}</p>

            <label>{L("cooldown")}</label>
            <input
              inputMode="numeric"
              value={f.cooldown}
              onChange={(e) => setF({ ...f, cooldown: e.target.value })}
            />

            <label className="chk">
              <input
                type="checkbox"
                checked={f.repeat}
                onChange={(e) => setF({ ...f, repeat: e.target.checked })}
              />
              {L("repeat")}
            </label>

            <button className="btn btn-primary btn-full" onClick={create}>
              {L("create")}
            </button>
          </div>
        </div>
      )}

      {/* Bottom nav */}
      <nav className="nav">
        {[
          ["home", Icon.home, L("home")],
          ["alerts", Icon.bell, L("alerts"), d.alerts?.filter((a) => a.active).length],
          ["trades", Icon.trades, L("trades")],
          ["activity", Icon.activity, L("activity")],
          ["settings", Icon.settings, L("settings")],
        ].map(([id, Ico, label, badge]) => (
          <button
            key={id}
            className={tab === id ? "on" : ""}
            onClick={() => setTab(id)}
          >
            {Ico({})}
            {label}
            {badge ? <span className="badge">{badge}</span> : null}
          </button>
        ))}
      </nav>

      {msg && (
        <div className="toast" role="status">
          {msg}
        </div>
      )}
    </div>
  );
}
