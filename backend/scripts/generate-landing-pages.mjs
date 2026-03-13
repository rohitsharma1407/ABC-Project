import dotenv from "dotenv";
import mongoose from "mongoose";
import { connectToMongo } from "../src/db/mongo.js";
import PageModel from "../src/models/page.model.js";

dotenv.config();

const EXAMS = [
  { key: "upsc", name: "UPSC" },
  { key: "ssc", name: "SSC" },
  { key: "railway", name: "Railway" },
  { key: "bank", name: "Bank" },
  { key: "neet", name: "NEET" },
];

const STATES = [
  { key: "up", name: "Uttar Pradesh" },
  { key: "bihar", name: "Bihar" },
  { key: "rajasthan", name: "Rajasthan" },
  { key: "madhya-pradesh", name: "Madhya Pradesh" },
  { key: "maharashtra", name: "Maharashtra" },
];

const CATEGORIES = [
  {
    key: "admit-card",
    name: "Admit Card",
    intentLabel: "download link, exam city and shift details",
  },
  {
    key: "result",
    name: "Result",
    intentLabel: "scorecard, merit list and cut-off updates",
  },
];

function toTitleCase(value = "") {
  return String(value)
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(" ");
}

function makeSlug(examKey, stateKey, categoryKey) {
  return `${examKey}-${stateKey}-${categoryKey}-2026`;
}

function addDays(baseDate, days) {
  const next = new Date(baseDate);
  next.setDate(next.getDate() + days);
  return next;
}

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function buildLandingConfig({ exam, state, category, year, sequence }) {
  const today = new Date();
  const expectedOffset = (sequence % 5) + 2;
  const releaseOffset = (sequence % 3) + 1;

  if (category.key === "result") {
    const primaryDate = addDays(today, expectedOffset);

    return {
      examKey: exam.key,
      examName: exam.name,
      stateKey: state.key,
      stateName: state.name,
      categoryKey: category.key,
      categoryName: category.name,
      year,
      statusType: "expected",
      statusLabel: "Result expected soon",
      statusNote: `Expected update window around ${primaryDate.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}.`,
      primaryDate,
      ctaLabel: "Track Result Updates",
      faqItems: [
        {
          question: `When is ${exam.name} ${state.name} Result ${year} expected?`,
          answer: `${exam.name} ${state.name} Result ${year} updates are usually published around the announced result window. This page tracks the latest official notice, expected date, and direct result link.`,
        },
        {
          question: `How can I check ${exam.name} ${state.name} Result ${year}?`,
          answer: `Open the official result portal, enter your registration details, and verify your scorecard, rank, and category-wise status. We add the direct steps and official link here as soon as they are available.`,
        },
        {
          question: `What details are required to download the result?`,
          answer: `Most result portals require registration number, date of birth, password, or roll number. Keep your application details ready before opening the official result page.`,
        },
        {
          question: `Does this page provide cut-off and merit list updates too?`,
          answer: `Yes. Along with the result link, this page is updated with cut-off, merit list, scorecard, and next-step instructions whenever the authority releases them.`,
        },
      ],
    };
  }

  return {
    examKey: exam.key,
    examName: exam.name,
    stateKey: state.key,
    stateName: state.name,
    categoryKey: category.key,
    categoryName: category.name,
    year,
    statusType: "released",
    statusLabel: "Admit card released",
    statusNote: `Admit card and exam city details were refreshed ${releaseOffset} day(s) ago.`,
    primaryDate: addDays(today, -releaseOffset),
    ctaLabel: "Open Admit Card Guide",
    faqItems: [
      {
        question: `Is ${exam.name} ${state.name} Admit Card ${year} released?`,
        answer: `This page tracks the latest ${exam.name} ${state.name} Admit Card ${year} status. Once the official link is available, we update the page with login steps, exam city details, and notice PDF information.`,
      },
      {
        question: `How do I download ${exam.name} ${state.name} Admit Card ${year}?`,
        answer: `Visit the official admit card portal, log in with your registration credentials, verify personal details, and download the admit card PDF for printing.`,
      },
      {
        question: `What should I check on the admit card?`,
        answer: `Verify your name, roll number, exam city, shift timing, reporting time, and photo/signature details before leaving for the exam centre.`,
      },
      {
        question: `Will this page be updated if exam city or shift details change?`,
        answer: `Yes. Any official correction, re-release, city intimation, or shift reschedule notice is added to this page as soon as it is published.`,
      },
    ],
  };
}

