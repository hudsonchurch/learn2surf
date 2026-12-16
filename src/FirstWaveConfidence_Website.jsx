import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { loadStripe } from "@stripe/stripe-js";
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { formatIsoDateLabel, isBookableSlot, isoDateForParts, LESSON_TIMES, pacificTodayParts } from "../shared/booking-dates.js";
import { ADD_ON_NOTE, ADD_ONS, clampSurferCount, formatDollars, LESSON_PACKAGES, quoteLesson } from "../shared/lesson-pricing.js";

/*
  FIRST WAVE CONFIDENCE - San Diego Beginner Surf Lessons
  Full sales page / landing page following PRD Section 6.3
  
  Design: "Coastal Luxury Calm" - warm, premium, inviting.
  Think high-end wellness retreat meets surf culture.
  Makes a nervous adult feel SAFE, not like entering a frat party.
  
  Copy: Gary Halbert direct-response style - conversational, emotional,
  specific, story-driven. Voice of Customer language throughout.
  Belief installation mapped to each section per PRD.
*/

// ─── PALETTE ───
const P = {
  cream: "#FDF8F0",
  sand: "#F5EDE0",
  sandDark: "#EBE0CC",
  warmWhite: "#FFFDF9",
  navy: "#0F2B3C",
  navyLight: "#1A3D52",
  ocean: "#1B7FA3",
  oceanLight: "#2A9AC4",
  oceanPale: "#E8F4F8",
  seafoam: "#5FBFA0",
  seafoamPale: "#E6F5F0",
  coral: "#E8735A",
  coralPale: "#FEF0EC",
  gold: "#D4A843",
  goldPale: "#FBF5E6",
  text: "#1A1A1A",
  textMid: "#4A4A4A",
  textLight: "#7A7A7A",
  white: "#FFFFFF",
  divider: "#E8E0D4",
};

// ─── STYLES ───
const fontStack = "'NumberBubble','Playfair Display','Georgia','Times New Roman',serif";
const bodyStack = "'NumberBubble','DM Sans','Helvetica Neue','Helvetica',sans-serif";

const css = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500&family=Playfair+Display:ital,wght@0,400;0,500;0,600;0,700;0,800;1,400;1,500&family=Fredoka:wght@500;600;700&display=swap');

  @font-face {
    font-family: 'NumberBubble';
    src: local('Fredoka');
    unicode-range: U+30-39;
  }
  
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html { scroll-behavior: smooth; }
  
  .fwc-fade-in {
    opacity: 0;
    transform: translateY(24px);
    animation: fwcFadeUp 0.7s ease forwards;
  }
  @keyframes fwcFadeUp {
    to { opacity: 1; transform: translateY(0); }
  }
  .fwc-wave {
    animation: fwcWaveBob 6s ease-in-out infinite;
  }
  @keyframes fwcWaveBob {
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-8px); }
  }
  .fwc-btn {
    display: inline-flex; align-items: center; justify-content: center; gap: 8px;
    padding: 18px 40px; border-radius: 50px; border: none;
    font-family: ${bodyStack}; font-size: 17px; font-weight: 700;
    cursor: pointer; transition: all 0.3s ease;
    letter-spacing: 0.3px; text-decoration: none;
  }
  .fwc-btn-primary {
    background: ${P.ocean}; color: ${P.white};
    box-shadow: 0 4px 20px rgba(27,127,163,0.35);
  }
  .fwc-btn-primary:hover {
    background: ${P.oceanLight}; transform: translateY(-2px);
    box-shadow: 0 8px 30px rgba(27,127,163,0.4);
  }
  .fwc-btn-outline {
    background: transparent; color: ${P.ocean};
    border: 2px solid ${P.ocean};
  }
  .fwc-btn-outline:hover {
    background: ${P.oceanPale}; transform: translateY(-1px);
  }
  .fwc-section { padding: 80px 20px; max-width: 860px; margin: 0 auto; }
  .fwc-proof-grid {
    max-width: 860px; margin: 0 auto;
    display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px;
  }
  @media (max-width: 640px) {
    .fwc-section { padding: 50px 16px; }
    .fwc-btn { width: 100%; padding: 16px 22px; font-size: 16px; }
    .fwc-proof-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
    .fwc-booking-shell, .fwc-thankyou-shell { padding: 8px !important; }
    .fwc-schedule-shell { width: 100vw !important; max-width: 100vw !important; padding: 0 !important; overflow-x: hidden !important; }
    .fwc-booking-card, .fwc-thankyou-card { width: min(100%, calc(100vw - 16px)) !important; padding: 20px !important; border-radius: 18px !important; }
    .fwc-schedule-card { width: 100vw !important; max-width: 100vw !important; padding: 16px !important; border-radius: 0 !important; border-left: none !important; border-right: none !important; margin: 0 !important; overflow-x: hidden !important; }
    .fwc-booking-location-grid, .fwc-summary-grid, .fwc-addons-grid { grid-template-columns: 1fr !important; }
    .fwc-method-step { flex-direction: column; gap: 16px !important; }
    .fwc-method-step-media { width: 100% !important; min-width: 100% !important; height: 220px !important; }
    .fwc-schedule-header { padding: 18px 16px !important; align-items: flex-start !important; }
    .fwc-schedule-header-title { font-size: 24px !important; }
    .fwc-schedule-header-sub { font-size: 14px !important; }
    .fwc-schedule-body { padding: 12px !important; gap: 14px !important; }
    .fwc-scheduler-stage { flex-direction: column; gap: 16px; }
    .fwc-schedule-card, .fwc-schedule-body, .fwc-calendar-panel, .fwc-time-panel { max-width: 100% !important; overflow-x: hidden !important; }
    .fwc-calendar-panel, .fwc-calendar-panel.is-compact { width: 100% !important; transform: none !important; margin: 0 !important; padding: 12px !important; }
    .fwc-time-panel, .fwc-time-panel.is-visible { width: 100% !important; opacity: 1 !important; transform: none !important; overflow: visible !important; pointer-events: auto !important; padding: 16px !important; }
    .fwc-time-grid { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; }
    .fwc-calendar-header { margin-bottom: 12px !important; }
    .fwc-calendar-title { font-size: 20px !important; }
    .fwc-calendar-weekdays { gap: 3px !important; margin-bottom: 5px !important; }
    .fwc-calendar-weekday { font-size: 9px !important; letter-spacing: 0.2px !important; }
    .fwc-calendar-days { gap: 3px !important; }
    .fwc-calendar-day { aspect-ratio: auto !important; min-height: 34px !important; height: 34px !important; font-size: 13px !important; border-radius: 8px !important; transform: none !important; opacity: 1 !important; padding: 0 !important; }
  }
  .fwc-quote {
    position: relative; padding-left: 24px;
    border-left: 3px solid ${P.ocean};
    font-style: italic; color: ${P.textMid};
  }
  .fwc-scheduler-stage {
    display: flex;
    gap: 20px;
    align-items: flex-start;
    justify-content: center;
  }
  .fwc-calendar-panel {
    width: min(760px, 100%);
    min-width: 0;
    transition: width 520ms cubic-bezier(0.22, 1, 0.36, 1), transform 520ms cubic-bezier(0.22, 1, 0.36, 1), padding 520ms cubic-bezier(0.22, 1, 0.36, 1), margin 520ms cubic-bezier(0.22, 1, 0.36, 1);
    will-change: width, transform;
  }
  .fwc-calendar-panel.is-compact {
    width: 58%;
    transform: scale(0.92);
    transform-origin: top left;
  }
  .fwc-time-panel {
    width: 0;
    min-width: 0;
    opacity: 0;
    transform: translateX(24px);
    overflow: hidden;
    pointer-events: none;
    transition: width 520ms cubic-bezier(0.22, 1, 0.36, 1), opacity 420ms ease, transform 520ms cubic-bezier(0.22, 1, 0.36, 1), padding 520ms cubic-bezier(0.22, 1, 0.36, 1), border-color 520ms ease;
    will-change: width, opacity, transform;
  }
  .fwc-time-panel.is-visible {
    width: 42%;
    opacity: 1;
    transform: translateX(0);
    pointer-events: auto;
  }
