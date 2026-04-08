import React from "react";
import Website from "./FirstWaveConfidence_Website.jsx";
import QuizFunnel from "./FirstWaveConfidence_QuizFunnel.jsx";

function getViewFromPath(pathname) {
  return pathname.startsWith("/quiz") ? "quiz" : "website";
}

export default function App() {
  const view = getViewFromPath(window.location.pathname);
  return view === "quiz" ? <QuizFunnel /> : <Website />;
}
