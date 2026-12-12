import { createClient } from "@supabase/supabase-js";
import webpush from "web-push";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const TOKEN = "0x5ef79995fe8a89e0812330e4378eb2660cede699";
const PAIR = "0xe4a763c9e9dc998d410ab998f994aa3a0c293e58";
const err = (m, s = 400) => NextResponse.json({ error: m }, { status: s });

export async function POST(req) {
  if (
    !process.env.APP_PASSWORD ||
    req.headers.get("x-app-key") !== process.env.APP_PASSWORD
  )
    return err("Wrong password", 401);

  const b = await req.json().catch(() => ({}));
  const db = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false } }
  );
  const ok = (d = { ok: true }) => NextResponse.json(d);

  switch (b.action) {
    case "price": {
      const r = await fetch(
        `https://www.betterswap.io/api/token-prices/stats?addresses=${TOKEN}`,
        { cache: "no-store", signal: AbortSignal.timeout(8000) }
      ).catch(() => null);
      const d = r && r.ok ? (await r.json())?.[0] : null;
      if (!d) return err("Price unavailable", 502);
      return ok({
        price: d.price,
        c1h: d.priceChange1hPercent,
        c24h: d.priceChange24hPercent,
        price1hAgo: d.price1hAgo,
        price24hAgo: d.price24hAgo,
      });
    }

    case "state": {
      const [al, lg, h, st, ps] = await Promise.all([
        db.from("alerts").select("*").order("created_at", { ascending: false }),
        db
          .from("alert_logs")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(50),
        db
          .from("price_history")
          .select("ts,price")
          .order("ts", { ascending: false })
          .limit(12000),
        db.from("app_state").select("*"),
        db.from("push_subs").select("endpoint"),
      ]);
      return ok({
        alerts: al.data || [],
        logs: lg.data || [],
        history: (h.data || []).reverse(),
        state: Object.fromEntries(
          (st.data || []).map((x) => [x.key, x.value])
        ),
        subs: ps.data?.length || 0,
      });
    }

    case "trades": {
      const page = Math.max(1, Number(b.page) || 1);
      const pageSize = Math.min(100, Math.max(10, Number(b.pageSize) || 50));
      const r = await fetch(
        `https://www.betterswap.io/api/swaps?pair=${PAIR}&page=${page}&pageSize=${pageSize}`,
        { cache: "no-store", signal: AbortSignal.timeout(12000) }
      ).catch(() => null);
      if (!r || !r.ok) return err("Trades unavailable", 502);
      const j = await r.json();
      const raw = j.data || j || [];
      const rows = raw.map((t) => {
        const a0in = Number(t.amount0In || 0);
        const a1in = Number(t.amount1In || 0);
        const a0out = Number(t.amount0Out || 0);
        const a1out = Number(t.amount1Out || 0);
        const side = a0out > 0 ? "buy" : a0in > 0 ? "sell" : a1in > 0 ? "buy" : "sell";
        const b3trRaw = a0out > 0 ? a0out : a0in;
        const bvetRaw = a1out > 0 ? a1out : a1in;
        const b3tr = b3trRaw / 1e18;
        const bvet = bvetRaw / 1e18;
        return {
          id: t.eventID || t.txId,
          txId: t.txId,
          side,
          usd: Number(t.usdValue) || 0,
          amount: b3tr,
          b3tr,
          bvet,
          time: t.createdAt || t.updatedAt,
          block: t.blockNumber,
          wallet: t.txOrigin || t.sender || t.toAddress || null,
          sender: t.sender || null,
          to: t.toAddress || null,
        };
      });
      const hasMore = raw.length >= pageSize;
      return ok({ trades: rows, page, pageSize, hasMore });
    }


    case "chart": {
      const range = String(b.range || "1h");
      const customMs = Number(b.ms) || 0;
      const nowSec = Math.floor(Date.now() / 1000);
      const presets = {
        "15m": { sec: 15 * 60, res: "1" },
        "1h": { sec: 60 * 60, res: "1" },
        "4h": { sec: 4 * 60 * 60, res: "5" },
        "12h": { sec: 12 * 60 * 60, res: "15" },
        "24h": { sec: 24 * 60 * 60, res: "15" },
        "7d": { sec: 7 * 24 * 60 * 60, res: "60" },
        "30d": { sec: 30 * 24 * 60 * 60, res: "240" },
        all: { sec: 400 * 24 * 60 * 60, res: "1D" },
      };
      let sec;
      let res;
      if (range === "custom" && customMs > 0) {
        sec = Math.floor(customMs / 1000);
        if (sec <= 3600) res = "1";
        else if (sec <= 6 * 3600) res = "5";
        else if (sec <= 48 * 3600) res = "15";
        else if (sec <= 14 * 24 * 3600) res = "60";
        else if (sec <= 90 * 24 * 3600) res = "240";
        else res = "1D";
      } else {
        const p = presets[range] || presets["1h"];
        sec = p.sec;
        res = p.res;
      }
      sec = Math.max(sec, 600);
      const from = nowSec - sec;

      // current USD price
      let usd = null;
      try {
        const pr = await fetch(
          `https://www.betterswap.io/api/token-prices/stats?addresses=${TOKEN}`,
          { cache: "no-store", signal: AbortSignal.timeout(8000) }
        );
        if (pr.ok) {
          const j = await pr.json();
          usd = Number(j?.[0]?.price) || null;
        }
      } catch {}

      // BetterSwap OHLCV bars (pair ratio) → scale to USD
      let bars = [];
      try {
        const br = await fetch("https://charts.betterswap.io/bars", {
          method: "POST",
          headers: { "content-type": "application/json", accept: "application/json" },
          body: JSON.stringify({
            pairAddress: PAIR,
            from,
            to: nowSec,
            resolution: res,
            isInverted: false,
            decimal0: 18,
            decimal1: 18,
            countBack: 500,
          }),
          signal: AbortSignal.timeout(12000),
        });
        if (br.ok) bars = (await br.json()) || [];
      } catch {}

      if (!Array.isArray(bars) || bars.length < 2) {
        // fallback: local price_history
        const { data: h } = await db
          .from("price_history")
          .select("ts,price")
          .gte("ts", new Date((nowSec - sec) * 1000).toISOString())
          .order("ts", { ascending: true })
          .limit(5000);
        const history = (h || []).map((x) => ({
          ts: x.ts,
          price: Number(x.price),
        }));
        return ok({ history, source: "local", usd });
      }

      // keep only bars inside requested window
      const fromMs = from * 1000;
      bars = bars.filter((bar) => Number(bar.time) >= fromMs);
      if (bars.length < 2) {
        bars = (await (async () => {
          try {
            const br = await fetch("https://charts.betterswap.io/bars", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({
                pairAddress: PAIR,
                from,
                to: nowSec,
                resolution: res,
                isInverted: false,
                decimal0: 18,
                decimal1: 18,
                countBack: 500,
              }),
              signal: AbortSignal.timeout(12000),
            });
            return br.ok ? (await br.json()) || [] : [];
          } catch {
            return [];
          }
        })());
      }

      const lastClose = Number(bars[bars.length - 1]?.close) || 0;
      const scale = usd && lastClose > 0 ? usd / lastClose : 1;
      const history = bars
        .map((bar) => ({
          ts: new Date(bar.time).toISOString(),
          price: Number(bar.close) * scale,
        }))
        .filter((x) => x.price > 0 && new Date(x.ts).getTime() >= fromMs - 60000);

      // append current usd point
      if (usd > 0) {
        history.push({ ts: new Date().toISOString(), price: usd });
      }

      return ok({ history, source: "betterswap", usd, resolution: res });
    }

    case "create": {
      const a = b.alert || {};
      const v = Number(a.value);
      if (
        !["above", "below", "exact", "drop", "rise", "spread"].includes(a.type) ||
        !(v > 0)
      )
        return err("Enter a valid value");
      const row = {
        type: a.type,
        message: String(a.message || "").slice(0, 200) || null,
        repeat: !!a.repeat,
        cooldown_min: Math.max(0, Number(a.cooldown) || 0),
      };
      if (a.type === "above" || a.type === "below" || a.type === "exact") {
        row.target = v;
      } else {
        row.pct = v;
        row.window_min = Math.max(1, Math.min(1440, Number(a.window) || 15));
      }
      const { error } = await db.from("alerts").insert(row);
      return error ? err(error.message, 500) : ok();
    }

    case "toggle": {
      await db
        .from("alerts")
        .update({ active: !!b.active, armed: true })
        .eq("id", b.id);
      return ok();
    }

    case "remove": {
      await db.from("alerts").delete().eq("id", b.id);
      return ok();
    }

    case "clearLogs": {
      await db.from("alert_logs").delete().neq("id", 0);
      return ok();
    }

    case "subscribe": {
      const s = b.sub;
      if (!s?.endpoint || !s?.keys?.p256dh || !s?.keys?.auth)
        return err("Bad subscription");
      await db.from("push_subs").upsert({
        endpoint: s.endpoint,
        p256dh: s.keys.p256dh,
        auth: s.keys.auth,
      });
      return ok();
    }

    case "test": {
      webpush.setVapidDetails(
        process.env.VAPID_SUBJECT,
        process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
        process.env.VAPID_PRIVATE_KEY
      );
      const { data: subs } = await db.from("push_subs").select("*");
      if (!subs?.length)
        return err("Turn on notifications on this phone first");
      let sent = 0;
      await Promise.all(
        subs.map(async (s) => {
          try {
            await webpush.sendNotification(
              {
                endpoint: s.endpoint,
                keys: { p256dh: s.p256dh, auth: s.auth },
              },
              JSON.stringify({
                title: "B3TR Alerts",
                body: "Test notification — alerts are working",
                tag: "test",
              }),
              { urgency: "high", TTL: 300 }
            );
            sent++;
          } catch (e) {
            if ([404, 410].includes(e.statusCode))
              await db.from("push_subs").delete().eq("endpoint", s.endpoint);
          }
        })
      );
      return sent
        ? ok({ sent })
        : err("Could not deliver. Turn notifications off and on again.");
    }

    default:
      return err("Unknown action");
  }
}
