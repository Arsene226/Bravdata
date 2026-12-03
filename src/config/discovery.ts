/**
 * CLIENT DISCOVERY QUESTIONNAIRES — the words, the shape and the limits, in a module
 * that a React component and a server module can both import.
 *
 * WHY THIS FILE EXISTS SEPARATELY. `src/server/authz/discovery.ts` imports the Postgres
 * driver, so a route component that imported a label or a limit from it would drag the
 * driver into the browser bundle (measured elsewhere in this app: the build fails with
 * `"performance" is not exported by "__vite-browser-external"`). Everything the page and
 * the server must agree on lives here instead: the question types, the seeded template,
 * the validation rules and the notification email's words.
 *
 * NOTHING HERE NAMES A CLIENT. The Nanila Luxe questionnaire is DATA — one template row
 * seeded by `migrations/0051_client_discovery.sql` — and this module holds the same
 * object only so the seed, the verification suite and the type of a template agree. Each
 * seeded template is one row in `discovery_templates`; a template with no constant here is
 * a row written by a migration alone.
 *
 * THE 15 QUESTIONS AND THE WELCOME MESSAGE ARE THE OWNER'S OWN WORDS, quoted verbatim
 * from the request. They are not paraphrased here and must not be: the whole point of
 * the questionnaire is that the client reads what the owner wrote.
 */

/** The four question types the form renders. A fifth type is a change to the form too. */
export type DiscoveryQuestionType = "short_text" | "long_text" | "checkboxes" | "single_choice";

export interface DiscoveryQuestion {
  /** Stable within a template's copy: the answer key is this id, never the prompt. */
  id: string;
  prompt: string;
  type: DiscoveryQuestionType;
  /** Optional line under the prompt, for a question that needs a nudge. */
  help?: string;
  /** The closed list for `checkboxes` / `single_choice`. Absent for free text. */
  options?: string[];
  /** False/absent means the client may leave it blank — the form says so. */
  required?: boolean;
}

export interface DiscoverySection {
  id: string;
  title: string;
  questions: DiscoveryQuestion[];
}

/** A template as it is stored in `discovery_templates.sections` and copied per client. */
export interface DiscoveryTemplateSections {
  sections: DiscoverySection[];
}

/* ------------------------------------------------------------------ the four statuses */

/**
 * The four stages a questionnaire moves through, in order. `draft` and `sent` are OPEN
 * (the public form accepts a submit); `submitted` and `reviewed` are CLOSED (it does not,
 * and the page says so rather than pretending the link is broken).
 */
export const DISCOVERY_STATUSES = ["draft", "sent", "submitted", "reviewed"] as const;
export type DiscoveryStatus = (typeof DISCOVERY_STATUSES)[number];

export const DISCOVERY_STATUS_LABELS: Record<DiscoveryStatus, string> = {
  draft: "Draft",
  sent: "Sent",
  submitted: "Submitted",
  reviewed: "Reviewed",
};

/** True when the public form may still accept an answer for this status. */
export function isOpenStatus(status: string): boolean {
  return status === "draft" || status === "sent";
}

/* --------------------------------------------------------------------------- the limits */

/**
 * The longest one answer may be. Long enough for the paragraph a question like "what is
 * your brand's story" invites, short enough that a form post cannot be used to push a
 * novel (or a payload) into the database. A longer answer is REFUSED with the field
 * named, never silently cut: a trimmed answer would be words the client did not write.
 */
export const DISCOVERY_ANSWER_MAX = 6000;
export const DISCOVERY_NAME_MAX = 120;
export const DISCOVERY_BUSINESS_MAX = 160;
export const DISCOVERY_EMAIL_MAX = 254;
export const DISCOVERY_PHONE_MAX = 40;
export const DISCOVERY_NOTES_MAX = 4000;
export const DISCOVERY_TEMPLATE_NAME_MAX = 120;

/** How many questions one template may hold, so a copy cannot grow without bound. */
export const DISCOVERY_MAX_QUESTIONS = 60;
export const DISCOVERY_MAX_SECTIONS = 12;

