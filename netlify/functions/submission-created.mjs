// Netlify runs this automatically after every verified Netlify Forms submission (event-triggered
// function: the file name is the event). It pushes the lead to Telegram so it is seen within seconds.
//
// Needs two environment variables, set in the Netlify UI (never in this public repo):
//   TELEGRAM_BOT_TOKEN  - the bot's HTTP API token
//   TELEGRAM_CHAT_ID    - the chat to notify (for a private chat, your numeric Telegram user id)

const PAYLOAD_KG = 3600;
const LB_PER_KG = 2.20462;

const escapeHtml = (s) =>
  String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Rough weight check on the free-text message. Only a hint for triage - always confirm with the customer.
function weightHint(text) {
  const re = /(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s*(kg|kgs|kilos?|lb|lbs|pounds?|tonnes?|tons?|t)\b/gi;
  const found = [];
  for (const m of String(text ?? "").matchAll(re)) {
    const n = parseFloat(m[1].replace(/,/g, ""));
    const unit = m[2].toLowerCase();
    let kg;
    if (unit.startsWith("k")) kg = n;
    else if (unit.startsWith("l") || unit.startsWith("p")) kg = n / LB_PER_KG;
    else kg = n * 1000; // tonne / ton / t - treated as metric
    found.push({ said: m[0], kg });
  }
  if (!found.length) return "⚖️ No weight mentioned - ask for it.";
  const heaviest = found.reduce((a, b) => (b.kg > a.kg ? b : a));
  const kg = Math.round(heaviest.kg);
  return kg > PAYLOAD_KG
    ? `⛔ "${escapeHtml(heaviest.said)}" ≈ ${kg.toLocaleString()} kg - OVER the ${PAYLOAD_KG.toLocaleString()} kg payload`
    : `✅ "${escapeHtml(heaviest.said)}" ≈ ${kg.toLocaleString()} kg - within the ${PAYLOAD_KG.toLocaleString()} kg payload`;
}

export const handler = async (event) => {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) {
    console.error("TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID is not set");
    return { statusCode: 500, body: "not configured" };
  }

  const { payload = {} } = JSON.parse(event.body || "{}");
  const d = payload.data || {};
  const when = new Date(payload.created_at || Date.now()).toLocaleString("en-CA", {
    timeZone: "America/Vancouver", dateStyle: "medium", timeStyle: "short",
  });

  const lines = [
    `🚚 <b>New Verbena lead</b> (${escapeHtml(payload.form_name || "contact")} form)`,
    `🕒 ${escapeHtml(when)}`,
    "",
    `👤 <b>${escapeHtml(d.name || "(no name)")}</b>${d.company ? ` - ${escapeHtml(d.company)}` : ""}`,
    d.phone ? `📞 ${escapeHtml(d.phone)}` : "📞 (no phone)",
    d.email ? `✉️ ${escapeHtml(d.email)}` : "✉️ (no email)",
    "",
    `💬 ${escapeHtml(d.message || "(no message)")}`,
    "",
    weightHint(d.message),
  ];
  const text = lines.join("\n").slice(0, 4000); // Telegram caps messages at 4096 chars

  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML", disable_web_page_preview: true }),
  });
  const body = await res.text();
  if (!res.ok) {
    console.error(`Telegram sendMessage failed: ${res.status} ${body}`);
    return { statusCode: 502, body: "telegram error" };
  }
  console.log("Lead forwarded to Telegram");
  return { statusCode: 200, body: "ok" };
};
