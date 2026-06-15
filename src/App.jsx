import React from "react";
import Website, { BookingPage, SchedulePage, ThankYouPage } from "./FirstWaveConfidence_Website.jsx";
import QuizFunnel from "./FirstWaveConfidence_QuizFunnel.jsx";

function getViewFromPath(pathname) {
  if (pathname.startsWith("/quiz")) return "quiz";
  if (pathname.startsWith("/booking")) return "booking";
  if (pathname.startsWith("/schedule")) return "schedule";
  if (pathname.startsWith("/thankyou")) return "thankyou";
  return "website";
}

export default function App() {
  const view = getViewFromPath(window.location.pathname);
  if (view === "quiz") return <QuizFunnel />;
  if (view === "booking") return <BookingPage />;
  if (view === "schedule") return <SchedulePage />;
  if (view === "thankyou") return <ThankYouPage />;
  return <Website />;
}