/**
 * The STRICT counter one link has per window, counted on the token (not the network). Only a
 * STORED submission and a honeypot (spam) hit spend it — a real client mistyping an address or
 * missing a required answer does not, because five typos must never lock a real client out.
 */
export const DISCOVERY_SUBMIT_LIMIT = 5;

/**
 * The LENIENT counter: ordinary invalid attempts (a missing name, a malformed address, an answer
 * to a question this form never asked). The ceiling is far above anything a person filling the
 * form in by hand reaches in an hour, and far below what a script needs to be worth stopping.
 */
export const DISCOVERY_ATTEMPT_LIMIT = 40;

export const DISCOVERY_SUBMIT_WINDOW_MINUTES = 60;

/**
 * The hidden field a real visitor never fills. Named like a field, not like a trap — and it is the
 * SAME field name `HoneypotField` in `src/components/forms/fields.tsx` already posts, so there is
 * one honeypot in this app rather than two.
 */
export const DISCOVERY_HONEYPOT_FIELD = "company_fax";

/* ------------------------------------------------------------------------- the welcome */

/** The owner's welcome message, verbatim. Every questionnaire stores its own copy. */
export const DISCOVERY_WELCOME =
  "Thank you for sharing your vision with BravData. This questionnaire will help us understand your business, your customers, and your goals so we can recommend the best digital strategy for your growth.";

/* ------------------------------------------------------------------ the first template */

/**
 * "Nanila Luxe — Brand Vision & Website Discovery" — the owner's 15 questions in the
 * owner's five sections, verbatim. `migrations/0051_client_discovery.sql` seeds this
 * exact object; `scripts/verify-discovery.ts` reads the seeded row back and compares it
 * to this constant, so the two cannot drift apart without a failing gate.
 */
export const NANILA_LUXE_TEMPLATE_NAME = "Nanila Luxe — Brand Vision & Website Discovery";

export const NANILA_LUXE_TEMPLATE_DESCRIPTION =
  "Brand vision, customers and products, the website experience, operations, and goals for a luxury hair brand's new site.";

export const NANILA_LUXE_SECTIONS: DiscoverySection[] = [
  {
    id: "brand",
    title: "Section A: Brand & Vision",
    questions: [
      {
        id: "q1",
        prompt: "What inspired you to start Nanila Luxe, and what is your brand's story?",
        type: "long_text",
      },
      {
        id: "q2",
        prompt: "What makes Nanila Luxe different from competing luxury hair brands?",
        type: "long_text",
      },
      {
        id: "q3",
        prompt: "Where do you envision your business in the next three years?",
        type: "long_text",
      },
      {
        id: "q4",
        prompt: "What three words should describe how customers feel about your brand?",
        type: "short_text",
      },
    ],
  },
  {
    id: "customers",
    title: "Section B: Customers & Products",
    questions: [
      { id: "q5", prompt: "Who is your ideal customer?", type: "long_text" },
      {
        id: "q6",
        prompt:
          "What questions, concerns, or challenges do customers have before purchasing your products?",
        type: "long_text",
      },
      {
        id: "q7",
        prompt: "What products do you currently sell, and what are your main price ranges?",
        type: "long_text",
      },
      {
        id: "q8",
        prompt:
          "What makes your products special, and what quality information should customers know?",
        type: "long_text",
      },
    ],
  },
  {
    id: "website",
    title: "Section C: Website & Customer Experience",
    questions: [
      {
        id: "q9",
        prompt: "What do you like and dislike about your current website?",
        type: "long_text",
      },
      {
        id: "q10",
        prompt:
          "When someone visits your new website, what should they immediately see, understand, and feel?",
        type: "long_text",
      },
      {
        id: "q11",
        prompt: "Which website features are most important?",
        type: "checkboxes",
        help: "Tick every one that matters to you.",
        options: [
          "online shopping",
          "customer reviews",
          "product videos",
          "order tracking",
          "customer accounts",
          "WhatsApp/chat support",
          "blog",
          "email signup",
          "other",
        ],
      },
      {
        id: "q12",
        prompt: "Are there any websites you admire? Share links and explain what you like about them.",
        type: "long_text",
      },
    ],
  },
  {
    id: "operations",
    title: "Section D: Operations & Resources",
    questions: [
      {
        id: "q13",
        prompt:
          "How do you currently handle orders, payments, shipping, returns, inventory, and customer support? What needs improvement?",
        type: "long_text",
      },
      {
        id: "q14",
        prompt:
          "Do you have a logo, brand colors, product photographs, videos, descriptions, and approved pricing ready for the new website?",
        type: "long_text",
      },
    ],
  },
  {
    id: "goals",
    title: "Section E: Goals & Next Steps",
    questions: [
      {
        id: "q15",
        prompt:
          "What are your top priorities, desired launch timeline, comfortable website investment range, and definition of success for this project?",
        type: "long_text",
      },
    ],
  },
];

