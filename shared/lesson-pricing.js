export const ADD_ONS = {
  photos: { id: "photos", name: "Pro Photos", amount: 5900 },
  rashguard: { id: "rashguard", name: "Rashguard", amount: 4500 },
  shirt: { id: "shirt", name: "Lesson Tee", amount: 3000 },
  hat: { id: "hat", name: "Surf Hat", amount: 3500 },
};

export const BUNDLE_DISCOUNT_CENTS = 1000;

export const LESSON_PACKAGES = {
  group: {
    id: "group",
    name: "1-Hour Lesson",
    unitAmount: 8900,
    minSurfers: 1,
    maxSurfers: 6,
    duration: "1 hour",
    priceLabel: "$89/person",
    sub: "1 hour, up to 6 people",
    limitNote: "The 1-hour lesson is $89 per person. Book 1 to 6 people in your party.",
  },
  private: {
    id: "private",
    name: "2-Hour Private",
    unitAmount: 13900,
    minSurfers: 1,
    maxSurfers: 4,
    duration: "2 hours",
    priceLabel: "$139/person",
    sub: "2× the water time for $50 more",
    limitNote: "The private lesson is 2 hours and $139 per person. That is twice the water time of the 1-hour lesson for $50 more. One booking can include up to 4 people, each at this rate.",
  },
  vip: {
    id: "vip",
    name: "Ultimate VIP",
    unitAmount: 27900,
    minSurfers: 1,
    maxSurfers: 2,
    duration: "2 hours",
    priceLabel: "$279/person",
    sub: "2-hour private lesson plus photos and video",
    limitNote: "Ultimate VIP is $279 per person, for 1 or 2 people. It is a 2-hour private lesson with photos, video, a highlights reel, and a rash guard. For more than 2 people, book the 1-hour lesson and add photos.",
  },
};

export const ADD_ON_NOTE = "Add-ons are charged once per booking, not once per person.";

export function formatDollars(cents) {
  const amount = Number(cents);
  if (!Number.isFinite(amount)) return "$0";
  return `$${Math.round(amount / 100)}`;
}

export function clampSurferCount(packageId, count) {
  const pkg = LESSON_PACKAGES[packageId] || LESSON_PACKAGES.private;
  const rounded = Math.round(Number(count));
  if (!Number.isFinite(rounded)) return pkg.minSurfers;
  return Math.min(pkg.maxSurfers, Math.max(pkg.minSurfers, rounded));
}

function uniqueAddOnIds(addOnIds) {
  if (!Array.isArray(addOnIds)) return { ok: false, error: "Unknown add-on." };
  const unique = [];
  for (const id of addOnIds) {
    if (typeof id !== "string" || !ADD_ONS[id]) return { ok: false, error: "Unknown add-on." };
    if (!unique.includes(id)) unique.push(id);
  }
  return { ok: true, ids: unique };
}

export function quoteLesson({ packageId, surferCount, addOnIds = [] }) {
  const pkg = LESSON_PACKAGES[packageId];
  if (!pkg) return { ok: false, error: "Unknown lesson." };

  const surfers = typeof surferCount === "string" ? Number(surferCount) : Number(surferCount);
  if (!Number.isInteger(surfers) || surfers < pkg.minSurfers || surfers > pkg.maxSurfers) {
    return {
      ok: false,
      error: `${pkg.name} can be booked for ${pkg.minSurfers} to ${pkg.maxSurfers} surfers.`,
    };
  }

  const addOnResult = uniqueAddOnIds(addOnIds);
  if (!addOnResult.ok) return addOnResult;

  const addOns = addOnResult.ids.map((id) => ADD_ONS[id]);
  const lessonAmount = pkg.unitAmount * surfers;
  const addOnAmount = addOns.reduce((sum, item) => sum + item.amount, 0);
  const bundleDiscount = addOns.length >= 2 ? BUNDLE_DISCOUNT_CENTS : 0;
  const amount = lessonAmount + addOnAmount - bundleDiscount;

  return {
    ok: true,
    packageId: pkg.id,
    packageName: pkg.name,
    duration: pkg.duration,
    unitAmount: pkg.unitAmount,
    surferCount: surfers,
    addOns,
    addOnIds: addOnResult.ids,
    lessonAmount,
    addOnAmount,
    bundleDiscount,
    amount,
    lessonLine: `${formatDollars(pkg.unitAmount)} × ${surfers} = ${formatDollars(lessonAmount)}`,
    totalLabel: formatDollars(amount),
  };
}
