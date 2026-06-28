import React, { useEffect } from "react";
import Website, { BookingPage, SchedulePage, ThankYouPage } from "./FirstWaveConfidence_Website.jsx";
import QuizFunnel from "./FirstWaveConfidence_QuizFunnel.jsx";

const SITE_URL = "https://learn2surfsd.com";
const DEFAULT_IMAGE = `${SITE_URL}/first-wave-promise-v2.jpg`;

const SEO_BY_VIEW = {
  website: {
    title: "Beginner Surf Lessons in San Diego | Learn2Surf",
    description:
      "Private beginner surf lessons in San Diego with calm, confidence-first coaching. Book your first surf lesson with Learn2Surf.",
    path: "/",
    robots: "index, follow",
    schema: {
      "@context": "https://schema.org",
      "@type": "Service",
      name: "Learn2Surf San Diego Beginner Surf Lessons",
      serviceType: "Beginner surf lessons",
      provider: {
        "@type": "Organization",
        name: "Learn2Surf San Diego",
        url: SITE_URL,
      },
      areaServed: {
        "@type": "City",
        name: "San Diego",
      },
      url: SITE_URL,
      description:
        "Private beginner surf lessons in San Diego with calm, confidence-first coaching.",
    },
  },
  booking: {
    title: "Book a Surf Lesson in San Diego | Learn2Surf",
    description:
      "Choose your beginner surf lesson package and book a private surf lesson in San Diego with Learn2Surf.",
    path: "/booking",
    robots: "index, follow",
    schema: {
      "@context": "https://schema.org",
      "@type": "Service",
      name: "Book a Beginner Surf Lesson",
      serviceType: "Private surf lessons",
      provider: {
        "@type": "Organization",
        name: "Learn2Surf San Diego",
        url: SITE_URL,
      },
      areaServed: {
        "@type": "City",
        name: "San Diego",
      },
      url: `${SITE_URL}/booking`,
    },
  },
  quiz: {
    title: "Surf Lesson Quiz | Learn2Surf San Diego",
    description:
      "Take the Learn2Surf quiz to find the right beginner surf lesson path for your first time in the water.",
    path: "/quiz",
    robots: "index, follow",
    schema: {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: "Surf Lesson Quiz",
      url: `${SITE_URL}/quiz`,
      description:
        "Quiz funnel for beginner surf lesson visitors deciding how to get started.",
    },
  },
  schedule: {
    title: "Schedule Your Surf Lesson | Learn2Surf",
    description:
      "Choose a date and time for your Learn2Surf surf lesson.",
    path: "/schedule",
    robots: "noindex, nofollow",
  },
  thankyou: {
    title: "Booking Confirmed | Learn2Surf",
    description:
      "Your Learn2Surf booking is confirmed.",
    path: "/thankyou",
    robots: "noindex, nofollow",
  },
};

function getViewFromPath(pathname) {
  if (pathname.startsWith("/quiz")) return "quiz";
  if (pathname.startsWith("/booking")) return "booking";
  if (pathname.startsWith("/schedule")) return "schedule";
  if (pathname.startsWith("/thankyou")) return "thankyou";
  return "website";
}

function upsertMeta(attribute, key, content) {
  let tag = document.head.querySelector(`meta[${attribute}="${key}"]`);
  if (!tag) {
    tag = document.createElement("meta");
    tag.setAttribute(attribute, key);
    document.head.appendChild(tag);
  }
  tag.setAttribute("content", content);
}

function upsertLink(rel, href) {
  let link = document.head.querySelector(`link[rel="${rel}"]`);
  if (!link) {
    link = document.createElement("link");
    link.setAttribute("rel", rel);
    document.head.appendChild(link);
  }
  link.setAttribute("href", href);
}

function upsertJsonLd(schema) {
  const id = "route-jsonld";
  let script = document.getElementById(id);
  if (!schema) {
    script?.remove();
    return;
  }
  if (!script) {
    script = document.createElement("script");
    script.type = "application/ld+json";
    script.id = id;
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(schema);
}

function applySeo(view) {
  const config = SEO_BY_VIEW[view] || SEO_BY_VIEW.website;
  const canonical = `${SITE_URL}${config.path}`;
  document.title = config.title;
  upsertMeta("name", "description", config.description);
  upsertMeta("name", "robots", config.robots);
  upsertMeta("property", "og:title", config.title);
  upsertMeta("property", "og:description", config.description);
  upsertMeta("property", "og:type", "website");
  upsertMeta("property", "og:url", canonical);
  upsertMeta("property", "og:image", DEFAULT_IMAGE);
  upsertMeta("name", "twitter:card", "summary_large_image");
  upsertMeta("name", "twitter:title", config.title);
  upsertMeta("name", "twitter:description", config.description);
  upsertMeta("name", "twitter:image", DEFAULT_IMAGE);
  upsertLink("canonical", canonical);
  upsertJsonLd(config.schema);
}

export default function App() {
  const view = getViewFromPath(window.location.pathname);

  useEffect(() => {
    applySeo(view);
  }, [view]);

  if (view === "quiz") return <QuizFunnel />;
  if (view === "booking") return <BookingPage />;
  if (view === "schedule") return <SchedulePage />;
  if (view === "thankyou") return <ThankYouPage />;
  return <Website />;
}