/* ---------------------------------------------------------------- the second template */

/**
 * "Shopify Store Discovery" — the owner's requested scope for a Shopify store build, quoted
 * verbatim from `/home/team/shared/discovery/shopify-store-discovery-template.md`: eleven
 * sections and 35 questions, no wording added or reworded. `migrations/0052_seed_shopify_store_discovery.sql`
 * seeds this exact object, and `scripts/verify-discovery.ts` reads the seeded row back and
 * compares it to this constant, so the two cannot drift apart without a failing gate.
 *
 * It shares `DISCOVERY_WELCOME` with the first template: the spec carries no welcome message of
 * its own, and the owner's paragraph names no client.
 */
export const SHOPIFY_STORE_DISCOVERY_TEMPLATE_NAME = "Shopify Store Discovery";

export const SHOPIFY_STORE_DISCOVERY_TEMPLATE_DESCRIPTION =
  "Business, catalogue, branding, domain, payments, shipping and tax, apps, content, existing store, launch timing and access for a new Shopify store build.";

export const SHOPIFY_STORE_DISCOVERY_SECTIONS: DiscoverySection[] = [
  {
    id: "business",
    title: "Section A: Business & Goals",
    questions: [
      { id: "q1", prompt: "What does your business sell, and who buys it?", type: "long_text" },
      { id: "q2", prompt: "How do customers buy from you today?", type: "checkboxes", options: ["In person", "By phone or text", "Instagram or Facebook messages", "A marketplace (Etsy, Amazon, Facebook Shop)", "An existing website", "Other"] },
      { id: "q3", prompt: "What should the new store do for you in its first six months?", type: "long_text" },
    ],
  },
  {
    id: "products",
    title: "Section B: Products & Catalogue",
    questions: [
      { id: "q4", prompt: "Roughly how many products will the store launch with?", type: "single_choice", options: ["1–10", "11–50", "51–200", "More than 200"] },
      { id: "q5", prompt: "Do customers choose options on a product, such as size, colour or length?", type: "single_choice", options: ["No", "Yes, on a few products", "Yes, on most products"] },
      { id: "q6", prompt: "How do you handle stock?", type: "checkboxes", options: ["We track quantities", "Some items are made to order", "Some items are drop-shipped", "Not sure yet"] },
      { id: "q7", prompt: "Where does your product information live today — a spreadsheet, an export from another platform, or only in your head?", type: "long_text" },
    ],
  },
  {
    id: "branding",
    title: "Section C: Branding & Design",
    questions: [
      { id: "q8", prompt: "Do you have a logo and brand colours? Where are those files?", type: "long_text" },
      { id: "q9", prompt: "Which stores or websites do you like the look of, and what do you like about them?", type: "long_text" },
      { id: "q10", prompt: "In three words, how should the store feel to a first-time visitor?", type: "short_text" },
    ],
  },
  {
    id: "domain",
    title: "Section D: Domain & Email",
    questions: [
      { id: "q11", prompt: "Do you already own a domain name?", type: "single_choice", options: ["Yes, and a site is live on it", "Yes, but nothing is on it yet", "No", "Not sure"] },
      { id: "q12", prompt: "If you own one, what is the domain, and where is it registered?", type: "short_text", help: "Leave this blank if you do not own one yet." },
      { id: "q13", prompt: "What email address do you use for the business today?", type: "single_choice", options: ["One on my domain", "A free one (Gmail, iCloud, Yahoo)", "Both", "Not sure"] },
    ],
  },
  {
    id: "payments",
    title: "Section E: Payments",
    questions: [
      { id: "q14", prompt: "How should customers be able to pay?", type: "checkboxes", options: ["Card", "Apple Pay / Google Pay", "PayPal", "Bank transfer", "Cash on delivery", "Other"] },
      { id: "q15", prompt: "Which payment accounts do you already have, and are they verified?", type: "checkboxes", options: ["Stripe", "PayPal", "Square", "None yet", "Not sure"] },
      { id: "q16", prompt: "Will you take deposits or pre-orders?", type: "single_choice", options: ["No", "Deposits", "Pre-orders", "Not sure yet"] },
    ],
  },
  {
    id: "shipping",
    title: "Section F: Shipping & Tax",
    questions: [
      { id: "q17", prompt: "Where will you ship to?", type: "checkboxes", options: ["San Antonio / local only", "Texas", "United States", "Canada", "Internationally", "Other"] },
      { id: "q18", prompt: "How do you want to charge for shipping?", type: "checkboxes", options: ["Flat rate", "Free over a set amount", "Calculated by weight or order value", "Local pickup", "Local delivery", "Not decided yet"] },
      { id: "q19", prompt: "Do you know the packaged weight and size of your products?", type: "single_choice", options: ["Yes, for all of them", "For some", "No"] },
      { id: "q20", prompt: "Do you collect sales tax today, and in which states are you registered to do so?", type: "long_text", help: "If you are not sure, say so — we will not guess at your tax position for you." },
    ],
  },
  {
    id: "apps",
    title: "Section G: Apps & Integrations",
    questions: [
      { id: "q21", prompt: "Which tools do you already use that the store should connect to?", type: "checkboxes", options: ["Instagram or Facebook shopping", "Google Analytics", "Email marketing (Klaviyo, Mailchimp)", "Accounting (QuickBooks, Xero)", "A point-of-sale system", "WhatsApp or SMS", "None yet"] },
      { id: "q22", prompt: "Which of these do you want at launch?", type: "checkboxes", options: ["Product reviews", "Subscriptions or recurring orders", "Loyalty or rewards", "None of these at launch"] },
      { id: "q23", prompt: "Where do you sell today besides your own store, if anywhere?", type: "checkboxes", options: ["Instagram", "Facebook", "TikTok", "A marketplace (Etsy, Amazon)", "Nowhere else"] },
    ],
  },
  {
    id: "content",
    title: "Section H: Content & Assets",
    questions: [
      { id: "q24", prompt: "Do you have product photos ready?", type: "single_choice", options: ["Yes, professionally shot", "Yes, taken on a phone", "Some, but not all", "No"] },
      { id: "q25", prompt: "Do you have product descriptions written?", type: "single_choice", options: ["Yes, for everything", "For some products", "No — we need them written"] },
      { id: "q26", prompt: "Which pages will the store need besides the products?", type: "checkboxes", options: ["About", "Contact", "Shipping policy", "Returns and refunds", "FAQ", "Blog", "Privacy and terms"] },
    ],
  },
  {
    id: "migration",
    title: "Section I: Existing Store & Migration",
    questions: [
      { id: "q27", prompt: "Have you had an online store before?", type: "single_choice", options: ["No, this is the first", "Yes, and it is still live", "Yes, but it is closed"] },
      { id: "q28", prompt: "If you have one, what is its address, and what works or does not work about it?", type: "long_text", help: "Leave this blank if you have not had a store." },
      { id: "q29", prompt: "What would need to move from an old store to the new one?", type: "checkboxes", options: ["Products", "Customer accounts", "Order history", "Reviews", "Nothing — starting fresh"] },
    ],
  },
  {
    id: "timing",
    title: "Section J: Launch Timing",
    questions: [
      { id: "q30", prompt: "When would you like the store live?", type: "single_choice", options: ["Within 2 weeks", "In 2–4 weeks", "In 1–3 months", "No fixed date yet"] },
      { id: "q31", prompt: "Is there a date you must be live by — a launch, a season, a market?", type: "short_text", help: "If there is no date, say so." },
      { id: "q32", prompt: "Who makes the final call on design and copy?", type: "short_text" },
    ],
  },
  {
    id: "access",
    title: "Section K: Access & Ownership",
    questions: [
      { id: "q33", prompt: "Who will own the Shopify account, and who else needs access?", type: "long_text" },
      { id: "q34", prompt: "Who pays for the Shopify subscription and any paid apps?", type: "single_choice", options: ["We pay Shopify directly", "Include it in the quote", "Not sure yet"] },
      { id: "q35", prompt: "Which accounts already exist that we would need to work in — domain registrar, payment account, social accounts?", type: "long_text", help: "Tell us which accounts exist. Never send a password here or in a message: we send a secure invitation instead." },
    ],
  },
];

