import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const db = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
);
webpush.setVapidDetails(
  Deno.env.get("VAPID_SUBJECT")!,
  Deno.env.get("VAPID_PUBLIC_KEY")!,
  Deno.env.get("VAPID_PRIVATE_KEY")!
);

const TOKEN = "0x5ef79995fe8a89e0812330e4378eb2660cede699";
const j = (o: unknown, s = 200) =>
  new Response(JSON.stringify(o), {
    status: s,
    headers: { "content-type": "application/json" },
  });

const getJson = async (u: string) => {
  const r = await fetch(u, {
    headers: { accept: "application/json" },
    signal: AbortSignal.timeout(8000),
  });
  if (!r.ok) throw new Error(`${u} -> ${r.status}`);
  return r.json();
};

const st = async (k: string) =>
  (await db.from("app_state").select("value").eq("key", k).maybeSingle()).data
    ?.value;
const setSt = (k: string, v: unknown) =>
  db.from("app_state").upsert({ key: k, value: v });

async function push(title: string, body: string, tag: string) {
  const { data: subs } = await db.from("push_subs").select("*");
  let sent = 0;
  await Promise.all(
    (subs ?? []).map(async (s) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: s.endpoint,
            keys: { p256dh: s.p256dh, auth: s.auth },
          },
          JSON.stringify({ title, body, tag }),
          { urgency: "high", TTL: 600 }
        );
        sent++;
      } catch (e: any) {
        if (e?.statusCode === 404 || e?.statusCode === 410) {
          await db.from("push_subs").delete().eq("endpoint", s.endpoint);
        }
      }
    })
  );
  return sent;
}

Deno.serve(async (req) => {
  if (req.headers.get("x-cron-secret") !== Deno.env.get("CRON_SECRET")) {
    return j({ error: "unauthorized" }, 401);
  }
  const body = await req.json().catch(() => ({}));
  const now = Date.now();

  if (body.mode === "watchdog") {
    const last = await st("last_ok");
    if (last && now - last > 120000 && !(await st("down"))) {
      await setSt("down", true);
      await push(
        "⚠️ Price checker stopped",
        "No price update for 2+ minutes. Open the app to check.",
        "sys"
      );
    }
    return j({ ok: true });
  }

  let price: number;
  try {
    const d = await getJson(
      `https://www.betterswap.io/api/token-prices/stats?addresses=${TOKEN}`
    );
    price = Number(d?.[0]?.price);
  } catch (e) {
    return j({ error: String(e) }, 502);
  }
  if (!(price > 0) || !isFinite(price)) return j({ error: "bad price" }, 502);

  // Sanity guard: >50% jump must be confirmed twice
  const lastP = await st("last_price");
  if (lastP && Math.abs(price - lastP) / lastP > 0.5) {
    const pend = await st("pending");
    if (!pend || Math.abs(pend - price) / pend > 0.1) {
      await setSt("pending", price);
      return j({ pending: price });
    }
  }
  await setSt("pending", null);
  await db.from("price_history").insert({ price });
  await setSt("last_price", price);
  await setSt("last_ok", now);
  if (await st("down")) {
    await setSt("down", false);
    await push(
      "✅ Checker is back",
      "Price monitoring is running again.",
      "sys"
    );
  }

  const { data: alerts } = await db
    .from("alerts")
    .select("*")
    .eq("active", true);

  let ref: number | null = null;
  if (alerts?.some((a) => a.type === "spread")) {
    try {
      ref =
        Number(
          (
            await getJson(
              "https://api.coingecko.com/api/v3/simple/price?ids=vebetterdao&vs_currencies=usd"
            )
          )?.vebetterdao?.usd
        ) || null;
    } catch {
      /* ignore */
    }
  }

  let fired = 0;
  for (const a of alerts ?? []) {
    let hit = false,
      chg = "";
    if (a.type === "above") hit = price >= a.target;
    else if (a.type === "below") hit = price <= a.target;
    else if (a.type === "exact") {
      // hit when price is within 0.15% of target
      const tol = Math.max(a.target * 0.0015, 1e-9);
      hit = Math.abs(price - a.target) <= tol;
      chg = "exact level";
    } else if (a.type === "drop" || a.type === "rise") {
      const since = new Date(
        now - (a.window_min || 15) * 60000
      ).toISOString();
      const { data: h } = await db
        .from("price_history")
        .select("price")
        .gte("ts", since);
      if (h && h.length > 1) {
        const ps = h.map((x) => Number(x.price));
        const base = a.type === "drop" ? Math.max(...ps) : Math.min(...ps);
        const c = ((price - base) / base) * 100;
        hit = a.type === "drop" ? c <= -a.pct : c >= a.pct;
        chg = `${c.toFixed(1)}% in ${a.window_min}m`;
      }
    } else if (a.type === "spread" && ref) {
      const sp = ((price - ref) / ref) * 100;
      hit = Math.abs(sp) >= a.pct;
      chg = `${sp.toFixed(1)}% vs ref $${ref}`;
    }

    if (!hit) {
      if (!a.armed) await db.from("alerts").update({ armed: true }).eq("id", a.id);
      continue;
    }
    if (!a.armed) continue;
    if (
      a.last_triggered &&
      now - new Date(a.last_triggered).getTime() <
        (a.cooldown_min || 0) * 60000
    )
      continue;

    const p = `$${price.toFixed(6)}`;
    const msg = (a.message || "B3TR {price} ({change})")
      .replaceAll("{price}", p)
      .replaceAll("{target}", String(a.target ?? a.pct ?? ""))
      .replaceAll("{change}", chg || "target hit")
      .trim();
    const sent = await push("B3TR Alert", msg, `alert-${a.id}`);
    await db
      .from("alert_logs")
      .insert({ alert_id: a.id, price, message: msg, sent });
    await db
      .from("alerts")
      .update({
        armed: false,
        last_triggered: new Date().toISOString(),
        active: a.repeat,
      })
      .eq("id", a.id);
    fired++;
  }
  return j({ ok: true, price, fired });
});
