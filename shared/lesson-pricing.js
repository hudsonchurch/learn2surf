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
    name: "Group Lesson",
    unitAmount: 8900,
    minSurfers: 1,
    maxSurfers: 6,
    priceLabel: "$89/person",
    sub: "4-6 students per coach",
    limitNote: "Group lessons are $89 per person. A coach takes 4 to 6 students. Reserve 1 to 6 spots for your party. If you reserve fewer than 4, other students may share the lesson.",
  },
  private: {
    id: "private",
    name: "Private Lesson",
    unitAmount: 13900,
    minSurfers: 1,
    maxSurfers: 4,
    priceLabel: "$139/person",
    sub: "Private coaching, up to 4 people",
    limitNote: "Private lessons are $139 per person. There is no couple or small-group discount. One booking can include up to 4 people, each at the private rate.",
  },
  vip: {
    id: "vip",
    name: "Ultimate VIP",
    unitAmount: 27900,
    minSurfers: 1,
    maxSurfers: 2,
    priceLabel: "$279/person",
    sub: "Private lesson plus premium extras",
    limitNote: "Ultimate VIP is $279 per person, for 1 or 2 people. For more than 2, book a group lesson and add photos.",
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
