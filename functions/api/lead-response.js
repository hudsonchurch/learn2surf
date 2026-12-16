function cleanString(value, maxLength = 500) {
  if (typeof value !== "string") return "";
  return value.trim().replace(/\s+/g, " ").slice(0, maxLength);
}

function cleanMultiline(value, maxLength = 2000) {
  if (typeof value !== "string") return "";
  return value.trim().replace(/\r\n/g, "\n").slice(0, maxLength);
}

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function listText(items) {
  if (!Array.isArray(items) || !items.length) return "";
  return items
    .map((item) => cleanString(item, 120))
    .filter(Boolean)
    .join(", ");
}

function normalizeLead(payload) {
  return {
    type: cleanString(payload?.type, 60),
    page: cleanString(payload?.page, 200),
    name: cleanString(payload?.lead?.name, 120),
    email: cleanString(payload?.lead?.email, 160).toLowerCase(),
    question: cleanMultiline(payload?.lead?.question, 2500),
    packageName: cleanString(payload?.lead?.packageName, 120),
    locationName: cleanString(payload?.lead?.locationName, 120),
    lessonDate: cleanString(payload?.lead?.lessonDate, 120),
    lessonTime: cleanString(payload?.lead?.lessonTime, 120),
    bookingUrl: cleanString(payload?.lead?.bookingUrl, 500),
    addOns: Array.isArray(payload?.lead?.addOns) ? payload.lead.addOns : [],
  };
}

function buildTelegramText(lead) {
  const addOns = listText(lead.addOns);
  const lines = [
    lead.type === "question" ? "New Learn2Surf question" : "Learn2Surf booking started",
    lead.name && `Name: ${lead.name}`,
    lead.email && `Email: ${lead.email}`,
    lead.packageName && `Package: ${lead.packageName}`,
    lead.locationName && `Location: ${lead.locationName}`,
    lead.lessonDate && `Date: ${lead.lessonDate}`,
    lead.lessonTime && `Time: ${lead.lessonTime}`,
    addOns && `Add-ons: ${addOns}`,
    lead.question && `Question: ${lead.question.length > 350 ? `${lead.question.slice(0, 347)}...` : lead.question}`,
    lead.page && `Page: ${lead.page}`,
  ];

  return lines.filter(Boolean).join("\n");
}

async function sendTelegramAlert(env, text) {
  const botToken = env.LEARN2SURF_TELEGRAM_BOT_TOKEN || env.TELEGRAM_BOT_TOKEN;
  const chatId = env.LEARN2SURF_TELEGRAM_CHAT_ID || env.TELEGRAM_CHAT_ID;

  if (!botToken || !chatId) {
    return { channel: "telegram", ok: false, skipped: true, error: "Telegram not configured" };
  }

  const resp = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      disable_web_page_preview: true,
    }),
  });

  const data = await resp.json();
  if (!resp.ok || !data.ok) {
    return { channel: "telegram", ok: false, error: "Telegram request failed", details: data };
  }

  return { channel: "telegram", ok: true, id: data.result?.message_id || null };
}

export async function onRequestPost(context) {
  try {
    const payload = await context.request.json();
    const lead = normalizeLead(payload);

    if (!["question", "booking_started"].includes(lead.type)) {
      return Response.json({ error: "Unsupported lead type." }, { status: 400 });
    }

    if (!lead.name || !lead.email || !isValidEmail(lead.email)) {
      return Response.json({ error: "A valid name and email are required." }, { status: 400 });
    }

    if (lead.type === "question" && !lead.question) {
      return Response.json({ error: "Question text is required." }, { status: 400 });
    }

    const results = [await sendTelegramAlert(context.env, buildTelegramText(lead))];

    const successful = results.filter((result) => result.ok);
    const configured = results.filter((result) => !result.skipped);
    const failed = results
      .filter((result) => !result.ok && !result.skipped)
      .map(({ channel, error }) => ({ channel, error }));

    if (!successful.length) {
      return Response.json(
        {
          error: configured.length ? "All notification channels failed" : "No notification channels configured",
          channels: results,
        },
        { status: 500 }
      );
    }

    return Response.json({
      ok: true,
      leadType: lead.type,
      telegramSent: results.some((result) => result.channel === "telegram" && result.ok),
      failedChannels: failed,
      channels: results,
    });
  } catch (error) {
    return Response.json(
      { error: "Unexpected error", details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