`;

const FREE_CHECKOUT_CODE = "HUDSONFREE";
const THANK_YOU_STORAGE_KEY = "learn2surf_thankyou_booking";
const LEAD_CAPTURE_ENDPOINT = "/api/lead-response";

const ARRIVAL_GUIDE = {
  'Del Mar': {
    meet: 'Meet on the beach in front of the south entrance to Powerhouse Park, next to 1658 Coast Blvd, Del Mar, CA 92014. We recommend arriving 15 minutes early so we can get you fitted and comfortable before the lesson starts.',
    parking: 'Use nearby public parking around Coast Blvd and Powerhouse Park, and give yourself a little extra time on busy beach days.',
  },
  'Encinitas': {
    meet: 'Meet on the south side of Moonlight Beach, west of I-5 on Encinitas Blvd, Encinitas, CA 92024. Arrive 15 minutes early so we can get you checked in and set up.',
    parking: 'Moonlight Beach parking and nearby street parking are usually the easiest options. Weekends can fill up fast, so leave a little buffer.',
  },
  'La Jolla Shores': {
    meet: 'Meet in front of the lifeguard tower at La Jolla Shores, 8324 La Vereda. Please arrive 15 minutes early so we can get gear sorted before your start time.',
    parking: 'Use the La Jolla Shores beach lot if available, otherwise nearby street parking works well. Build in a few extra minutes during busy hours.',
  },
};

const FIRST_LESSON_FAQ = [
  {
    q: 'What should I bring?',
    a: 'Bring a swimsuit, towel, water, sunscreen, and dry clothes for after. We provide the surfboard, wetsuit, and coaching.',
  },
  {
    q: 'What if I have never surfed before?',
    a: 'That is exactly who this lesson is built for. We start on the sand, ease into shallow water, and coach you step by step.',
  },
  {
    q: 'What if I am nervous?',
    a: 'Totally normal. Most first-timers are. Your coach will keep things calm, patient, and beginner-friendly the whole time.',
  },
  {
    q: 'How early should I arrive?',
    a: 'Plan to arrive about 15 minutes early so we can meet you, get you fitted, and start relaxed instead of rushed.',
  },
];

function normalizeLeadText(value) {
  return typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
}

function looksLikeEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizeLeadText(value));
}

async function submitLeadResponse(payload) {
  const response = await fetch(LEAD_CAPTURE_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.error || "Could not send follow-up request.");
  }
  return data;
}

function getBookingStartStorageKey(summary, email) {
  const parts = [
    normalizeLeadText(email).toLowerCase(),
    normalizeLeadText(summary?.packageId),
    String(summary?.surferCount || ""),
    normalizeLeadText(summary?.price),
    normalizeLeadText(summary?.location),
    normalizeLeadText(summary?.lessonDateIso),
    normalizeLeadText(summary?.time),
    normalizeLeadText((summary?.addOnIds || []).join(",")),
  ];

  return `learn2surf_booking_started_${parts.join("__")}`;
}

function useBookingStartCapture({ customerName, customerEmail, summary, disabled = false }) {
  const sentRef = useRef("");
  const inflightRef = useRef("");
  const latestRef = useRef({ customerName, customerEmail, summary, disabled });
  latestRef.current = { customerName, customerEmail, summary, disabled };

  const captureBookingStart = useCallback(() => {
    const current = latestRef.current;
    if (current.disabled || current.summary?.isFreeCheckout) return;

    const name = normalizeLeadText(current.customerName);
    const email = normalizeLeadText(current.customerEmail).toLowerCase();
    const currentSummary = current.summary;
    if (!name || !looksLikeEmail(email) || !currentSummary?.dateLabel || !currentSummary?.time) return;

    const storageKey = getBookingStartStorageKey(currentSummary, email);
    if (sentRef.current === storageKey || inflightRef.current === storageKey) return;

    try {
      if (window.sessionStorage.getItem(storageKey)) {
        sentRef.current = storageKey;
        return;
      }
    } catch (error) {
      console.error("Could not read booking start cache", error);
    }

    inflightRef.current = storageKey;
    submitLeadResponse({
      type: "booking_started",
      page: window.location.pathname,
      lead: {
        name,
        email,
        packageId: currentSummary.packageId,
        packageName: currentSummary.packageName,
        surferCount: currentSummary.surferCount,
        total: currentSummary.price,
        locationName: currentSummary.location,
        lessonDate: currentSummary.dateLabel,
        lessonDateIso: currentSummary.lessonDateIso,
        lessonTime: currentSummary.time,
        addOns: Array.isArray(currentSummary.addOns) ? currentSummary.addOns.map((item) => item.name) : [],
        addOnIds: currentSummary.addOnIds || [],
        bookingUrl: window.location.href,
      },
    })
      .then(() => {
        sentRef.current = storageKey;
        try {
          window.sessionStorage.setItem(storageKey, "1");
        } catch (error) {
          console.error("Could not store booking start cache", error);
        }
      })
      .catch((error) => {
        if (inflightRef.current === storageKey) inflightRef.current = "";
        console.error("Booking start follow-up failed", error);
      });
  }, []);

  useEffect(() => {
    if (disabled || summary?.isFreeCheckout) return undefined;
    const name = normalizeLeadText(customerName);
    const email = normalizeLeadText(customerEmail).toLowerCase();
    if (!name || !looksLikeEmail(email) || !summary?.dateLabel || !summary?.time) return undefined;

    const timeoutId = window.setTimeout(captureBookingStart, 1200);
    return () => window.clearTimeout(timeoutId);
  }, [
    captureBookingStart,
    customerName,
    customerEmail,
    disabled,
    summary?.addOnIds,
    summary?.dateLabel,
    summary?.isFreeCheckout,
    summary?.lessonDateIso,
    summary?.location,
    summary?.packageId,
    summary?.packageName,
    summary?.price,
    summary?.surferCount,
    summary?.time,
  ]);

  return captureBookingStart;
}

function QuestionFormCard({ pageLabel = "homepage", compact = false, title = "Need a quick answer before booking?", subtitle = "Ask here and Learn2Surf will follow up today." }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [question, setQuestion] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    const cleanName = normalizeLeadText(name);
    const cleanEmail = normalizeLeadText(email).toLowerCase();
    const cleanQuestion = question.trim();

    if (!cleanName || !looksLikeEmail(cleanEmail) || !cleanQuestion) {
      setErrorMessage("Enter your name, email, and question.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage("");
    setStatusMessage("");

    try {
      await submitLeadResponse({
        type: "question",
        page: pageLabel,
        lead: {
          name: cleanName,
          email: cleanEmail,
          question: cleanQuestion,
          bookingUrl: typeof window !== "undefined" ? `${window.location.origin}/booking` : "/booking",
        },
      });
      setStatusMessage("Question sent. Learn2Surf will follow up today.");
      setName("");
      setEmail("");
      setQuestion("");
    } catch (error) {
      setErrorMessage(error.message || "Could not send your question.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div style={{
      background: P.white,
      border: `1px solid ${P.divider}`,
      borderRadius: compact ? 18 : 24,
      padding: compact ? 18 : 28,
      boxShadow: compact ? "none" : "0 10px 30px rgba(15,43,60,0.05)",
    }}>
      <div style={{ fontFamily: bodyStack, fontSize: 13, fontWeight: 800, color: P.gold, textTransform: "uppercase", letterSpacing: 1.1, marginBottom: 8 }}>
        Same-day follow-up
      </div>
      <div style={{ fontFamily: fontStack, fontSize: compact ? 26 : 30, color: P.navy, lineHeight: 1.1, marginBottom: 8 }}>{title}</div>
      <div style={{ fontFamily: bodyStack, fontSize: 15, color: P.textMid, lineHeight: 1.6, marginBottom: 18 }}>{subtitle}</div>

      <form onSubmit={handleSubmit} style={{ display: "grid", gap: 12 }}>
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Full name"
          style={{ padding: "15px 16px", borderRadius: 12, border: `1px solid ${P.divider}`, fontSize: 16, background: P.white, color: P.navy }}
        />
        <input
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="Email address"
          type="email"
          style={{ padding: "15px 16px", borderRadius: 12, border: `1px solid ${P.divider}`, fontSize: 16, background: P.white, color: P.navy }}
        />
        <textarea
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder="What are you unsure about?"
          rows={compact ? 4 : 5}
          style={{ padding: "15px 16px", borderRadius: 12, border: `1px solid ${P.divider}`, fontSize: 16, background: P.white, color: P.navy, resize: "vertical", minHeight: compact ? 110 : 140 }}
        />

        {statusMessage ? <div style={{ color: P.seafoam, fontSize: 14, fontWeight: 700, lineHeight: 1.5 }}>{statusMessage}</div> : null}
        {errorMessage ? <div style={{ color: P.coral, fontSize: 14, fontWeight: 700, lineHeight: 1.5 }}>{errorMessage}</div> : null}

        <button
          className="fwc-btn fwc-btn-primary"
          type="submit"
          disabled={isSubmitting}
          style={{ width: compact ? "100%" : "fit-content", opacity: isSubmitting ? 0.75 : 1 }}
        >
          {isSubmitting ? "Sending..." : "Ask Learn2Surf"}
        </button>
      </form>
    </div>
  );
}

function BookingConfirmationPage({ summary, confirmation }) {
  const safeSummary = summary || {};
  const safeConfirmation = confirmation || {};
  const guide = ARRIVAL_GUIDE[safeSummary.location] || ARRIVAL_GUIDE['Del Mar'];

  return (
    <>
      <style>{css}</style>
      <div className="fwc-thankyou-shell" style={{ minHeight: '100vh', background: P.cream, padding: 20 }}>
        <div className="fwc-thankyou-card" style={{ width: '100%', maxWidth: 760, margin: '0 auto', background: P.white, borderRadius: 20, overflow: 'hidden', boxShadow: '0 18px 48px rgba(0,0,0,0.14)', padding: 32, border: `1px solid ${P.divider}` }}>
          <div style={{ fontFamily: bodyStack, fontSize: 13, fontWeight: 700, color: P.ocean, textTransform: 'uppercase', letterSpacing: 1.2, marginBottom: 8 }}>/thankyou</div>
          <div style={{ fontFamily: fontStack, fontSize: 30, fontWeight: 700, color: P.navy, marginBottom: 8 }}>Booking confirmed</div>
          <div style={{ fontSize: 17, color: P.textMid, lineHeight: 1.55, marginBottom: 20 }}>
            {safeConfirmation.isMockCheckout
              ? 'This was a test checkout. No card was charged.'
              : safeConfirmation.isFreeCheckout
                ? 'Your free test booking is confirmed. No charge was applied.'
                : 'Your lesson is confirmed and your payment was processed successfully.'}
          </div>

          {safeSummary.packageName ? (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12, background: '#F8FAFB', border: `1px solid ${P.divider}`, borderRadius: 16, padding: 20, marginBottom: 22 }}>
                <div><strong>Package:</strong> {safeSummary.packageName}</div>
                <div><strong>Length:</strong> {safeSummary.duration}</div>
                <div><strong>Surfers:</strong> {safeSummary.surferCount || 1}</div>
                <div><strong>Location:</strong> {safeSummary.location}</div>
                <div><strong>Date:</strong> {safeSummary.dateLabel}</div>
                <div><strong>Time:</strong> {safeSummary.time}</div>
                <div><strong>Payment:</strong> {safeConfirmation.isMockCheckout ? `${safeSummary.price} test checkout, no charge` : safeConfirmation.isFreeCheckout ? `Free with code ${safeSummary.freeCode}` : safeSummary.price}</div>
              </div>

              <div style={{ background: P.white, border: `1px solid ${P.divider}`, borderRadius: 16, padding: 18, marginBottom: 16 }}>
                <div style={{ fontFamily: bodyStack, fontSize: 15, fontWeight: 800, color: P.ocean, textTransform: 'uppercase', letterSpacing: 1.1, marginBottom: 12 }}>Where to meet</div>
                <div style={{ fontSize: 16, color: P.navy, lineHeight: 1.65, marginBottom: 10 }}>{guide.meet}</div>
                <div style={{ fontSize: 15, color: P.textMid, lineHeight: 1.6 }}>{guide.parking}</div>
              </div>

              <div style={{ background: P.white, border: `1px solid ${P.divider}`, borderRadius: 16, padding: 18, marginBottom: 16 }}>
                <div style={{ fontFamily: bodyStack, fontSize: 15, fontWeight: 800, color: P.gold, textTransform: 'uppercase', letterSpacing: 1.1, marginBottom: 12 }}>What to bring</div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
                  {['Swimsuit', 'Towel', 'Water', 'Sunscreen', 'Dry clothes for after'].map((item) => (
                    <div key={item} style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: 15, color: P.textMid }}>
                      <span style={{ color: P.seafoam, fontWeight: 700 }}>✓</span>
                      <span>{item}</span>
                    </div>
                  ))}
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: 15, color: P.textMid }}>
                    <span style={{ color: P.seafoam, fontWeight: 700 }}>✓</span>
                    <span>We provide the board, wetsuit, and coaching</span>
                  </div>
                </div>
              </div>

              <div style={{ background: P.white, border: `1px solid ${P.divider}`, borderRadius: 16, padding: 18, marginBottom: 18 }}>
                <div style={{ fontFamily: bodyStack, fontSize: 15, fontWeight: 800, color: P.ocean, textTransform: 'uppercase', letterSpacing: 1.1, marginBottom: 14 }}>First lesson Q&A</div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 18 }}>
                  {FIRST_LESSON_FAQ.map((item) => (
                    <div key={item.q}>
                      <div style={{ fontSize: 16, fontWeight: 700, color: P.navy, marginBottom: 6 }}>{item.q}</div>
                      <div style={{ fontSize: 15, color: P.textMid, lineHeight: 1.65 }}>{item.a}</div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div style={{ background: P.white, border: `1px solid ${P.divider}`, borderRadius: 16, padding: 18, marginBottom: 18, fontSize: 15, color: P.textMid, lineHeight: 1.65 }}>
              Thanks for your booking. If you need help finding your lesson details, email <a href="mailto:learn2surfsandiego@gmail.com" style={{ color: P.ocean, fontWeight: 700, textDecoration: 'none' }}>learn2surfsandiego@gmail.com</a>.
            </div>
          )}

          <div style={{ background: P.sand, border: `1px solid ${P.divider}`, borderRadius: 16, padding: 16, marginBottom: 18, fontSize: 15, color: P.navy, lineHeight: 1.65 }}>
            {safeConfirmation.isMockCheckout
              ? <>This checkout was simulated locally so the total could be checked. No Stripe charge was created.</>
              : safeConfirmation.isFreeCheckout
                ? <>This was a free test checkout using code <strong>{safeSummary.freeCode}</strong>. If you need anything while testing, email <a href="mailto:learn2surfsandiego@gmail.com" style={{ color: P.ocean, fontWeight: 700, textDecoration: 'none' }}>learn2surfsandiego@gmail.com</a>.</>
                : <>We sent you an email to the email you provided. If you received nothing, please email <a href="mailto:learn2surfsandiego@gmail.com" style={{ color: P.ocean, fontWeight: 700, textDecoration: 'none' }}>learn2surfsandiego@gmail.com</a>.</>}
          </div>
          {safeConfirmation.paymentIntentId ? <div style={{ fontSize: 14, color: P.textMid, marginBottom: 18 }}>Payment reference: {safeConfirmation.paymentIntentId}</div> : null}
          <a href="/" className="fwc-btn fwc-btn-primary" style={{ width: '100%', textDecoration: 'none', justifyContent: 'center' }}>Back to Home →</a>
        </div>
      </div>
    </>
  );
}

// ─── NAV ───
function Nav({ onBook }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const h = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", h, { passive: true });
    return () => window.removeEventListener("scroll", h);
  }, []);
  return (
    <nav style={{
      position: "fixed", top: 0, left: 0, right: 0, zIndex: 999,
      padding: scrolled ? "12px 20px" : "18px 20px",
      background: scrolled ? "rgba(253,248,240,0.95)" : "transparent",
      backdropFilter: scrolled ? "blur(12px)" : "none",
      borderBottom: scrolled ? `1px solid ${P.divider}` : "none",
      transition: "all 0.35s ease",
      display: "flex", justifyContent: "space-between", alignItems: "center",
    }}>
      <div style={{
        fontFamily: fontStack, fontSize: 28, fontWeight: 700,
        color: scrolled ? P.navy : P.white,
        letterSpacing: -0.5, transition: "color 0.35s",
      }}>
        Learn2Surf<span style={{ color: P.ocean }}> San Diego</span>
      </div>
      <button onClick={onBook} className="fwc-btn fwc-btn-primary"
        style={{ padding: "10px 24px", fontSize: 14 }}>
        Book Your Lesson
      </button>
    </nav>
  );
}

// ─── HERO ───
function Hero({ onBook }) {
  return (
    <section style={{
      position: "relative", minHeight: "100vh",
      background: `linear-gradient(180deg, ${P.navy} 0%, ${P.navyLight} 50%, ${P.ocean} 100%)`,
      display: "flex", alignItems: "center", justifyContent: "center",
      overflow: "hidden", padding: "100px 20px 60px",
    }}>
      {/* Decorative wave shapes */}
      <div style={{ position: "absolute", bottom: -2, left: 0, right: 0, overflow: "hidden", lineHeight: 0 }}>
        <svg viewBox="0 0 1440 120" fill="none" style={{ width: "100%", display: "block" }}>
          <path d="M0 60C240 120 480 0 720 60C960 120 1200 0 1440 60V120H0Z" fill={P.cream} />
        </svg>
      </div>
      {/* Floating decorative circles */}
      <div className="fwc-wave" style={{
        position: "absolute", top: "15%", right: "8%", width: 120, height: 120,
        borderRadius: "50%", border: "1px solid rgba(255,255,255,0.08)",
      }} />
      <div className="fwc-wave" style={{
        position: "absolute", bottom: "25%", left: "5%", width: 80, height: 80,
        borderRadius: "50%", border: "1px solid rgba(255,255,255,0.06)",
        animationDelay: "2s",
      }} />

      <div className="fwc-fade-in" style={{ textAlign: "center", maxWidth: 720, position: "relative", zIndex: 2 }}>
        {/* Social proof pill */}
        <div style={{
          display: "inline-flex", alignItems: "center", gap: 8,
          background: "rgba(255,255,255,0.12)", borderRadius: 50,
          padding: "8px 20px", marginBottom: 28, backdropFilter: "blur(8px)",
        }}>
          <span style={{ fontSize: 14 }}>⭐⭐⭐⭐⭐</span>
          <span style={{ fontFamily: bodyStack, fontSize: 13, color: "rgba(255,255,255,0.85)", fontWeight: 500 }}>
            Rated 4.9 by 500+ first-timers
          </span>
        </div>

        <h1 style={{
          fontFamily: fontStack, fontSize: "clamp(36px, 7vw, 62px)",
          fontWeight: 700, color: P.white, lineHeight: 1.1,
          letterSpacing: -1, marginBottom: 24,
        }}>
          Stand Up on Your First
          <br />
          <span style={{ fontStyle: "italic", color: P.gold }}>Surf Lesson</span>
          <br />
          <span style={{ fontSize: "0.55em", fontWeight: 400, letterSpacing: 0 }}>
            even if you've never touched a board before
          </span>
        </h1>

        <p style={{
          fontFamily: bodyStack, fontSize: "clamp(16px, 2.5vw, 20px)",
          color: "rgba(255,255,255,0.8)", lineHeight: 1.6,
          maxWidth: 560, margin: "0 auto 36px",
        }}>
          San Diego's zero-intimidation surf lesson. Patient coaching
          and a beginner-first method that helps nervous first-timers feel safe,
          have fun, and catch a real wave.
        </p>

        <div style={{ display: "flex", gap: 14, justifyContent: "center", flexWrap: "wrap" }}>
          <button onClick={onBook} className="fwc-btn fwc-btn-primary" style={{ fontSize: 18, background: P.gold, boxShadow: `0 4px 24px rgba(212,168,67,0.4)` }}>
            Book Your First Wave →
          </button>
        </div>

        <p style={{
          fontFamily: bodyStack, fontSize: 13, color: "rgba(255,255,255,0.5)",
          marginTop: 20,
        }}>
          All gear included · No experience needed · First Wave Promise guarantee
        </p>
      </div>
    </section>
  );
}

// ─── SOCIAL PROOF BAR ───
function ProofBar() {
  const items = [
    { num: "500+", label: "First-timers taught" },
    { num: "94%", label: "Stand up on lesson one" },
    { num: "4.9★", label: "Average review rating" },
    { num: "2×", label: "Water time for $50 more" },
  ];
  return (
    <section style={{ background: P.cream, padding: "40px 20px" }}>
      <div className="fwc-proof-grid" style={{
        maxWidth: 860, margin: "0 auto",
        display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8,
      }}>
        {items.map((it, i) => (
          <div key={i} style={{ textAlign: "center", padding: "12px 4px" }}>
            <div style={{ fontFamily: "'DM Sans','Helvetica Neue','Helvetica',sans-serif", fontSize: 28, fontWeight: 800, color: P.ocean, letterSpacing: "-0.02em" }}>
              {it.num}
            </div>
            <div style={{ fontFamily: bodyStack, fontSize: 12, color: P.textLight, fontWeight: 500, marginTop: 4 }}>
              {it.label}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

// ─── PAIN / PROBLEM ───
function PainSection() {
  return (
    <section style={{ background: P.cream }}>
      <div className="fwc-section">
        <div style={{ textAlign: "center", maxWidth: 680, margin: "0 auto" }}>
          <p style={{
            fontFamily: bodyStack, fontSize: 14, fontWeight: 700,
            color: P.ocean, textTransform: "uppercase", letterSpacing: 2,
            marginBottom: 16,
          }}>
            Let's be honest
          </p>
          <h2 style={{
            fontFamily: fontStack, fontSize: "clamp(28px, 5vw, 42px)",
            fontWeight: 700, color: P.navy, lineHeight: 1.15, marginBottom: 28,
          }}>
            You've wanted to try surfing<br />
            <span style={{ fontStyle: "italic", color: P.ocean }}>for years.</span>
          </h2>
          <p style={{
            fontFamily: bodyStack, fontSize: 18, color: P.textMid,
            lineHeight: 1.7, marginBottom: 24,
          }}>
            It's on your bucket list. You've watched the videos. You've imagined
            yourself out there catching a wave in San Diego with the sun on your face.
          </p>
          <p style={{
            fontFamily: bodyStack, fontSize: 18, color: P.textMid,
            lineHeight: 1.7, marginBottom: 32,
          }}>
            But every time you get close to actually booking a lesson,
            something stops you. And if you're being honest with yourself,
            you know exactly what it is.
          </p>
        </div>

        {/* Fear cards */}
        <div style={{
          display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
          gap: 16, maxWidth: 720, margin: "0 auto 40px",
        }}>
          {[
            { q: "What if I can't stand up at all and just look ridiculous?", avatar: "/testimonials/profile-3.jpg", avatarPosition: "center" },
            { q: "What if the instructor has a surf-bro attitude and I feel judged?", avatar: "/testimonials/profile-2.jpg", avatarPosition: "38% center" },
            { q: "What if it's just a crowded tourist trap and nobody actually pays attention to me?", avatar: "/testimonials/profile-3.jpg", avatarPosition: "center" },
            { q: "What if I'm totally out of shape and can't keep up with everyone else?", avatar: "/testimonials/profile-4.jpg", avatarPosition: "center 24%" },
          ].map((f, i) => (
            <div key={i} style={{
              background: P.white, borderRadius: 16, padding: 24,
              border: `1px solid ${P.divider}`,
            }}>
              <img
                src={f.avatar}
                alt="testimonial profile photo"
                loading="lazy"
                width="28"
                height="28"
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: "50%",
                  objectFit: "cover",
                  objectPosition: f.avatarPosition || "center",
                  display: "block",
                }}
              />
              <p style={{
                fontFamily: bodyStack, fontSize: 15, color: P.textMid,
                lineHeight: 1.5, marginTop: 12, fontStyle: "italic",
              }}>
                "{f.q}"
              </p>
            </div>
          ))}
        </div>

        <div style={{ textAlign: "center", maxWidth: 620, margin: "0 auto" }}>
          <p style={{
            fontFamily: fontStack, fontSize: 26, fontWeight: 600,
            color: P.navy, lineHeight: 1.4, marginBottom: 16,
          }}>
            If any of that sounds familiar,<br />
            <span style={{ color: P.ocean, fontStyle: "italic" }}>you're in exactly the right place.</span>
          </p>
          <p style={{
            fontFamily: bodyStack, fontSize: 17, color: P.textMid,
            lineHeight: 1.65,
          }}>
            Those fears are completely normal. In fact, most of our students
            felt the exact same way before their first lesson. The difference?
            They chose a lesson that was actually <em>designed</em> for people like you.
          </p>
        </div>
      </div>
    </section>
  );
}

// ─── THE INTIMIDATION GAP (UMP) ───
function IntimidationGap() {
  return (
    <section style={{ background: P.warmWhite }}>
      <div className="fwc-section">
        <div style={{ textAlign: "center", marginBottom: 40 }}>
          <p style={{
            fontFamily: bodyStack, fontSize: 13, fontWeight: 700,
            color: P.coral, textTransform: "uppercase", letterSpacing: 2,
            marginBottom: 14,
          }}>
            Here's why most first-timers fail
          </p>
          <h2 style={{
            fontFamily: fontStack, fontSize: "clamp(26px, 5vw, 38px)",
            fontWeight: 700, color: P.navy, lineHeight: 1.15, marginBottom: 20,
          }}>
            It's called <span style={{ fontStyle: "italic", color: P.coral }}>the Intimidation Gap</span>
          </h2>
        </div>

        <div style={{
          background: P.coralPale, borderRadius: 20, padding: "36px 32px",
          maxWidth: 680, margin: "0 auto 36px",
          border: `1px solid rgba(232,115,90,0.15)`,
        }}>
          <p style={{
            fontFamily: bodyStack, fontSize: 17, color: P.textMid,
            lineHeight: 1.7,
          }}>
            Most surf schools throw beginners into <strong>generic, crowded lessons</strong> before
            they feel calm, oriented, or emotionally safe.
          </p>
          <p style={{
            fontFamily: bodyStack, fontSize: 17, color: P.textMid,
            lineHeight: 1.7, marginTop: 16,
          }}>
            The instructor is splitting attention six ways. You're confused about where to stand on
            the board. Someone's surfboard just hit you in the ankle. And now you're supposed to
            "just relax and have fun."
          </p>
          <p style={{
            fontFamily: fontStack, fontSize: 22, fontWeight: 600,
            color: P.coral, marginTop: 20, lineHeight: 1.35,
          }}>
            Once fear spikes, technique collapses.
            And you leave thinking surfing "just isn't for you."
          </p>
        </div>

        <p style={{
          fontFamily: bodyStack, fontSize: 17, color: P.textMid,
          lineHeight: 1.7, textAlign: "center", maxWidth: 600, margin: "0 auto",
        }}>
          But here's the thing: it was never about your talent, your age, or your
          fitness level. It was about the <em>lesson</em>. And we built ours
          to close that gap entirely.
        </p>
      </div>
    </section>
  );
}

// ─── THE METHOD (UMS) ───
function MethodSection() {
  return (
    <section style={{ background: P.navy, color: P.white, position: "relative", overflow: "hidden" }}>
      <div style={{ position: "absolute", top: -1, left: 0, right: 0, lineHeight: 0 }}>
        <svg viewBox="0 0 1440 60" fill="none" style={{ width: "100%", display: "block" }}>
          <path d="M0 60L1440 0V60H0Z" fill={P.warmWhite} />
        </svg>
      </div>
      <div className="fwc-section" style={{ paddingTop: 100 }}>
        <div style={{ textAlign: "center", marginBottom: 48 }}>
          <p style={{
            fontFamily: bodyStack, fontSize: 13, fontWeight: 700,
            color: P.gold, textTransform: "uppercase", letterSpacing: 2,
            marginBottom: 14,
          }}>
            Our approach
          </p>
          <h2 style={{
            fontFamily: fontStack, fontSize: "clamp(28px, 5vw, 42px)",
            fontWeight: 700, lineHeight: 1.15, marginBottom: 20,
          }}>
            The First Wave<br />
            <span style={{ fontStyle: "italic", color: P.gold }}>Confidence Method</span>
          </h2>
          <p style={{
            fontFamily: bodyStack, fontSize: 17,
            color: "rgba(255,255,255,0.7)", maxWidth: 560, margin: "0 auto",
            lineHeight: 1.6,
          }}>
            A beginner-first lesson structure that puts your confidence
            before technique, because you can't learn if you don't feel safe first.
          </p>
        </div>

        {/* Steps */}
        <div style={{ maxWidth: 640, margin: "0 auto" }}>
          {[
            {
              step: "01", title: "Calm Beach Coaching",
              desc: "Before you touch the water, your coach walks you through everything on the sand. Simple pop-up cues. Board positioning. What waves look like. No rush, no pressure, no jargon.",
              image: "/calm-beach-coaching.jpg",
              imageAlt: "Surf coach teaching two beginners pop-up form on the sand",
            },
            {
              step: "02", title: "Confidence-First Setup",
              desc: "We start in knee-deep water. Your coach is right beside you. You practice the pop-up where you can literally stand up and reset. It's designed to build muscle memory before the waves.",
              image: "/confidence-first-setup.png",
              imageAlt: "Beginner surfer standing up with coach nearby in shallow water",
            },
            {
              step: "03", title: "Guided Wave Selection",
              desc: "Your coach picks the right wave for you: not too big, not too small. They position your board, give you the signal, and stay close enough to guide you through every attempt.",
              image: "/guided-wave-selection.jpg",
              imageAlt: "Beginner surfer riding a wave beside their coach",
            },
            {
              step: "04", title: "Your First Real Wave",
              desc: "This is the moment. Your coach pushes you in at exactly the right time. The wave catches you. You pop up. And you feel something you'll never forget.",
              image: "/first-real-wave.jpg",
              imageAlt: "Beginner surfer riding their first clean wave",
            },
          ].map((s, i) => (
            <div key={i} className="fwc-method-step" style={{
              display: "flex", gap: 24, marginBottom: 36,
              alignItems: "flex-start",
            }}>
              <div className="fwc-method-step-media" style={{
                minWidth: s.image ? 148 : 56,
                width: s.image ? 148 : 56,
                height: s.image ? 148 : 56,
                borderRadius: 16,
                background: s.image ? "rgba(255,255,255,0.08)" : "rgba(212,168,67,0.12)",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 28,
                overflow: "hidden",
                border: s.image ? "1px solid rgba(255,255,255,0.12)" : "none",
                flexShrink: 0,
              }}>
                {s.image ? (
                  <img
                    src={s.image}
                    alt={s.imageAlt || s.title}
                    loading="lazy"
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  />
                ) : s.icon}
              </div>
              <div>
                <div style={{
                  fontFamily: bodyStack, fontSize: 12, fontWeight: 700,
                  color: P.gold, letterSpacing: 1, marginBottom: 6,
                }}>
                  STEP {s.step}
                </div>
                <h3 style={{
                  fontFamily: fontStack, fontSize: 22, fontWeight: 600,
                  marginBottom: 8, lineHeight: 1.2,
                }}>
                  {s.title}
                </h3>
                <p style={{
                  fontFamily: bodyStack, fontSize: 15,
                  color: "rgba(255,255,255,0.65)", lineHeight: 1.6,
                }}>
                  {s.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div style={{ position: "absolute", bottom: -1, left: 0, right: 0, lineHeight: 0 }}>
        <svg viewBox="0 0 1440 60" fill="none" style={{ width: "100%", display: "block" }}>
          <path d="M0 0L1440 60V0H0Z" fill={P.cream} />
        </svg>
      </div>
    </section>
  );
}

// ─── MEET YOUR COACH ───
function CoachSection() {
  return (
    <section style={{ background: P.cream }}>
      <div className="fwc-section">
        <div style={{ textAlign: "center", marginBottom: 40 }}>
          <p style={{
            fontFamily: bodyStack, fontSize: 13, fontWeight: 700,
            color: P.ocean, textTransform: "uppercase", letterSpacing: 2,
            marginBottom: 14,
          }}>
            Your instructor
          </p>
          <h2 style={{
            fontFamily: fontStack, fontSize: "clamp(28px, 5vw, 38px)",
            fontWeight: 700, color: P.navy, lineHeight: 1.15,
          }}>
            Not a surf bro.<br />
            <span style={{ fontStyle: "italic", color: P.ocean }}>A patient coach.</span>
          </h2>
        </div>

        <div style={{
          background: P.white, borderRadius: 24, overflow: "hidden",
          border: `1px solid ${P.divider}`, maxWidth: 640, margin: "0 auto",
        }}>
          <div style={{
            background: `linear-gradient(135deg, ${P.oceanPale}, ${P.seafoamPale})`,
            padding: "0 0 32px", textAlign: "center",
          }}>
            <div style={{
              width: "100%",
              height: 360,
              overflow: "hidden",
              marginBottom: 22,
            }}>
              <img
                src="/calm-local-coach.jpg"
                alt="Calm Learn2Surf coach"
                loading="lazy"
                style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "center 25%" }}
              />
            </div>
            <h3 style={{ fontFamily: fontStack, fontSize: 24, fontWeight: 700, color: P.navy, padding: "0 32px" }}>
              Your Calm Local Coach
            </h3>
            <p style={{ fontFamily: bodyStack, fontSize: 14, color: P.textLight, marginTop: 4, padding: "0 32px" }}>
              Certified · CPR/Lifeguard Trained · 10+ Years in San Diego
            </p>
          </div>
          <div style={{ padding: "28px 32px" }}>
            {[
              { trait: "Patient", desc: "Will never rush you. Every student learns at their own pace." },
              { trait: "Calm", desc: "Explains the ocean simply. No jargon, no attitude, no ego." },
              { trait: "Close", desc: "Stays in the water right beside you on every wave attempt." },
              { trait: "Encouraging", desc: "Celebrates your effort, not just the stand-up. Progress is the win." },
            ].map((t, i) => (
              <div key={i} style={{
                display: "flex", gap: 14, padding: "14px 0",
                borderBottom: i < 3 ? `1px solid ${P.divider}` : "none",
              }}>
                <div style={{
                  width: 8, height: 8, borderRadius: 4,
                  background: P.seafoam, marginTop: 7, flexShrink: 0,
                }} />
                <div>
                  <span style={{ fontFamily: bodyStack, fontSize: 15, fontWeight: 700, color: P.navy }}>
                    {t.trait}.
                  </span>{" "}
                  <span style={{ fontFamily: bodyStack, fontSize: 15, color: P.textMid }}>
                    {t.desc}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── TESTIMONIALS ───
function Testimonials() {
  const reviews = [
    {
      name: "Sarah M.", tag: "First-timer, age 42", stars: 5,
      text: "I was SO nervous. I almost cancelled twice. But from the moment we met on the beach, I felt completely at ease. And then I actually stood up! My husband got a photo of me grinning like a kid. Best part of our entire San Diego trip.",
      objection: "Overcomes: fear of embarrassment",
      avatar: "/testimonials/sarah-m-v2.jpg",
      avatarPosition: "center",
    },
    {
      name: "David & Jenny K.", tag: "Couple, first time", stars: 5,
      text: "We are NOT athletic people. Like, at all. But our instructor was so patient and made it feel like there was zero pressure. Jenny stood up on her third try. I took a few more. But we both left absolutely stoked.",
      objection: "Overcomes: not athletic enough",
      avatar: "/testimonials/profile-2.jpg",
      avatarPosition: "38% center",
    },
    {
      name: "Marcus T.", tag: "Solo traveler, age 55", stars: 5,
      text: "I figured I was too old for this. I almost just did a whale watching tour instead. But this was the best decision I made on my whole trip. The instructor made me feel like I belonged out there. Caught three waves.",
      objection: "Overcomes: too old",
      avatar: "/testimonials/profile-3.jpg",
      avatarPosition: "center",
    },
    {
      name: "Lauren B.", tag: "Bachelorette party of 6", stars: 5,
      text: "We booked this for my best friend's bachelorette. Half of us were terrified of the ocean. Every single one of us stood up at least once. The photos are UNREAL. Worth every single penny.",
      objection: "Overcomes: worth the money",
      avatar: "/testimonials/profile-4.jpg",
      avatarPosition: "center 32%",
    },
  ];
  return (
    <section style={{ background: P.warmWhite }}>
      <div className="fwc-section">
        <div style={{ textAlign: "center", marginBottom: 40 }}>
          <p style={{
            fontFamily: bodyStack, fontSize: 13, fontWeight: 700,
            color: P.seafoam, textTransform: "uppercase", letterSpacing: 2,
            marginBottom: 14,
          }}>
            Real stories from real first-timers
          </p>
          <h2 style={{
            fontFamily: fontStack, fontSize: "clamp(28px, 5vw, 38px)",
            fontWeight: 700, color: P.navy, lineHeight: 1.15,
          }}>
            They were nervous too.<br />
            <span style={{ fontStyle: "italic", color: P.seafoam }}>Here's what happened.</span>
          </h2>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 16 }}>
          {reviews.map((r, i) => (
            <div key={i} style={{
              background: P.white, borderRadius: 20, padding: 28,
              border: `1px solid ${P.divider}`,
              display: "flex", flexDirection: "column",
            }}>
              <div style={{ fontSize: 16, marginBottom: 12 }}>{"⭐".repeat(r.stars)}</div>
              <p style={{
                fontFamily: bodyStack, fontSize: 15, color: P.textMid,
                lineHeight: 1.6, flex: 1, marginBottom: 16,
              }}>
                "{r.text}"
              </p>
              <div style={{ borderTop: `1px solid ${P.divider}`, paddingTop: 14 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                  <img
                    src={r.avatar}
                    alt={`${r.name} testimonial profile photo`}
                    loading="lazy"
                    width="24"
                    height="24"
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: "50%",
                      objectFit: "cover",
                      objectPosition: r.avatarPosition || "center",
                      flexShrink: 0,
                    }}
                  />
                  <div style={{ fontFamily: bodyStack, fontSize: 14, fontWeight: 700, color: P.navy }}>
                    {r.name}
                  </div>
                </div>
                <div style={{ fontFamily: bodyStack, fontSize: 12, color: P.textLight, paddingLeft: 32 }}>
                  {r.tag}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── PACKAGES ───
function Packages({ onBook }) {
  const pkgs = [
    {
      name: "2-Hour Private", sub: "Best value",
      price: "$139", unit: "per person",
      details: ["2 hours in the water", "2× the water time for $50 more", "Your coach for the whole lesson", "Up to 4 people, each at this rate", "All gear included"],
      popular: true, badge: "Best value", color: P.ocean,
    },
    {
      name: "1-Hour Lesson", sub: "A shorter start",
      price: "$89", unit: "per person",
      details: ["1 hour", "$89 per person", "Book 1 to 6 people", "All gear included", "Best for a quick first taste"],
      popular: false, color: P.ocean,
    },
    {
      name: "Ultimate VIP", sub: "The full 2-hour experience",
      price: "$279", unit: "per person",
      details: ["2-hour private lesson", "Professional photos & video", "Branded rash guard to keep", "Post-lesson highlights reel", "Best for: bucket-list experience, gifts, celebrations"],
      popular: false, color: P.gold,
    },
  ];
  return (
    <section style={{ background: P.cream }}>
      <div className="fwc-section">
        <div style={{ textAlign: "center", marginBottom: 44 }}>
          <p style={{
            fontFamily: bodyStack, fontSize: 13, fontWeight: 700,
            color: P.ocean, textTransform: "uppercase", letterSpacing: 2,
            marginBottom: 14,
          }}>
            Choose your lesson
          </p>
          <h2 style={{
            fontFamily: fontStack, fontSize: "clamp(28px, 5vw, 38px)",
            fontWeight: 700, color: P.navy, lineHeight: 1.15,
          }}>
            Three ways to catch<br />
            <span style={{ fontStyle: "italic", color: P.ocean }}>your first wave</span>
          </h2>
        </div>

        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
          gap: 16, alignItems: "start",
        }}>
          {pkgs.map((p, i) => (
            <div key={i} style={{
              background: P.white, borderRadius: 24, overflow: "hidden",
              border: p.popular ? `2px solid ${P.ocean}` : `1px solid ${P.divider}`,
              position: "relative",
              transform: p.popular ? "scale(1.03)" : "none",
              boxShadow: p.popular ? "0 8px 40px rgba(27,127,163,0.15)" : "none",
            }}>
              {p.popular && (
                <div style={{
                  background: P.ocean, color: P.white,
                  textAlign: "center", padding: "8px 0",
                  fontFamily: bodyStack, fontSize: 12, fontWeight: 700,
                  letterSpacing: 1, textTransform: "uppercase",
                }}>
                  {p.badge || "Most Popular"}
                </div>
              )}
              <div style={{ padding: 28 }}>
                <h3 style={{ fontFamily: fontStack, fontSize: 22, fontWeight: 700, color: P.navy, marginBottom: 4 }}>
                  {p.name}
                </h3>
                <p style={{ fontFamily: bodyStack, fontSize: 13, color: P.textLight, marginBottom: 20 }}>
                  {p.sub}
                </p>
                <div style={{ marginBottom: 24 }}>
                  <span style={{ fontFamily: fontStack, fontSize: 40, fontWeight: 800, color: p.color }}>
                    {p.price}
                  </span>
                  <span style={{ fontFamily: bodyStack, fontSize: 14, color: P.textLight, marginLeft: 4 }}>
                    {p.unit}
                  </span>
                </div>
                {p.details.map((d, di) => (
                  <div key={di} style={{
                    display: "flex", gap: 10, marginBottom: 10,
                    fontFamily: bodyStack, fontSize: 14, color: P.textMid,
                  }}>
                    <span style={{ color: P.seafoam, fontWeight: 700 }}>✓</span>
                    {d}
                  </div>
                ))}
                <button
                  onClick={onBook}
                  className={`fwc-btn ${p.popular ? "fwc-btn-primary" : "fwc-btn-outline"}`}
                  style={{ width: "100%", marginTop: 20 }}
                >
                  Book This Lesson
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Order bump teaser */}
        <div style={{
          textAlign: "center", marginTop: 36, padding: "24px 20px",
          background: P.goldPale, borderRadius: 16,
          border: `1px solid rgba(212,168,67,0.2)`,
        }}>
          <p style={{ fontFamily: bodyStack, fontSize: 14, color: P.textMid }}>
            <strong style={{ color: P.gold }}>📸 Add pro photos for just $59</strong> - capture the moment you catch your first wave.
            Available at checkout.
          </p>
        </div>
      </div>
    </section>
  );
}

// ─── FAQ ───
function FAQ() {
  const [open, setOpen] = useState(null);
  const faqs = [
    {
      q: "I'm not athletic at all. Can I really do this?",
      a: "Absolutely. Most of our students would describe themselves the same way. Our method is designed for complete beginners: we start on the sand, move to shallow water, and progress at your pace. You don't need to be strong, fit, or coordinated. You just need to show up.",
    },
    {
      q: "What if I can't stand up?",
      a: "Here's our honest answer: 94% of our students stand up at least once. But even if you're in the other 6%, you're still going to have an incredible time. The real win isn't perfection; it's the feeling of being out there, catching a wave, and leaving the beach with a story and a smile. That's what our guarantee is about.",
    },
    {
      q: "Should I book 1 hour or 2 hours?",
      a: "The 1-hour lesson is $89 per person. The 2-hour private lesson is $139 per person, which is twice the water time for $50 more. Your coach stays with your lesson either way. Book up to 6 people on the 1-hour lesson, or up to 4 on the private lesson.",
    },
    {
      q: "I'm worried about the ocean. Is it safe?",
      a: "Completely valid concern. We choose beginner-friendly beaches with manageable waves. All our coaches are CPR/lifeguard certified. We start in knee-deep water and only move deeper when you feel ready. Your comfort level sets the pace.",
    },
    {
      q: "What do I need to bring?",
      a: "Just yourself and a swimsuit. We provide the wetsuit, the board, and all the coaching. We'll send you a full \"what to expect\" email after you book so there are zero surprises.",
    },
    {
      q: "I'm in my 40s / 50s / 60s. Am I too old for this?",
      a: "Not even close. We've taught students from 12 to 68. One of our favorite testimonials is from a 55-year-old who almost did a whale watching tour instead. He caught three waves and called it the best decision of his trip.",
    },
    {
      q: "Is this just a tourist trap?",
      a: "We get why you'd worry about that. Check our Google reviews: 4.9 stars from 500+ real students, most of them first-timers. We're a locally owned, instructor-led operation. No bait-and-switch. Just patient coaching on the beach.",
    },
    {
      q: "What's your cancellation policy?",
      a: "Full refund if you cancel 24+ hours in advance. If conditions aren't safe for beginners on your day, we'll reschedule at no charge. Your First Wave Promise guarantee also means that if you don't feel safe and supported during your lesson, we make it right.",
    },
  ];
  return (
    <section style={{ background: P.warmWhite }}>
      <div className="fwc-section">
        <div style={{ textAlign: "center", marginBottom: 40 }}>
          <p style={{
            fontFamily: bodyStack, fontSize: 13, fontWeight: 700,
            color: P.ocean, textTransform: "uppercase", letterSpacing: 2,
            marginBottom: 14,
          }}>
            Questions?
          </p>
          <h2 style={{
            fontFamily: fontStack, fontSize: "clamp(28px, 5vw, 38px)",
            fontWeight: 700, color: P.navy, lineHeight: 1.15,
          }}>
            Everything you want to know<br />
            <span style={{ fontStyle: "italic", color: P.ocean }}>(but were afraid to ask)</span>
          </h2>
        </div>

        <div style={{ maxWidth: 680, margin: "0 auto" }}>
          {faqs.map((f, i) => (
            <div key={i} style={{
              borderBottom: `1px solid ${P.divider}`,
              cursor: "pointer",
            }} onClick={() => setOpen(open === i ? null : i)}>
              <div style={{
                display: "flex", justifyContent: "space-between", alignItems: "center",
                padding: "20px 0", gap: 16,
              }}>
                <h3 style={{
                  fontFamily: bodyStack, fontSize: 16, fontWeight: 600,
                  color: P.navy, lineHeight: 1.35,
                }}>
                  {f.q}
                </h3>
                <span style={{
                  fontSize: 22, color: P.ocean, fontWeight: 300,
                  transition: "transform 0.3s",
                  transform: open === i ? "rotate(45deg)" : "none",
                  flexShrink: 0,
                }}>
                  +
                </span>
              </div>
              <div style={{
                maxHeight: open === i ? 300 : 0,
                overflow: "hidden",
                transition: "max-height 0.4s ease",
              }}>
                <p style={{
                  fontFamily: bodyStack, fontSize: 15, color: P.textMid,
                  lineHeight: 1.65, paddingBottom: 20,
                }}>
                  {f.a}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── GUARANTEE ───
function Guarantee() {
  return (
    <section style={{ background: P.cream }}>
      <div className="fwc-section">
        <div style={{
          background: `linear-gradient(135deg, ${P.seafoamPale}, ${P.oceanPale})`,
          borderRadius: 28, padding: "48px 36px", textAlign: "center",
          border: `1px solid rgba(95,191,160,0.2)`,
          maxWidth: 640, margin: "0 auto",
        }}>
          <div style={{
            width: 64, height: 64, borderRadius: "50%",
            background: P.white, margin: "0 auto 20px",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 32, boxShadow: "0 4px 16px rgba(0,0,0,0.06)",
          }}>
            🛡️
          </div>
          <h2 style={{
            fontFamily: fontStack, fontSize: 30, fontWeight: 700,
            color: P.navy, marginBottom: 16, lineHeight: 1.2,
          }}>
            The First Wave Promise
          </h2>
          <p style={{
            fontFamily: bodyStack, fontSize: 17, color: P.textMid,
            lineHeight: 1.65, maxWidth: 480, margin: "0 auto",
          }}>
            If you don't feel <strong>safe, supported, and stoked</strong> by
            the end of your lesson, we'll make it right. Guaranteed.
          </p>
          <p style={{
            fontFamily: bodyStack, fontSize: 14, color: P.textLight,
            lineHeight: 1.55, maxWidth: 440, margin: "16px auto 0",
          }}>
            This isn't a "stand up or your money back" gimmick. That kind of pressure
            is the opposite of what beginners need. This is our promise that your
            emotional experience - feeling safe, feeling supported, feeling like you
            belong out there - is our #1 priority.
          </p>
          <div style={{
            marginTop: 24,
            borderRadius: 22,
            overflow: "hidden",
            boxShadow: "0 16px 40px rgba(15,43,60,0.12)",
          }}>
            <img
              src="/first-wave-promise-v2.jpg"
              alt="Happy first-time surfer after a supportive lesson"
              loading="lazy"
              style={{ width: "100%", height: 340, objectFit: "cover", display: "block" }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── FINAL CTA ───
function FinalCTA({ onBook }) {
  return (
    <section style={{
      background: `linear-gradient(180deg, ${P.navy} 0%, ${P.navyLight} 60%, ${P.ocean} 100%)`,
      position: "relative", overflow: "hidden",
    }}>
      <div style={{ position: "absolute", top: -1, left: 0, right: 0, lineHeight: 0 }}>
        <svg viewBox="0 0 1440 60" fill="none" style={{ width: "100%", display: "block" }}>
          <path d="M0 60L1440 0V60H0Z" fill={P.cream} />
        </svg>
      </div>
      <div className="fwc-section" style={{ textAlign: "center", paddingTop: 100, paddingBottom: 80 }}>
        <h2 style={{
          fontFamily: fontStack, fontSize: "clamp(30px, 6vw, 48px)",
          fontWeight: 700, color: P.white, lineHeight: 1.1, marginBottom: 20,
        }}>
          Your first wave is<br />
          <span style={{ fontStyle: "italic", color: P.gold }}>waiting for you.</span>
        </h2>
        <p style={{
          fontFamily: bodyStack, fontSize: 18,
          color: "rgba(255,255,255,0.75)",
          lineHeight: 1.65, maxWidth: 520, margin: "0 auto 36px",
        }}>
          Your coach stays with your lesson. The 2-hour private is twice the water time for $50 more.
          Pick your date, choose your lesson, and we'll take care of the rest.
        </p>
        <button onClick={onBook} className="fwc-btn fwc-btn-primary"
          style={{ fontSize: 18, padding: "20px 48px", background: P.gold, boxShadow: `0 4px 24px rgba(212,168,67,0.4)` }}>
          Book Your Lesson Now →
        </button>
        <div style={{
          display: "flex", gap: 20, justifyContent: "center",
          marginTop: 28, flexWrap: "wrap",
        }}>
          {["All gear included", "No experience needed", "First Wave Promise™"].map((t, i) => (
            <span key={i} style={{
              fontFamily: bodyStack, fontSize: 13,
              color: "rgba(255,255,255,0.5)",
            }}>
              ✓ {t}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── FOOTER ───
function Footer() {
  const guideLinks = [
    { href: "/private-surf-lessons-san-diego/", label: "Private Lessons" },
    { href: "/beginner-surf-lessons-san-diego/", label: "Beginner Lessons" },
    { href: "/surf-lessons-san-diego-for-adults/", label: "Adults" },
    { href: "/surf-lessons-del-mar/", label: "Del Mar" },
    { href: "/surf-lessons-encinitas/", label: "Encinitas" },
    { href: "/surf-lessons-la-jolla-shores/", label: "La Jolla Shores" },
    { href: "/how-much-do-surf-lessons-cost-san-diego/", label: "Prices" },
    { href: "/private-vs-group-surf-lessons-san-diego/", label: "1 hour vs 2 hours" },
    { href: "/surf-lessons-with-photos-and-video-san-diego/", label: "Photos & Video" },
    { href: "/blog/", label: "Blog" },
  ];

  return (
    <footer style={{
      background: P.navy, padding: "40px 20px 28px",
      textAlign: "center",
    }}>
      <div style={{
        fontFamily: fontStack, fontSize: 28, fontWeight: 700,
        color: P.white, letterSpacing: -0.5, marginBottom: 12,
      }}>
        Learn2Surf<span style={{ color: P.ocean }}> San Diego</span>
      </div>
      <p style={{
        fontFamily: bodyStack, fontSize: 13,
        color: "rgba(255,255,255,0.4)", lineHeight: 1.5,
        maxWidth: 400, margin: "0 auto 20px",
      }}>
        San Diego's zero-intimidation beginner surf lesson.
        Locally owned and operated.
      </p>
      <div style={{
        display: "flex",
        flexWrap: "wrap",
        gap: 10,
        justifyContent: "center",
        maxWidth: 720,
        margin: "0 auto 20px",
      }}>
        {guideLinks.map((link) => (
          <a key={link.href} href={link.href} style={{
            fontFamily: bodyStack,
            fontSize: 12,
            fontWeight: 700,
            color: "rgba(255,255,255,0.78)",
            textDecoration: "none",
            border: "1px solid rgba(255,255,255,0.16)",
            borderRadius: 999,
            padding: "9px 14px",
            background: "rgba(255,255,255,0.06)",
          }}>
            {link.label}
          </a>
        ))}
      </div>
      <div style={{
        display: "flex", gap: 24, justifyContent: "center",
        marginBottom: 20,
      }}>
        {["Instagram", "TikTok", "Google Reviews"].map((l, i) => (
          <a key={i} href="#" style={{
            fontFamily: bodyStack, fontSize: 13, fontWeight: 600,
            color: "rgba(255,255,255,0.5)", textDecoration: "none",
          }}>
            {l}
          </a>
        ))}
      </div>
      <p style={{
        fontFamily: bodyStack, fontSize: 11,
        color: "rgba(255,255,255,0.25)",
      }}>
        © 2026 Learn2Surf San Diego. San Diego, CA.
      </p>
    </footer>
  );
}

// ─── BOOKING PAGE ───
function SurferStepper({ value, min, max, onChange }) {
  const buttonStyle = (disabled) => ({
    width: 44,
    height: 44,
    borderRadius: 12,
    border: `1px solid ${P.divider}`,
    background: disabled ? "#F3F5F6" : P.white,
    color: disabled ? P.textLight : P.navy,
    fontSize: 22,
    fontWeight: 700,
    cursor: disabled ? "not-allowed" : "pointer",
  });

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
      <button type="button" aria-label="Fewer surfers" disabled={value <= min} onClick={() => onChange(value - 1)} style={buttonStyle(value <= min)}>−</button>
      <div aria-live="polite" style={{ minWidth: 88, textAlign: "center" }}>
        <div style={{ fontFamily: fontStack, fontSize: 28, fontWeight: 800, color: P.navy, lineHeight: 1 }}>{value}</div>
        <div style={{ fontFamily: bodyStack, fontSize: 12, color: P.textLight, marginTop: 2 }}>{value === 1 ? "surfer" : "surfers"}</div>
      </div>
      <button type="button" aria-label="More surfers" disabled={value >= max} onClick={() => onChange(value + 1)} style={buttonStyle(value >= max)}>+</button>
    </div>
  );
}

function BookingPage() {
  const params = new URLSearchParams(window.location.search);
  const initialPackage = LESSON_PACKAGES[params.get("package")] ? params.get("package") : "private";
  const [selected, setSelected] = useState(initialPackage);
  const [surferCount, setSurferCount] = useState(() => clampSurferCount(initialPackage, params.get("surfers") || 1));
  const [selectedLocation, setSelectedLocation] = useState("del-mar");
  const options = Object.values(LESSON_PACKAGES);
  const selectedLesson = LESSON_PACKAGES[selected];
  const locationOptions = [
    { id: "del-mar", name: "Del Mar" },
    { id: "encinitas", name: "Encinitas" },
    { id: "la-jolla-shores", name: "La Jolla Shores" },
  ];
  return (
    <>
      <style>{css}</style>
      <div className="fwc-booking-shell" style={{ minHeight: '100vh', background: P.cream, padding: 20 }}>
        <div className="fwc-booking-card" style={{
        background: `linear-gradient(180deg, ${P.white} 0%, ${P.warmWhite} 100%)`, borderRadius: 28, padding: 32,
        maxWidth: 460, width: "100%", margin: '0 auto',
        boxShadow: "0 30px 90px rgba(15,43,60,0.18)", border: `1px solid rgba(15,43,60,0.06)`,
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 22, gap: 16 }}>
          <div>
            <div style={{ fontFamily: bodyStack, fontSize: 12, fontWeight: 700, color: P.textLight, textTransform: "uppercase", letterSpacing: 1.4, marginBottom: 6 }}>
              Start here
            </div>
            <h3 style={{ fontFamily: fontStack, fontSize: 28, fontWeight: 700, color: P.navy, lineHeight: 1.1 }}>
              Book your lesson
            </h3>
            <p style={{ fontFamily: bodyStack, fontSize: 14, color: P.textLight, marginTop: 8, lineHeight: 1.5 }}>
              Choose a 1-hour lesson or the 2-hour private, then pick a beach. A 10:00 AM 1-hour lesson ends at 11:00 AM. A 10:00 AM private lesson runs until 12:00 PM.
            </p>
          </div>
          <button onClick={() => { window.location.href = "/"; }} style={{
            width: 40, height: 40, borderRadius: 999, border: `1px solid ${P.divider}`, background: P.white, fontSize: 22,
            color: P.textLight, cursor: "pointer", flexShrink: 0,
          }}>×</button>
        </div>

        <div style={{ marginBottom: 22 }}>
          <div style={{ fontFamily: bodyStack, fontSize: 12, fontWeight: 700, color: P.textLight, textTransform: "uppercase", letterSpacing: 1.2, marginBottom: 10 }}>
            Choose lesson
          </div>
          <div style={{ display: 'grid', gap: 10 }}>
            {options.map(o => (
              <button key={o.id} type="button" onClick={() => { setSelected(o.id); setSurferCount((count) => clampSurferCount(o.id, count)); }} style={{
                padding: 18, borderRadius: 16, cursor: "pointer",
                border: selected === o.id ? `2px solid ${P.ocean}` : `1px solid rgba(15,43,60,0.08)`,
                background: selected === o.id ? 'linear-gradient(180deg, #F4FBFD 0%, #EDF7FA 100%)' : 'rgba(255,255,255,0.88)',
                transition: "all 0.2s", textAlign: 'left', boxShadow: selected === o.id ? '0 10px 28px rgba(27,127,163,0.12)' : '0 6px 18px rgba(15,43,60,0.04)',
              }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 14 }}>
                  <div>
                    <div style={{ fontFamily: bodyStack, fontSize: 16, fontWeight: 700, color: P.navy, marginBottom: 3 }}>
                      {o.name}
                    </div>
                    <div style={{ fontFamily: bodyStack, fontSize: 13, color: P.textLight }}>{o.sub}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontFamily: "'DM Sans','Helvetica Neue','Helvetica',sans-serif", fontSize: 24, fontWeight: 800, color: P.ocean, letterSpacing: "-0.02em", lineHeight: 1 }}>{o.priceLabel}</div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>


        <div style={{ marginBottom: 22 }}>
          <div style={{ fontFamily: bodyStack, fontSize: 12, fontWeight: 700, color: P.textLight, textTransform: "uppercase", letterSpacing: 1.2, marginBottom: 10 }}>
            Number of surfers
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, padding: 16, borderRadius: 16, border: `1px solid rgba(15,43,60,0.08)`, background: P.white }}>
            <SurferStepper
              value={surferCount}
              min={selectedLesson.minSurfers}
              max={selectedLesson.maxSurfers}
              onChange={(next) => setSurferCount(clampSurferCount(selected, next))}
            />
            <div style={{ textAlign: "right" }}>
              <div style={{ fontFamily: bodyStack, fontSize: 13, color: P.textLight }}>Lesson total</div>
              <div style={{ fontFamily: fontStack, fontSize: 28, fontWeight: 800, color: P.ocean, lineHeight: 1 }}>{formatDollars(selectedLesson.unitAmount * surferCount)}</div>
            </div>
          </div>
          <p style={{ fontFamily: bodyStack, fontSize: 13, color: P.textMid, lineHeight: 1.5, marginTop: 10 }}>{selectedLesson.limitNote}</p>
        </div>

        <div style={{ marginBottom: 24 }}>
          <div style={{ fontFamily: bodyStack, fontSize: 12, fontWeight: 700, color: P.textLight, textTransform: "uppercase", letterSpacing: 1.2, marginBottom: 10 }}>
            Choose location
          </div>
          <div className="fwc-booking-location-grid" style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 10 }}>
            {locationOptions.map(location => (
              <button
                key={location.id}
                onClick={() => setSelectedLocation(location.id)}
                style={{
                  padding: "13px 10px",
                  borderRadius: 14,
                  border: selectedLocation === location.id ? `2px solid ${P.ocean}` : `1px solid rgba(15,43,60,0.08)`,
                  background: selectedLocation === location.id ? 'linear-gradient(180deg, #F4FBFD 0%, #EDF7FA 100%)' : P.white,
                  color: P.navy,
                  fontWeight: 700,
                  cursor: "pointer",
                  boxShadow: selectedLocation === location.id ? '0 8px 22px rgba(27,127,163,0.10)' : 'none',
                }}
              >
                {location.name}
              </button>
            ))}
          </div>
        </div>

        <button className="fwc-btn fwc-btn-primary" style={{ width: "100%", fontSize: 17 }} onClick={() => { window.location.href = `/schedule?package=${selected}&location=${selectedLocation}&surfers=${surferCount}`; }}>
          Continue to Schedule →
        </button>
        <p style={{
          fontFamily: bodyStack, fontSize: 12, color: P.textLight,
          textAlign: "center", marginTop: 14, lineHeight: 1.45,
        }}>
          Protected by the First Wave Promise guarantee
        </p>
        </div>
      </div>
    </>
  );
}

function PaymentForm({ summary, onSuccess }) {
  const stripe = useStripe();
  const elements = useElements();
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const captureBookingStart = useBookingStartCapture({ customerName, customerEmail, summary });

  async function handleSubmit(e) {
    e.preventDefault();
    captureBookingStart();
    if (!stripe || !elements) return;
    setIsSubmitting(true);
    setErrorMessage("");

    const { error, paymentIntent } = await stripe.confirmPayment({
      elements,
      redirect: "if_required",
      confirmParams: {
        payment_method_data: {
          billing_details: {
            name: customerName || undefined,
            email: customerEmail || undefined,
          },
        },
      },
    });

    if (error) {
      setErrorMessage(error.message || "Payment failed. Please try again.");
      setIsSubmitting(false);
      return;
    }

    if (paymentIntent && paymentIntent.status === "succeeded") {
      onSuccess({
        name: customerName,
        email: customerEmail,
        paymentIntentId: paymentIntent.id,
      });
      setIsSubmitting(false);
      return;
    }

    setErrorMessage("Payment is processing. If the charge goes through, we’ll confirm your lesson shortly.");
    setIsSubmitting(false);
  }

  return (
    <form onSubmit={handleSubmit} style={{ marginTop: 18 }}>
      <div style={{ marginBottom: 16 }}>
        <div style={{ fontFamily: bodyStack, fontSize: 13, fontWeight: 700, color: P.textMid, textTransform: 'uppercase', letterSpacing: 1.1, marginBottom: 10 }}>Contact information</div>
        <div style={{ display: "grid", gap: 12 }}>
          <input
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="Full name"
            style={{ padding: "15px 16px", borderRadius: 12, border: `1px solid ${P.divider}`, fontSize: 16, background: P.white, color: P.navy }}
          />
          <input
            value={customerEmail}
            onChange={(e) => setCustomerEmail(e.target.value)}
            placeholder="Email address"
            type="email"
            style={{ padding: "15px 16px", borderRadius: 12, border: `1px solid ${P.divider}`, fontSize: 16, background: P.white, color: P.navy }}
          />
        </div>
      </div>

      <div style={{ fontFamily: bodyStack, fontSize: 13, fontWeight: 700, color: P.textMid, textTransform: 'uppercase', letterSpacing: 1.1, marginBottom: 10 }}>Payment details</div>
      <div style={{ border: `1px solid ${P.divider}`, borderRadius: 16, padding: 16, background: P.white }}>
        <PaymentElement />
      </div>

      {errorMessage ? (
        <div style={{ marginTop: 12, color: P.coral, fontSize: 15, fontWeight: 700, lineHeight: 1.5 }}>{errorMessage}</div>
      ) : null}

      <button className="fwc-btn fwc-btn-primary" type="submit" disabled={!stripe || isSubmitting} style={{ width: "100%", fontSize: 18, marginTop: 16, opacity: !stripe || isSubmitting ? 0.7 : 1, justifyContent: 'center' }}>
        {isSubmitting ? "Processing..." : `Pay ${summary.price}`}
      </button>
    </form>
  );
}

function FreeCheckoutForm({ summary, onSuccess }) {
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const captureBookingStart = useBookingStartCapture({ customerName, customerEmail, summary });

  function handleSubmit(e) {
    e.preventDefault();
    if (!customerName.trim() || !customerEmail.trim()) {
      setErrorMessage("Enter your name and email to continue.");
      return;
    }
    captureBookingStart();
    setIsSubmitting(true);
    setErrorMessage("");
    onSuccess({
      name: customerName.trim(),
      email: customerEmail.trim(),
      paymentIntentId: `TEST-${summary.freeCode}`,
      isFreeCheckout: true,
    });
    setIsSubmitting(false);
  }

  return (
    <form onSubmit={handleSubmit} style={{ marginTop: 18 }}>
      <div style={{ marginBottom: 16 }}>
        <div style={{ fontFamily: bodyStack, fontSize: 13, fontWeight: 700, color: P.textMid, textTransform: 'uppercase', letterSpacing: 1.1, marginBottom: 10 }}>Contact information</div>
        <div style={{ display: "grid", gap: 12 }}>
          <input
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="Full name"
            style={{ padding: "15px 16px", borderRadius: 12, border: `1px solid ${P.divider}`, fontSize: 16, background: P.white, color: P.navy }}
          />
          <input
            value={customerEmail}
            onChange={(e) => setCustomerEmail(e.target.value)}
            placeholder="Email address"
            type="email"
            style={{ padding: "15px 16px", borderRadius: 12, border: `1px solid ${P.divider}`, fontSize: 16, background: P.white, color: P.navy }}
          />
        </div>
      </div>

      <div style={{ background: '#F4FBF7', border: '1px solid rgba(95,191,160,0.2)', borderRadius: 16, padding: 16, color: P.navy, lineHeight: 1.6 }}>
        <div style={{ fontFamily: bodyStack, fontSize: 13, fontWeight: 700, color: P.seafoam, textTransform: 'uppercase', letterSpacing: 1.1, marginBottom: 6 }}>Free test checkout</div>
        <div style={{ fontSize: 15 }}>Code <strong>{summary.freeCode}</strong> is active. This booking will go through with <strong>no charge</strong> so you can test the rest of the flow.</div>
      </div>

      {errorMessage ? (
        <div style={{ marginTop: 12, color: P.coral, fontSize: 15, fontWeight: 700, lineHeight: 1.5 }}>{errorMessage}</div>
      ) : null}

      <button className="fwc-btn fwc-btn-primary" type="submit" disabled={isSubmitting} style={{ width: "100%", fontSize: 18, marginTop: 16, opacity: isSubmitting ? 0.7 : 1, justifyContent: 'center' }}>
        {isSubmitting ? "Processing..." : "Finish free test checkout"}
      </button>
    </form>
  );
}

function MockCheckoutForm({ summary, onSuccess }) {
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const captureBookingStart = useBookingStartCapture({ customerName, customerEmail, summary });

  function handleSubmit(event) {
    event.preventDefault();
    if (!customerName.trim() || !customerEmail.trim()) {
      setErrorMessage("Enter your name and email to continue.");
      return;
    }
    captureBookingStart();
    setIsSubmitting(true);
    setErrorMessage("");
    onSuccess({
      name: customerName.trim(),
      email: customerEmail.trim(),
      paymentIntentId: "MOCK-NO-CHARGE",
      isMockCheckout: true,
    });
    setIsSubmitting(false);
  }

  return (
    <form onSubmit={handleSubmit} style={{ marginTop: 18 }}>
      <div style={{ marginBottom: 16 }}>
        <div style={{ fontFamily: bodyStack, fontSize: 13, fontWeight: 700, color: P.textMid, textTransform: 'uppercase', letterSpacing: 1.1, marginBottom: 10 }}>Contact information</div>
        <div style={{ display: "grid", gap: 12 }}>
          <input value={customerName} onChange={(event) => setCustomerName(event.target.value)} placeholder="Full name" style={{ padding: "15px 16px", borderRadius: 12, border: `1px solid ${P.divider}`, fontSize: 16, background: P.white, color: P.navy }} />
          <input value={customerEmail} onChange={(event) => setCustomerEmail(event.target.value)} placeholder="Email address" type="email" style={{ padding: "15px 16px", borderRadius: 12, border: `1px solid ${P.divider}`, fontSize: 16, background: P.white, color: P.navy }} />
        </div>
      </div>
      <div style={{ background: '#F4FBF7', border: '1px solid rgba(95,191,160,0.2)', borderRadius: 16, padding: 16, color: P.navy, lineHeight: 1.6 }}>
        <div style={{ fontFamily: bodyStack, fontSize: 13, fontWeight: 700, color: P.seafoam, textTransform: 'uppercase', letterSpacing: 1.1, marginBottom: 6 }}>Test checkout</div>
        <div style={{ fontSize: 15 }}>This local checkout does not contact Stripe and does not create a charge. The amount due is <strong>{summary.price}</strong> for <strong>{summary.surferCount}</strong> {summary.surferCount === 1 ? "surfer" : "surfers"}.</div>
      </div>
      {errorMessage ? <div style={{ marginTop: 12, color: P.coral, fontSize: 15, fontWeight: 700, lineHeight: 1.5 }}>{errorMessage}</div> : null}
      <button className="fwc-btn fwc-btn-primary" type="submit" disabled={isSubmitting} style={{ width: "100%", fontSize: 18, marginTop: 16, opacity: isSubmitting ? 0.7 : 1, justifyContent: 'center' }}>
        {isSubmitting ? "Processing..." : `Pay ${summary.price}`}
      </button>
    </form>
  );
}

function SchedulePage() {
  const params = new URLSearchParams(window.location.search);
  const requestedPackage = params.get("package") || "private";
  const packageId = LESSON_PACKAGES[requestedPackage] ? requestedPackage : "private";
  const locationId = params.get("location") || "del-mar";
  const selectedLesson = LESSON_PACKAGES[packageId];
  const locationMap = {
    "del-mar": "Del Mar",
    encinitas: "Encinitas",
    "la-jolla-shores": "La Jolla Shores",
  };
  const selectedLocation = locationMap[locationId] || locationMap["del-mar"];
  const [surferCount, setSurferCount] = useState(() => clampSurferCount(packageId, params.get("surfers") || 1));
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedTime, setSelectedTime] = useState(null);
  const [selectedAddOns, setSelectedAddOns] = useState(["photos"]);
  const [promoInput, setPromoInput] = useState("");
  const [appliedPromoCode, setAppliedPromoCode] = useState("");
  const [promoMessage, setPromoMessage] = useState("");
  const [promoError, setPromoError] = useState("");
  const [stripePromise, setStripePromise] = useState(null);
  const [mockCheckout, setMockCheckout] = useState(false);
  const [clientSecret, setClientSecret] = useState("");
  const [paymentError, setPaymentError] = useState("");
  const [isPreparingPayment, setIsPreparingPayment] = useState(false);
  const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' ? window.innerWidth <= 640 : false);
  const pacificToday = pacificTodayParts();
  const monthLabel = new Date(pacificToday.year, pacificToday.month - 1, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const firstDayOfMonth = new Date(pacificToday.year, pacificToday.month - 1, 1).getDay();
  const daysInMonth = new Date(pacificToday.year, pacificToday.month, 0).getDate();
  const calendarCells = [];
  for (let i = 0; i < firstDayOfMonth; i += 1) calendarCells.push(null);
  for (let day = 1; day <= daysInMonth; day += 1) calendarCells.push(day);
  const addOnOptions = [
    { ...ADD_ONS.photos, price: formatDollars(ADD_ONS.photos.amount), image: "📸", blurb: "Same-day action shots", popular: true },
    { ...ADD_ONS.rashguard, price: formatDollars(ADD_ONS.rashguard.amount), image: "🩱", blurb: "Sun + rash protection" },
    { ...ADD_ONS.shirt, price: formatDollars(ADD_ONS.shirt.amount), image: "👕", blurb: "Soft branded tee" },
    { ...ADD_ONS.hat, price: formatDollars(ADD_ONS.hat.amount), image: "🧢", blurb: "Beach-ready shade" },
  ];
  const quote = useMemo(() => quoteLesson({
    packageId,
    surferCount,
    addOnIds: selectedAddOns,
  }), [packageId, surferCount, selectedAddOns]);
  const selectedAddOnItems = quote.ok ? quote.addOns.map((item) => addOnOptions.find((option) => option.id === item.id)).filter(Boolean) : [];
  const addOnSignature = quote.ok ? quote.addOnIds.join(",") : "";
  const freeCheckoutApplied = appliedPromoCode === FREE_CHECKOUT_CODE;
  const chargeAmount = !quote.ok || freeCheckoutApplied ? 0 : quote.amount;
  const totalPrice = formatDollars(chargeAmount);
  const compactCalendar = selectedDate && !isMobile;
  const summary = useMemo(() => ({
    packageId,
    packageName: selectedLesson.name,
    duration: selectedLesson.duration,
    surferCount: quote.ok ? quote.surferCount : surferCount,
    basePrice: quote.ok ? quote.lessonLine : selectedLesson.priceLabel,
    price: totalPrice,
    amount: chargeAmount,
    location: selectedLocation,
    addOns: selectedAddOnItems,
    addOnIds: quote.ok ? quote.addOnIds : [],
    addOnSubtotal: quote.ok ? formatDollars(quote.addOnAmount) : "$0",
    bundleDiscount: quote.ok && quote.bundleDiscount ? `-${formatDollars(quote.bundleDiscount)}` : null,
    freeCode: freeCheckoutApplied ? appliedPromoCode : "",
    freeCodeDiscount: freeCheckoutApplied && quote.ok ? `-${formatDollars(quote.amount)}` : null,
    isFreeCheckout: freeCheckoutApplied,
    lessonDateIso: selectedDate || "",
    dateLabel: selectedDate ? formatIsoDateLabel(selectedDate) : "",
    time: selectedTime || "",
  }), [packageId, selectedLesson.name, selectedLesson.duration, selectedLesson.priceLabel, quote, surferCount, totalPrice, chargeAmount, selectedLocation, selectedAddOnItems, freeCheckoutApplied, appliedPromoCode, selectedDate, selectedTime]);

  function applyPromoCode() {
    const normalized = promoInput.trim().toUpperCase();
    if (!normalized) {
      setAppliedPromoCode("");
      setPromoMessage("");
      setPromoError("Enter a code first.");
      return;
    }
    if (normalized === FREE_CHECKOUT_CODE) {
      setAppliedPromoCode(normalized);
      setPromoMessage(`Code ${normalized} applied. Checkout is now free for testing.`);
      setPromoError("");
      return;
    }
    setAppliedPromoCode("");
    setPromoMessage("");
    setPromoError("That code is not valid.");
  }

  function removePromoCode() {
    setAppliedPromoCode("");
    setPromoInput("");
    setPromoMessage("");
    setPromoError("");
  }

  useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 640px)');
    const syncMobile = (event) => setIsMobile(event.matches);
    setIsMobile(mediaQuery.matches);
    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', syncMobile);
      return () => mediaQuery.removeEventListener('change', syncMobile);
    }
    mediaQuery.addListener(syncMobile);
    return () => mediaQuery.removeListener(syncMobile);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadStripeConfig() {
      try {
        const resp = await fetch('/api/stripe-config');
        const data = await resp.json();
        if (!resp.ok) throw new Error(data?.error || 'Could not load payment settings.');
        if (cancelled) return;
        if (data.mockCheckout) {
          setMockCheckout(true);
          return;
        }
        if (data.publishableKey) {
          setStripePromise(loadStripe(data.publishableKey));
        }
      } catch (err) {
        if (!cancelled) setPaymentError(err.message);
      }
    }
    loadStripeConfig();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function createPaymentIntent() {
      if (!selectedDate || !selectedTime || !quote.ok || !isBookableSlot({ lessonDate: selectedDate, lessonTime: selectedTime })) {
        setClientSecret("");
        return;
      }
      if (freeCheckoutApplied) {
        setClientSecret("");
        setPaymentError("");
        setIsPreparingPayment(false);
        return;
      }
      setIsPreparingPayment(true);
      setPaymentError("");
      try {
        const resp = await fetch('/api/create-payment-intent', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            packageId,
            packageName: selectedLesson.name,
            surferCount: quote.surferCount,
            locationId,
            locationName: selectedLocation,
            lessonDate: selectedDate,
            lessonTime: selectedTime,
            addOns: quote.addOnIds,
          }),
        });
        const data = await resp.json();
        if (!resp.ok) throw new Error(data?.error || 'Could not start secure checkout. Please try again.');
        if (typeof data.amount === "number" && data.amount !== quote.amount) {
          throw new Error('Checkout total did not match the lesson price. Refresh and try again.');
        }
        if (!cancelled) {
          setMockCheckout(Boolean(data.mockCheckout));
          setClientSecret(data.clientSecret);
        }
      } catch (err) {
        if (!cancelled) setPaymentError(err.message);
      } finally {
        if (!cancelled) setIsPreparingPayment(false);
      }
    }
    createPaymentIntent();
    return () => { cancelled = true; };
  }, [selectedDate, selectedTime, packageId, selectedLesson.name, locationId, selectedLocation, quote, addOnSignature, freeCheckoutApplied]);

  const stripeOptions = useMemo(() => clientSecret ? {
    clientSecret,
    appearance: {
      theme: 'stripe',
      variables: { colorPrimary: P.ocean, borderRadius: '12px' },
    },
  } : null, [clientSecret]);

  function handleBookingSuccess(nextConfirmation) {
    const payload = {
      confirmation: nextConfirmation,
      summary,
      createdAt: new Date().toISOString(),
    };
    try {
      window.sessionStorage.setItem(THANK_YOU_STORAGE_KEY, JSON.stringify(payload));
    } catch (err) {
      console.error('Could not store thank-you payload', err);
    }
    window.location.assign('/thankyou');
  }

  return (
    <>
      <style>{css}</style>
      <div className="fwc-schedule-shell" style={{
        minHeight: '100vh',
        background: P.cream,
        overflowY: "auto",
        WebkitOverflowScrolling: "touch",
        padding: 20,
      }}>
        <div className="fwc-schedule-card" style={{
          width: "100%",
          maxWidth: 1240,
          margin: "0 auto",
          background: P.white,
          borderRadius: 20,
          boxShadow: "0 18px 48px rgba(0,0,0,0.14)",
          border: `1px solid ${P.divider}`,
          overflow: "hidden",
        }}>
          <div className="fwc-schedule-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "22px 28px", borderBottom: `1px solid ${P.divider}`, position: "sticky", top: 0, background: P.white, zIndex: 2 }}>
            <div>
              <div className="fwc-schedule-header-title" style={{ fontFamily: fontStack, fontSize: 28, fontWeight: 700, color: P.navy }}>Schedule and pay</div>
              <div className="fwc-schedule-header-sub" style={{ fontFamily: bodyStack, fontSize: 16, color: P.textMid, lineHeight: 1.5, marginTop: 6 }}>Choose a time, review your booking, and complete payment.</div>
            </div>
            <a href="/" style={{ color: P.textLight, textDecoration: "none", fontSize: 28, lineHeight: 1 }}>×</a>
          </div>

          <div className="fwc-schedule-body" style={{ padding: 24, display: 'grid', gap: 24, alignItems: 'start' }}>
            <div className="fwc-scheduler-stage">
              <div className={`fwc-calendar-panel ${compactCalendar ? 'is-compact' : ''}`} style={{ border: `1px solid ${P.divider}`, borderRadius: 20, padding: compactCalendar ? 14 : 20, background: P.white, opacity: 1, margin: compactCalendar ? '0' : '0 auto', flexShrink: 0 }}>
                <div className="fwc-calendar-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: compactCalendar ? 10 : 14, gap: 12, flexWrap: "wrap", transition: 'all 0.3s ease' }}>
                  <div className="fwc-calendar-title" style={{ fontFamily: fontStack, fontSize: 28, fontWeight: 700, color: P.navy, transition: 'all 0.3s ease' }}>{monthLabel}</div>
                  <div style={{ fontFamily: bodyStack, fontSize: 12, color: selectedDate ? P.ocean : P.textLight, textTransform: "uppercase", letterSpacing: 1, transition: 'all 0.3s ease' }}>{selectedDate ? 'Date selected' : 'Choose a day'}</div>
                </div>
                <div className="fwc-calendar-weekdays" style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 8, marginBottom: compactCalendar ? 4 : 8, opacity: compactCalendar ? 0.55 : 1, transition: 'all 0.3s ease' }}>
                  {(isMobile ? ["S","M","T","W","T","F","S"] : ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"]).map((label, index) => (
                    <div className="fwc-calendar-weekday" key={`${label}-${index}`} style={{ textAlign: 'center', fontFamily: bodyStack, fontSize: 11, fontWeight: 700, color: P.textLight, textTransform: 'uppercase', letterSpacing: 1, transition: 'all 0.3s ease' }}>{label}</div>
                  ))}
                </div>
                <div className="fwc-calendar-days" style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: compactCalendar ? 3 : 6, marginBottom: 0, transition: 'all 0.3s ease' }}>
                  {calendarCells.map((day, index) => {
                    if (!day) return <div key={`blank-${index}`} />;
                    const iso = isoDateForParts(pacificToday.year, pacificToday.month, day);
                    const past = iso < pacificToday.iso;
                    const selected = selectedDate === iso;
                    return (
                    <button
                      className="fwc-calendar-day"
                      key={iso}
                      type="button"
                      disabled={past}
                      aria-disabled={past}
                      onClick={() => { if (past) return; setSelectedDate(iso); setSelectedTime(null); }}
                      style={{
                        aspectRatio: '1 / 1',
                        borderRadius: compactCalendar ? 8 : 12,
                        border: selected ? `2px solid ${P.ocean}` : `1px solid ${P.divider}`,
                        background: past ? '#F3F5F6' : selected ? P.oceanPale : P.white,
                        color: past ? P.textLight : P.navy,
                        fontWeight: 700,
                        fontSize: 15,
                        cursor: past ? 'not-allowed' : 'pointer',
                        minHeight: compactCalendar ? 30 : 44,
                        transform: compactCalendar ? (selected ? 'scale(1.02)' : 'scale(0.74)') : 'scale(1)',
                        opacity: past ? 0.45 : compactCalendar ? (selected ? 1 : 0.5) : 1,
                        textDecoration: past ? 'line-through' : 'none',
                        transition: 'all 0.3s ease'
                      }}
                    >
                      {day}
                    </button>
                    );
                  })}
                </div>
              </div>

              <div className={`fwc-time-panel ${selectedDate ? 'is-visible' : ''}`} style={{ border: `1px solid ${P.divider}`, borderRadius: 20, padding: selectedDate ? 20 : 0, background: P.warmWhite, minHeight: '100%', flexShrink: 0 }}>
                <div style={{ opacity: selectedDate ? 1 : 0, transition: 'opacity 240ms ease 120ms' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 14, flexWrap: 'wrap' }}>
                    <div style={{ fontFamily: bodyStack, fontSize: 12, fontWeight: 700, color: P.textLight, textTransform: 'uppercase', letterSpacing: 1 }}>Choose time</div>
                    <div style={{ fontFamily: bodyStack, fontSize: 12, fontWeight: 700, color: P.ocean }}>
                      {selectedDate ? formatIsoDateLabel(selectedDate) : ''}
                    </div>
                  </div>
                  <div className="fwc-time-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12 }}>
                    {LESSON_TIMES.map(time => {
                      const unavailable = !selectedDate || !isBookableSlot({ lessonDate: selectedDate, lessonTime: time });
                      return (
                      <button key={time} type="button" disabled={unavailable} onClick={() => { if (!unavailable) setSelectedTime(time); }} style={{ padding: '18px 14px', minHeight: 72, borderRadius: 16, border: selectedTime === time ? `2px solid ${P.gold}` : `1px solid rgba(27,127,163,0.14)`, background: unavailable ? '#F3F5F6' : selectedTime === time ? P.goldPale : 'rgba(255,255,255,0.92)', color: unavailable ? P.textLight : P.navy, fontWeight: 700, fontSize: 16, cursor: unavailable ? 'not-allowed' : 'pointer', textDecoration: unavailable ? 'line-through' : 'none', boxShadow: selectedTime === time ? '0 14px 32px rgba(212,168,67,0.18)' : '0 10px 24px rgba(15,43,60,0.06)', transition: 'all 0.22s ease' }}>{time}</button>
                      );
                    })}
                  </div>
                  <p style={{ fontFamily: bodyStack, fontSize: 13, color: P.textMid, lineHeight: 1.5, marginTop: 12 }}>Past dates and times that have already started are unavailable.</p>
                </div>
              </div>
            </div>

            <div style={{ border: `1px solid ${P.divider}`, borderRadius: 20, padding: 28, background: '#FBFCFC', boxShadow: '0 8px 24px rgba(15,43,60,0.04)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'end', gap: 16, marginBottom: 18, flexWrap: 'wrap' }}>
                <div>
                  <div style={{ fontFamily: bodyStack, fontSize: 15, fontWeight: 800, color: P.ocean, textTransform: 'uppercase', letterSpacing: 1.1, marginBottom: 6 }}>Booking summary</div>
                  <div style={{ fontFamily: fontStack, fontSize: 32, color: P.navy, lineHeight: 1.1 }}>Review your lesson</div>
                </div>
                <div style={{ fontFamily: bodyStack, fontSize: 16, color: P.gold, fontWeight: 700 }}>Secure checkout</div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, marginBottom: 16, padding: 16, borderRadius: 16, border: `1px solid ${P.divider}`, background: P.white, flexWrap: 'wrap' }}>
                <div>
                  <div style={{ fontFamily: bodyStack, fontSize: 12, fontWeight: 700, color: P.textMid, textTransform: 'uppercase', letterSpacing: 1.1, marginBottom: 6 }}>Number of surfers</div>
                  <div style={{ fontFamily: bodyStack, fontSize: 13, color: P.textMid, lineHeight: 1.45, maxWidth: 520 }}>{selectedLesson.limitNote}</div>
                </div>
                <SurferStepper
                  value={surferCount}
                  min={selectedLesson.minSurfers}
                  max={selectedLesson.maxSurfers}
                  onChange={(next) => setSurferCount(clampSurferCount(packageId, next))}
                />
              </div>

              <div className="fwc-summary-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, marginBottom: 20 }}>
                {[
                  { label: 'Package', value: summary.packageName },
                  { label: 'Length', value: summary.duration },
                  { label: 'Surfers', value: String(summary.surferCount) },
                  { label: 'Location', value: summary.location },
                  { label: 'Date', value: summary.dateLabel || 'Choose a date' },
                  { label: 'Time', value: summary.time || 'Choose a time' },
                ].map((item) => (
                  <div key={item.label} style={{ background: P.white, border: `1px solid ${P.divider}`, borderRadius: 14, padding: '14px 16px' }}>
                    <div style={{ fontFamily: bodyStack, fontSize: 12, fontWeight: 700, color: P.textMid, textTransform: 'uppercase', letterSpacing: 1.1, marginBottom: 6 }}>{item.label}</div>
                    <div style={{ fontFamily: bodyStack, fontSize: 17, fontWeight: 700, color: P.navy, lineHeight: 1.4 }}>{item.value}</div>
                  </div>
                ))}
              </div>

              <div style={{ marginBottom: 20 }}>
                <div style={{ fontFamily: bodyStack, fontSize: 15, fontWeight: 800, color: P.gold, textTransform: 'uppercase', letterSpacing: 1.1, marginBottom: 6 }}>Optional add-ons</div>
                <p style={{ fontFamily: bodyStack, fontSize: 13, color: P.textMid, lineHeight: 1.5, marginBottom: 14 }}>{ADD_ON_NOTE}</p>
                <div className="fwc-addons-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12 }}>
                  {addOnOptions.map((item) => {
                    const active = selectedAddOns.includes(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedAddOns((current) => active ? current.filter((id) => id !== item.id) : [...current, item.id])}
                        style={{ padding: '14px', borderRadius: 14, border: active ? `2px solid ${P.ocean}` : `1px solid ${P.divider}`, background: P.white, color: P.navy, cursor: 'pointer', textAlign: 'left', position: 'relative', boxShadow: active ? '0 6px 18px rgba(27,127,163,0.08)' : 'none' }}
                      >
                        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10, marginBottom: 10 }}>
                          <div style={{ width: 46, height: 46, borderRadius: 12, background: active ? P.oceanPale : '#F3F5F6', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, flexShrink: 0 }}>{item.image}</div>
                          {item.popular ? <div style={{ background: P.gold, color: P.white, borderRadius: 999, padding: '4px 8px', fontSize: 10, fontWeight: 800, letterSpacing: 0.4, whiteSpace: 'nowrap', flexShrink: 0 }}>Popular</div> : null}
                        </div>
                        <div style={{ fontFamily: bodyStack, fontSize: 16, fontWeight: 700, color: P.navy, marginBottom: 6 }}>{active ? '✓ ' : '+ '}{item.name}</div>
                        <div style={{ fontFamily: bodyStack, fontSize: 14, color: P.textMid, lineHeight: 1.55, marginBottom: 10 }}>{item.blurb}</div>
                        <div style={{ fontFamily: bodyStack, fontSize: 15, fontWeight: 700, color: active ? P.ocean : P.textMid }}>{item.price}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div style={{ background: P.white, border: `1px solid ${P.divider}`, borderRadius: 16, padding: 18, marginBottom: 20 }}>
                <div style={{ display: 'grid', gap: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, fontFamily: bodyStack, fontSize: 16, color: P.textMid }}><span>Lesson</span><strong style={{ color: P.navy }}>{summary.basePrice}</strong></div>
                  {summary.addOns.length ? <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, fontFamily: bodyStack, fontSize: 16, color: P.textMid }}><span>Add-ons</span><strong style={{ color: P.navy }}>{summary.addOnSubtotal}</strong></div> : null}
                  {summary.bundleDiscount ? <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, fontFamily: bodyStack, fontSize: 16, color: P.seafoam }}><span>Bundle savings</span><strong>{summary.bundleDiscount}</strong></div> : null}
                  {summary.freeCodeDiscount ? <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, fontFamily: bodyStack, fontSize: 16, color: P.seafoam }}><span>Code {summary.freeCode}</span><strong>{summary.freeCodeDiscount}</strong></div> : null}
                  <div style={{ height: 1, background: P.divider, margin: '2px 0' }} />
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, alignItems: 'center' }}>
                    <span style={{ fontFamily: bodyStack, fontSize: 15, fontWeight: 700, color: P.textMid, textTransform: 'uppercase', letterSpacing: 1.1 }}>Total</span>
                    <strong style={{ fontFamily: fontStack, fontSize: 34, color: P.navy }}>{summary.price}</strong>
                  </div>
                </div>
              </div>

              <div style={{ background: P.white, border: `1px solid ${P.divider}`, borderRadius: 16, padding: 18, marginBottom: 20 }}>
                <div style={{ fontFamily: bodyStack, fontSize: 13, fontWeight: 700, color: P.textMid, textTransform: 'uppercase', letterSpacing: 1.1, marginBottom: 10 }}>Code</div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <input
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                    placeholder="Enter code"
                    style={{ flex: '1 1 220px', minWidth: 0, padding: '14px 16px', borderRadius: 12, border: `1px solid ${P.divider}`, fontSize: 16, background: P.white, color: P.navy }}
                  />
                  {freeCheckoutApplied ? (
                    <button type="button" className="fwc-btn fwc-btn-outline" onClick={removePromoCode} style={{ padding: '14px 22px' }}>Remove</button>
                  ) : (
                    <button type="button" className="fwc-btn fwc-btn-outline" onClick={applyPromoCode} style={{ padding: '14px 22px' }}>Apply</button>
                  )}
                </div>
                {promoMessage ? <div style={{ marginTop: 10, color: P.seafoam, fontSize: 14, fontWeight: 700, lineHeight: 1.5 }}>{promoMessage}</div> : null}
                {promoError ? <div style={{ marginTop: 10, color: P.coral, fontSize: 14, fontWeight: 700, lineHeight: 1.5 }}>{promoError}</div> : null}
              </div>

              {selectedAddOnItems.length >= 2 ? (
                <div style={{ marginBottom: 18, padding: 16, borderRadius: 14, background: '#F4FBF7', color: P.navy, fontSize: 15, fontWeight: 700, border: '1px solid rgba(95,191,160,0.18)' }}>
                  Bundle applied. Save $10 when you add 2 or more extras.
                </div>
              ) : null}

              {!selectedDate || !selectedTime ? (
                <div style={{ fontFamily: bodyStack, fontSize: 15, color: P.textMid, background: 'rgba(255,255,255,0.72)', border: `1px solid ${P.divider}`, borderRadius: 14, padding: '14px 16px', lineHeight: 1.55 }}>Pick your date and time to unlock payment.</div>
              ) : summary.isFreeCheckout ? (
                <FreeCheckoutForm summary={summary} onSuccess={handleBookingSuccess} />
              ) : isPreparingPayment ? (
                <div style={{ fontFamily: bodyStack, fontSize: 15, color: P.textMid, background: 'rgba(255,255,255,0.72)', border: `1px solid ${P.divider}`, borderRadius: 14, padding: '14px 16px', lineHeight: 1.55 }}>Preparing secure checkout...</div>
              ) : paymentError ? (
                <div style={{ fontFamily: bodyStack, fontSize: 15, color: P.coral, fontWeight: 700, background: 'rgba(254,240,236,0.9)', border: '1px solid rgba(232,115,90,0.18)', borderRadius: 14, padding: '14px 16px', lineHeight: 1.55 }}>{paymentError}</div>
              ) : mockCheckout && clientSecret ? (
                <MockCheckoutForm summary={summary} onSuccess={handleBookingSuccess} />
              ) : stripePromise && stripeOptions ? (
                <Elements stripe={stripePromise} options={stripeOptions}>
                  <PaymentForm summary={summary} onSuccess={handleBookingSuccess} />
                </Elements>
              ) : (
                <div style={{ fontFamily: bodyStack, fontSize: 15, color: P.textMid, background: 'rgba(255,255,255,0.72)', border: `1px solid ${P.divider}`, borderRadius: 14, padding: '14px 16px', lineHeight: 1.55 }}>Loading payment form...</div>
              )}

              <div style={{ marginTop: 22 }}>
                <QuestionFormCard
                  compact
                  pageLabel="/schedule"
                  title="Question before you finish booking?"
                  subtitle="Send it here and Learn2Surf will follow up today."
                />
              </div>
            </div>
          </div>
          </div>
        </div>
    </>
  );
}

function ThankYouPage() {
  const [payload, setPayload] = useState(null);

  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(THANK_YOU_STORAGE_KEY);
      if (raw) setPayload(JSON.parse(raw));
    } catch (err) {
      console.error('Could not load thank-you payload', err);
    }
  }, []);

  return <BookingConfirmationPage summary={payload?.summary} confirmation={payload?.confirmation} />;
}

// ─── MAIN APP ───
export { BookingPage, SchedulePage, ThankYouPage };
export default function FirstWaveConfidence({ embedded = false }) {
  const openBooking = () => { window.location.href = '/booking'; };

  return (
    <>
      <style>{css}</style>
      <div style={{ fontFamily: bodyStack, color: P.text, background: P.cream, overflowX: "hidden" }}>
        <Nav onBook={openBooking} />
        <Hero onBook={openBooking} />
        <ProofBar />
        <PainSection />
        <IntimidationGap />
        <MethodSection />
        <CoachSection />
        <Testimonials />
        <Packages onBook={openBooking} />
        <FAQ />
        <section className="fwc-section">
          <QuestionFormCard pageLabel="/" />
        </section>
        <Guarantee />
        <FinalCTA onBook={openBooking} />
        <Footer />
      </div>
    </>
  );
}