function createLandingContent({ examName, stateName, categoryName, year, landingConfig }) {
  const lowerCategory = categoryName.toLowerCase();
  const faqItems = Array.isArray(landingConfig?.faqItems) ? landingConfig.faqItems : [];
  const timelineLabel = landingConfig?.primaryDate ? formatDate(landingConfig.primaryDate) : "Official notice pending";
  const timelineHeading = landingConfig?.statusType === "released" ? "Latest Release Snapshot" : "Expected Timeline Snapshot";
  const faqMarkup = faqItems
    .map(
      (item) => `
    <h4>${item.question}</h4>
    <p>${item.answer}</p>`.trim(),
    )
    .join("\n\n");

  return `
    <h2>${examName} ${stateName} ${categoryName} ${year}</h2>
    <p>
      Get the latest verified ${examName} ${stateName} ${lowerCategory} update for ${year}. This page is updated regularly with official notices,
      important dates, step-by-step process, and direct links.
    </p>

    <h3>${timelineHeading}</h3>
    <ul>
      <li><strong>Status:</strong> ${landingConfig?.statusLabel || `Latest ${categoryName} update live`}</li>
      <li><strong>Primary timeline:</strong> ${timelineLabel}</li>
      <li><strong>What to do now:</strong> ${landingConfig?.ctaLabel || `Track ${categoryName} updates`}</li>
    </ul>

    <h3>Latest Update</h3>
    <ul>
      <li>Official status and timeline refreshed after every notification cycle.</li>
      <li>Important date tracker: release date, correction window, and final deadline.</li>
      <li>Quick links for candidate login, helpline, and official notice PDF.</li>
    </ul>

    <h3>How to Check</h3>
    <ol>
      <li>Visit official portal for ${examName} ${stateName}.</li>
      <li>Open the ${categoryName} section for ${year}.</li>
      <li>Use registration credentials to verify details.</li>
      <li>Download and keep a printed copy for future use.</li>
    </ol>

    <h3>Important Notes</h3>
    <ul>
      <li>Always cross-check your personal details before final submission or download.</li>
      <li>Keep registration number, DOB, and mobile OTP ready.</li>
      <li>Read official instructions carefully to avoid rejection.</li>
    </ul>

    <h3>FAQs</h3>
    ${faqMarkup}
  `.trim();
}

function buildLandingPages() {
  const year = 2026;
  const pages = [];
  let sequence = 0;

  for (const exam of EXAMS) {
    for (const state of STATES) {
      for (const category of CATEGORIES) {
        sequence += 1;
        const slug = makeSlug(exam.key, state.key, category.key);
        const examName = exam.name;
        const stateName = state.name;
        const categoryName = category.name;
        const title = `${examName} ${stateName} ${categoryName} ${year}`;
        const description = `Latest ${examName} ${stateName} ${categoryName} ${year} update: ${category.intentLabel}.`; 
        const landingConfig = buildLandingConfig({ exam, state, category, year, sequence });

        pages.push({
          title,
          slug,
          description,
          content: createLandingContent({ examName, stateName, categoryName, year, landingConfig }),
          pageType: "page",
          navLink: `/${slug}`,
          category: `${toTitleCase(exam.key)} ${toTitleCase(category.key)}`,
          author: "NEXTO Editorial Team",
          tags: [exam.key, state.key, category.key, `${year}`, "landing-page"],
          coverImage: "",
          status: "published",
          seoTitle: `${title} - Official Updates, Dates & Direct Link | NEXTO`,
          seoDescription: description,
          seoKeywords: `${examName} ${stateName} ${categoryName} ${year}, ${examName} ${categoryName} ${stateName}, ${examName} ${year} updates`,
          landingConfig,
          publishedAt: new Date(),
        });
      }
    }
  }

  return pages;
}

async function getNextPageId() {
  const last = await PageModel.findOne().sort({ id: -1 }).lean();
  return last?.id ? last.id + 1 : 1;
}

async function upsertLandingPages() {
  const pages = buildLandingPages();
  let nextId = await getNextPageId();
  let created = 0;
  let updated = 0;

  for (const payload of pages) {
    const existing = await PageModel.findOne({ slug: payload.slug }).lean();

    if (existing) {
      await PageModel.updateOne(
        { slug: payload.slug },
        {
          $set: {
            ...payload,
            id: existing.id,
            updatedAt: new Date(),
          },
        },
      );
      updated += 1;
      continue;
    }

    await PageModel.create({
      ...payload,
      id: nextId,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    nextId += 1;
    created += 1;
  }

  return {
    total: pages.length,
    created,
    updated,
  };
}

async function run() {
  try {
    await connectToMongo();
    const result = await upsertLandingPages();

    console.log("Landing pages generation completed.");
    console.log(`Total target pages: ${result.total}`);
    console.log(`Created: ${result.created}`);
    console.log(`Updated: ${result.updated}`);
  } catch (error) {
    console.error("Failed to generate landing pages:", error.message || error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

run();