/* ----------------------------------------------------------------------- pure helpers */

function text(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

/** Every question in a copy, in reading order. */
export function allQuestions(sections: readonly DiscoverySection[]): DiscoveryQuestion[] {
  return sections.flatMap((section) => section.questions);
}

export function countQuestions(sections: readonly DiscoverySection[]): number {
  return allQuestions(sections).length;
}

const QUESTION_TYPES: readonly string[] = ["short_text", "long_text", "checkboxes", "single_choice"];

/**
 * Read a stored or posted copy of a template's sections, or refuse it.
 *
 * This is the ONE shape check for a questionnaire's questions: the migration's seed, an
 * admin edit and a public submit all pass through it, so a copy that reaches the database
 * always has ids, prompts, a known type and — for a choice question — its own option list.
 * Anything else returns null rather than a partly-valid copy.
 */
export function normalizeSections(input: unknown): DiscoverySection[] | null {
  if (!Array.isArray(input)) return null;
  if (input.length === 0 || input.length > DISCOVERY_MAX_SECTIONS) return null;
  const seen = new Set<string>();
  const sections: DiscoverySection[] = [];
  let total = 0;
  for (const rawSection of input) {
    const section = rawSection as Partial<DiscoverySection> | null;
    if (!section || typeof section !== "object") return null;
    const id = text(section.id, 40);
    const title = text(section.title, 160);
    if (id === "" || title === "") return null;
    if (!Array.isArray(section.questions) || section.questions.length === 0) return null;
    const questions: DiscoveryQuestion[] = [];
    for (const rawQuestion of section.questions) {
      const question = rawQuestion as Partial<DiscoveryQuestion> | null;
      if (!question || typeof question !== "object") return null;
      const qid = text(question.id, 40);
      const prompt = text(question.prompt, 400);
      const type = text(question.type, 20);
      if (qid === "" || prompt === "" || !QUESTION_TYPES.includes(type)) return null;
      if (seen.has(qid)) return null;
      seen.add(qid);
      total += 1;
      if (total > DISCOVERY_MAX_QUESTIONS) return null;
      const shaped: DiscoveryQuestion = {
        id: qid,
        prompt,
        type: type as DiscoveryQuestionType,
      };
      const help = text(question.help, 240);
      if (help !== "") shaped.help = help;
      if (type === "checkboxes" || type === "single_choice") {
        const options = Array.isArray(question.options)
          ? question.options.map((option) => text(option, 120)).filter((option) => option !== "")
          : [];
        if (options.length === 0 || options.length > 40) return null;
        shaped.options = options;
      }
      if (question.required === true) shaped.required = true;
      questions.push(shaped);
    }
    sections.push({ id, title, questions });
  }
  return sections;
}

/** The identity fields the form collects at the top. */
export interface DiscoveryIdentity {
  fullName: string;
  businessName: string;
  email: string;
  phone: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface IdentityCheck {
  ok: boolean;
  value: DiscoveryIdentity;
  errors: Record<string, string>;
}

/**
 * The three required fields, checked on the server. A missing name, business or address
 * is a refusal with the field named — never a stored row with a blank where a name goes.
 */
export function validateIdentity(raw: Partial<DiscoveryIdentity> | null | undefined): IdentityCheck {
  const fullName = text(raw?.fullName, DISCOVERY_NAME_MAX);
  const businessName = text(raw?.businessName, DISCOVERY_BUSINESS_MAX);
  const email = text(raw?.email, DISCOVERY_EMAIL_MAX).toLowerCase();
  const phone = text(raw?.phone, DISCOVERY_PHONE_MAX);
  const errors: Record<string, string> = {};
  if (fullName === "") errors.fullName = "Your full name is needed.";
  if (businessName === "") errors.businessName = "Your business name is needed.";
  if (email === "") errors.email = "An email address is needed.";
  else if (!EMAIL_RE.test(email)) errors.email = "That email address does not look complete.";
  return { ok: Object.keys(errors).length === 0, value: { fullName, businessName, email, phone }, errors };
}

/** One stored answer: free text, or the ticked options of a choice question. */
export type DiscoveryAnswer = string | string[];

export interface AnswersCheck {
  ok: boolean;
  value: Record<string, DiscoveryAnswer>;
  errors: Record<string, string>;
}

/**
 * Check a submitted answer set against the questionnaire's OWN copy of its questions.
 *
 * The rules, all server-side:
 *   - an answer to a question this questionnaire does not ask is refused (a client cannot
 *     smuggle a column in);
 *   - a checkbox/single-choice answer must come from THAT question's own option list —
 *     anything else is refused, so a stored tick is always one of the options offered;
 *   - free text is length-checked, never silently cut;
 *   - a required question left blank is refused, and every other question may be blank
 *     (the form tells the client so).
 */
export function validateAnswers(
  sections: readonly DiscoverySection[],
  raw: Record<string, unknown> | null | undefined,
): AnswersCheck {
  const questions = allQuestions(sections);
  const byId = new Map(questions.map((question) => [question.id, question]));
  const errors: Record<string, string> = {};
  const value: Record<string, DiscoveryAnswer> = {};
  const posted = raw && typeof raw === "object" ? raw : {};
  for (const key of Object.keys(posted)) {
    if (!byId.has(key)) errors[key] = "This questionnaire does not ask that question.";
  }
  for (const question of questions) {
    const answer = (posted as Record<string, unknown>)[question.id];
    if (question.type === "checkboxes") {
      const options = question.options ?? [];
      const picked = Array.isArray(answer)
        ? answer.map((item) => (typeof item === "string" ? item.trim() : ""))
        : typeof answer === "string" && answer !== ""
          ? [answer.trim()]
          : [];
      const clean: string[] = [];
      for (const item of picked) {
        if (item === "") continue;
        if (!options.includes(item)) {
          errors[question.id] = `"${item.slice(0, 80)}" is not one of the options for this question.`;
          continue;
        }
        if (!clean.includes(item)) clean.push(item);
      }
      if (clean.length > 0) value[question.id] = clean;
      if (question.required === true && clean.length === 0) {
        errors[question.id] = "Please tick at least one option.";
      }
      continue;
    }
    if (question.type === "single_choice") {
      const options = question.options ?? [];
      const picked = typeof answer === "string" ? answer.trim() : "";
      if (picked !== "") {
        if (!options.includes(picked)) {
          errors[question.id] = `"${picked.slice(0, 80)}" is not one of the options for this question.`;
        } else {
          value[question.id] = picked;
        }
      } else if (question.required === true) {
        errors[question.id] = "Please choose one option.";
      }
      continue;
    }
    const textAnswer = typeof answer === "string" ? answer : "";
    if (textAnswer.length > DISCOVERY_ANSWER_MAX) {
      errors[question.id] =
        `That answer is longer than this form accepts (${String(DISCOVERY_ANSWER_MAX)} characters).`;
      continue;
    }
    const trimmed = textAnswer.trim();
    if (trimmed !== "") value[question.id] = trimmed;
    else if (question.required === true) errors[question.id] = "This question needs an answer.";
  }
  return { ok: Object.keys(errors).length === 0, value, errors };
}

/* ------------------------------------------------------------------------- CSV export */

function csvCell(value: string): string {
  const needsQuotes = /[",\n\r]/.test(value);
  const escaped = value.replace(/"/g, '""');
  return needsQuotes ? `"${escaped}"` : escaped;
}

export interface CsvRowInput {
  id: string;
  clientName: string;
  businessName: string;
  email: string;
  phone: string;
  status: string;
  submittedAt: string | null;
  reviewedAt: string | null;
  reviewedBy: string | null;
  internalNotes: string;
  sections: readonly DiscoverySection[];
  answers: Record<string, DiscoveryAnswer>;
}

/**
 * ONE row: the questionnaire's own fields, then one column per question in reading order.
 * A blank cell is a question the client left empty — an absence, never a zero or a guess.
 * The header names each question's SECTION and prompt, so a spreadsheet opened months
 * later still says what the column asked.
 */
export function discoveryCsv(row: CsvRowInput): string {
  const questions = allQuestions(row.sections);
  const headers = [
    "Questionnaire id",
    "Client name",
    "Business name",
    "Email",
    "Phone",
    "Status",
    "Submitted at (UTC)",
    "Reviewed at (UTC)",
    "Reviewed by",
    ...questions.map((question) => `${sectionTitleFor(row.sections, question.id)} — ${question.prompt}`),
    "Internal notes",
  ];
  const values = [
    row.id,
    row.clientName,
    row.businessName,
    row.email,
    row.phone,
    row.status,
    row.submittedAt ?? "",
    row.reviewedAt ?? "",
    row.reviewedBy ?? "",
    ...questions.map((question) => {
      const answer = row.answers[question.id];
      if (Array.isArray(answer)) return answer.join("; ");
      return typeof answer === "string" ? answer : "";
    }),
    row.internalNotes,
  ];
  return `${headers.map(csvCell).join(",")}\r\n${values.map(csvCell).join(",")}\r\n`;
}

function sectionTitleFor(sections: readonly DiscoverySection[], questionId: string): string {
  for (const section of sections) {
    if (section.questions.some((question) => question.id === questionId)) return section.title;
  }
  return "Question";
}

/* ------------------------------------------------------------- the staff notification */

/**
 * WHAT THE STAFF EMAIL SAYS, AND WHAT IT MUST NEVER SAY.
 *
 * It names the business, the client, when it arrived and where to read it — and nothing
 * else. NO ANSWER TRAVELS IN THIS EMAIL: answers are the client's own words about their
 * business, and an email is a copy of a record we do not control once it is sent. The
 * link goes into the admin app, behind the staff sign-in, which is where the answers are
 * read. `scripts/verify-discovery.ts` asserts that no answer text appears in this body.
 */
export function discoverySubmittedEmail(input: {
  businessName: string;
  clientName: string;
  submittedAt: string;
  adminUrl: string;
}): { subject: string; html: string } {
  const subject = `Discovery questionnaire submitted — ${input.businessName}`;
  const html = [
    `<p>A client discovery questionnaire has been submitted.</p>`,
    `<ul>`,
    `<li><strong>Business:</strong> ${escapeHtml(input.businessName)}</li>`,
    `<li><strong>Client:</strong> ${escapeHtml(input.clientName)}</li>`,
    `<li><strong>Submitted:</strong> ${escapeHtml(input.submittedAt)} (UTC)</li>`,
    `</ul>`,
    `<p><a href="${escapeHtml(input.adminUrl)}">Open it in the admin</a></p>`,
    `<p>The answers are not in this email on purpose. Sign in to read them.</p>`,
  ].join("\n");
  return { subject, html };
}

/**
 * WHAT THE THANK-YOU PAGE MAY SAY ABOUT THE STAFF NOTIFICATION.
 *
 * The sentence is built from the outcome the SERVER returned, never from an assumption. `sent` is
 * the only outcome in which Bird ACCEPTED the message, so it is the only one that may say the team
 * was notified. A `skipped` or `failed` notification still means the answers were saved — so the
 * page says exactly that and claims nothing about an email.
 */
export function discoveryConfirmationText(input: {
  businessName: string;
  submittedAt: string;
  notifyStatus: string | null | undefined;
}): string {
  const day = input.submittedAt.slice(0, 10);
  const saved = `Your answers for ${input.businessName} were saved on ${day}.`;
  if (input.notifyStatus === "sent") {
    return `${saved} The BravData team has been notified and will read them before your next conversation.`;
  }
  return `${saved} The BravData team will see them before your next conversation.`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
