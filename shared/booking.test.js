import test from "node:test";
import assert from "node:assert/strict";
import { quoteLesson } from "./lesson-pricing.js";
import { formatPacificTimestamp, isBookableSlot, pacificTodayISO } from "./booking-dates.js";
import { buildTelegramText, onRequestPost } from "../functions/api/lead-response.js";

test("three group surfers are $89 each", () => {
  const quote = quoteLesson({ packageId: "group", surferCount: 3, addOnIds: [] });
  assert.equal(quote.ok, true);
  assert.equal(quote.amount, 26700);
  assert.equal(quote.totalLabel, "$267");
  assert.equal(quote.lessonLine, "$89 × 3 = $267");
});

test("add-ons stay once per booking and the two-item bundle still saves $10", () => {
  const withPhotos = quoteLesson({ packageId: "group", surferCount: 3, addOnIds: ["photos"] });
  assert.equal(withPhotos.amount, 32600);

  const bundled = quoteLesson({
    packageId: "group",
    surferCount: 3,
    addOnIds: ["photos", "rashguard"],
  });
  assert.equal(bundled.lessonAmount, 26700);
  assert.equal(bundled.addOnAmount, 10400);
  assert.equal(bundled.bundleDiscount, 1000);
  assert.equal(bundled.amount, 36100);
});

test("private and VIP multiply per person and reject counts above the cap", () => {
  const pair = quoteLesson({ packageId: "private", surferCount: 2, addOnIds: [] });
  assert.equal(pair.amount, 27800);

  const vipPair = quoteLesson({ packageId: "vip", surferCount: 2, addOnIds: [] });
  assert.equal(vipPair.amount, 55800);

  assert.equal(quoteLesson({ packageId: "group", surferCount: 7, addOnIds: [] }).ok, false);
  assert.equal(quoteLesson({ packageId: "private", surferCount: 5, addOnIds: [] }).ok, false);
  assert.equal(quoteLesson({ packageId: "vip", surferCount: 3, addOnIds: [] }).ok, false);
  assert.equal(quoteLesson({ packageId: "group", surferCount: 0, addOnIds: [] }).ok, false);
});

test("past Pacific dates and earlier times today cannot be booked", () => {
  const morning = new Date("2026-12-16T18:00:00Z");
  assert.equal(pacificTodayISO(morning), "2026-12-16");
  assert.equal(isBookableSlot({ lessonDate: "2026-12-04", lessonTime: "10:00 AM", now: morning }), false);
  assert.equal(isBookableSlot({ lessonDate: "2026-12-16", lessonTime: "8:00 AM", now: morning }), false);
  assert.equal(isBookableSlot({ lessonDate: "2026-12-16", lessonTime: "10:00 AM", now: morning }), false);
  assert.equal(isBookableSlot({ lessonDate: "2026-12-16", lessonTime: "12:00 PM", now: morning }), true);
  assert.equal(isBookableSlot({ lessonDate: "2026-12-18", lessonTime: "8:00 AM", now: morning }), true);

  const stillPreviousEvening = new Date("2026-12-16T07:30:00Z");
  assert.equal(pacificTodayISO(stillPreviousEvening), "2026-12-15");
});

test("telegram text stamps the send time separately from the requested lesson date", () => {
  const sentAt = new Date("2026-12-16T18:05:00Z");
  const text = buildTelegramText({
    type: "booking_started",
    name: "Avery Lee",
    email: "avery@example.com",
    packageName: "1-Hour Lesson",
    surferCount: 3,
    lessonLine: "$89 × 3 = $267",
    addOns: ["Pro Photos"],
    total: "$326",
    locationName: "Del Mar",
    lessonDate: "Thu, Dec 4",
    lessonTime: "10:00 AM",
    page: "/schedule",
  }, sentAt);

  assert.match(text, /Alert sent: Dec 16, 2026, 10:05 AM Pacific/);
  assert.match(text, /Surfers: 3/);
  assert.match(text, /Total: \$326/);
  assert.match(text, /Requested lesson date: Thu, Dec 4/);
  assert.equal(text.includes("\nDate:"), false);
  assert.equal(formatPacificTimestamp(sentAt), "Dec 16, 2026, 10:05 AM Pacific");
});

test("a past booking is refused before Telegram is called", async () => {
  let fetched = false;
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => {
    fetched = true;
    return new Response(JSON.stringify({ ok: true, result: { message_id: 1 } }), { status: 200 });
  };

  try {
    const response = await onRequestPost({
      env: { LEARN2SURF_TELEGRAM_BOT_TOKEN: "test-token", LEARN2SURF_TELEGRAM_CHAT_ID: "1" },
      request: new Request("https://learn2surfsd.com/api/lead-response", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "booking_started",
          lead: {
            name: "Avery Lee",
            email: "avery@example.com",
            packageId: "group",
            surferCount: 3,
            lessonDate: "Thu, Dec 4",
            lessonDateIso: "2026-12-04",
            lessonTime: "10:00 AM",
            addOnIds: [],
          },
        }),
      }),
    });
    assert.equal(response.status, 400);
    assert.equal(fetched, false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("a current booking alerts Telegram immediately", async () => {
  const calls = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    calls.push({ url: String(url), body: JSON.parse(options.body) });
    return new Response(JSON.stringify({ ok: true, result: { message_id: 7 } }), { status: 200 });
  };

  try {
    const response = await onRequestPost({
      env: { LEARN2SURF_TELEGRAM_BOT_TOKEN: "test-token", LEARN2SURF_TELEGRAM_CHAT_ID: "99" },
      request: new Request("https://learn2surfsd.com/api/lead-response", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "booking_started",
          lead: {
            name: "Avery Lee",
            email: "avery@example.com",
            packageId: "group",
            surferCount: 3,
            lessonDate: "Sun, Dec 20",
            lessonDateIso: "2026-12-20",
            lessonTime: "10:00 AM",
            addOnIds: [],
          },
        }),
      }),
    });
    const payload = await response.json();
    assert.equal(response.status, 200);
    assert.equal(payload.telegramSent, true);
    assert.equal(calls.length, 1);
    assert.match(calls[0].url, /^https:\/\/api\.telegram\.org\/bottest-token\/sendMessage$/);
    assert.equal(calls[0].body.chat_id, "99");
    assert.match(calls[0].body.text, /Package: 1-Hour Lesson/);
    assert.match(calls[0].body.text, /Surfers: 3/);
    assert.match(calls[0].body.text, /Total: \$267/);
    assert.match(calls[0].body.text, /Alert sent:/);
    assert.match(calls[0].body.text, /Requested lesson date: Sun, Dec 20/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
