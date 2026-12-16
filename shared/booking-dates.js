export const LESSON_TIMES = ["8:00 AM", "10:00 AM", "12:00 PM", "2:00 PM", "4:00 PM", "6:00 PM"];

const LESSON_TIME_MINUTES = {
  "8:00 AM": 8 * 60,
  "10:00 AM": 10 * 60,
  "12:00 PM": 12 * 60,
  "2:00 PM": 14 * 60,
  "4:00 PM": 16 * 60,
  "6:00 PM": 18 * 60,
};

const PACIFIC = "America/Los_Angeles";

export function isIsoDate(value) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export function pacificTodayISO(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: PACIFIC,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function pacificTodayParts(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: PACIFIC,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const pick = (type) => Number(parts.find((part) => part.type === type)?.value);
  return {
    year: pick("year"),
    month: pick("month"),
    day: pick("day"),
    iso: pacificTodayISO(now),
  };
}

export function isoDateForParts(year, month, day) {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function pacificMinutesNow(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: PACIFIC,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  let hour = Number(parts.find((part) => part.type === "hour")?.value);
  const minute = Number(parts.find((part) => part.type === "minute")?.value);
  if (hour === 24) hour = 0;
  return hour * 60 + minute;
}

export function formatIsoDateLabel(iso) {
  if (!isIsoDate(iso)) return "";
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export function formatPacificTimestamp(now = new Date()) {
  const formatted = new Intl.DateTimeFormat("en-US", {
    timeZone: PACIFIC,
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(now);
  return `${formatted} Pacific`;
}

export function isBookableSlot({ lessonDate, lessonTime, now = new Date() } = {}) {
  if (!isIsoDate(lessonDate) || !LESSON_TIMES.includes(lessonTime)) return false;
  const today = pacificTodayISO(now);
  if (lessonDate < today) return false;
  if (lessonDate > today) return true;
  const start = LESSON_TIME_MINUTES[lessonTime];
  return start > pacificMinutesNow(now);
}
