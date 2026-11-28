const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8",
      "access-control-allow-origin": "*",
      "access-control-allow-methods": "GET,POST,OPTIONS",
      "access-control-allow-headers": "Content-Type,Authorization" }
  });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, {headers:{
      "access-control-allow-origin":"*",
      "access-control-allow-methods":"GET,POST,OPTIONS",
      "access-control-allow-headers":"Content-Type,Authorization"
    }});

    if (url.pathname === "/api/rounds" && request.method === "GET") {
      const limit = Math.min(Number(url.searchParams.get("limit") || 100), 500);
      const { results } = await env.DB.prepare(
        "SELECT id, round_id, multiplier, source, created_at FROM rounds ORDER BY id DESC LIMIT ?"
      ).bind(limit).all();
      return json(results);
    }

    if (url.pathname === "/api/round" && request.method === "POST") {
      const auth = request.headers.get("Authorization") || "";
      if (!env.INGEST_TOKEN || auth !== `Bearer ${env.INGEST_TOKEN}`) {
        return json({error:"unauthorized"}, 401);
      }
      let body;
      try { body = await request.json(); } catch { return json({error:"invalid_json"}, 400); }
      const multiplier = Number(body.multiplier);
      if (!Number.isFinite(multiplier) || multiplier < 1 || multiplier > 1000000) {
        return json({error:"multiplier_must_be_number_gte_1"}, 400);
      }
      const roundId = body.round_id ? String(body.round_id).slice(0,120) : null;
      const source = String(body.source || "authorized-feed").slice(0,80);
      try {
        await env.DB.prepare(
          "INSERT INTO rounds (round_id, multiplier, source) VALUES (?, ?, ?)"
        ).bind(roundId, multiplier, source).run();
      } catch (e) {
        if (roundId) return json({ok:true, duplicate:true});
        throw e;
      }
      return json({ok:true});
    }

    if (url.pathname === "/api/round" && request.method === "DELETE") {
      const auth = request.headers.get("Authorization") || "";
      if (!env.INGEST_TOKEN || auth !== `Bearer ${env.INGEST_TOKEN}`) return json({error:"unauthorized"},401);
      await env.DB.prepare("DELETE FROM rounds").run();
      return json({ok:true});
    }

    if (url.pathname === "/telegram" && request.method === "POST") {
      if (!env.TELEGRAM_BOT_TOKEN) return json({ok:false, error:"missing_bot_token"}, 500);
      const update = await request.json();
      const msg = update.message;
      if (!msg?.chat?.id) return json({ok:true});
      const appUrl = env.MINI_APP_URL || new URL("/", request.url).toString();
      const text = "پنل EPIC ROCKET AI آماده است. برای مشاهده تحلیل‌ها از دکمه زیر استفاده کن.";
      const payload = {
        chat_id: msg.chat.id,
        text,
        reply_markup: { inline_keyboard: [[{text:"باز کردن مینی‌اپ", web_app:{url:appUrl}}]] }
      };
      await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method:"POST", headers:{"content-type":"application/json"}, body:JSON.stringify(payload)
      });
      return json({ok:true});
    }

    return env.ASSETS.fetch(request);
  }
};
