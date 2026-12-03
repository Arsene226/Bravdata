#!/usr/bin/env bun
/**
 * End-to-end check for Client Discovery questionnaires:  bun run verify:discovery
 *
 * WHAT IT PROVES, AND HOW
 * -----------------------
 * It runs against the database in `DATABASE_URL` (point it at a scratch Postgres — this suite
 * creates and then deletes its own organizations), applies the migrations, and then:
 *
 *   A. THE SEEDED TEMPLATE. The template row migration 0051 seeds is read back and compared to
 *      `NANILA_LUXE_SECTIONS` / `DISCOVERY_WELCOME` in src/config/discovery.ts: five sections, the
 *      owner's fifteen questions in the owner's words, and the owner's welcome paragraph. An edit to
 *      one without the other fails here.
 *   B. THE TOKEN. Two questionnaires get different tokens; each is 43 base64url characters that
 *      decode to 32 bytes; neither is the row's id and neither contains it. A junk token opens
 *      nothing.
 *   C. ADMIN-ONLY. A client-role actor is refused (AuthorizationError, 403, one generic sentence) on
 *      the list, the detail read and the CSV; an unsigned actor is refused too; a `staff_analyst`
 *      may read and may NOT create or change.
 *   D. CROSS-TENANT. A staff account in another organization sees an empty list, gets null for the
 *      detail read and null for the CSV of a questionnaire it does not own.
 *   E. SERVER VALIDATION. A missing name, a malformed address, an answer to a question this
 *      questionnaire does not ask, an option that is not in that question's own list, and an
 *      over-long answer are each refused with the field named, and NO response row is written.
 *      Those five are ORDINARY mistakes: they spend the LENIENT counter and leave the STRICT one
 *      at zero, so five typos cannot lock a real client out.
 *   F. THE HAPPY PATH. A valid submission stores the answers, flips the status to `submitted` with
 *      a submission instant, and records the notification outcome honestly (with no provider key it
 *      is `skipped`, never `sent`).
 *   G. DUPLICATE SUBMIT. A second submit is refused as already submitted and there is still exactly
 *      one response row.
 *   H. SPAM. A filled honeypot is refused and writes nothing.
 *   N. THE TWO COUNTERS (runs after H, before I). The STRICT counter (`discovery-submit`) is spent
 *      only by a stored submission and a honeypot hit, and its hourly ceiling still throttles a
 *      link hammered by automated posts. The LENIENT counter (`discovery-attempt`) takes ordinary
 *      invalid attempts up to DISCOVERY_ATTEMPT_LIMIT (40) an hour and is what a client correcting
 *      their own typos spends — and its message says so, instead of claiming the link "has been
 *      submitted several times". One real submission per link is still enforced (section G).
 *   I. THE EMAIL. The staff notification built for that submission names the business and links to
 *      the admin, and carries NO answer: a marker planted in one answer appears in
 *      `discovery_responses` and in no text column of the questionnaire row.
 *   J. THE PUBLIC READ. The token read returns the business name, the welcome message and the
 *      questions — and no answer, no email address, no phone number, no id. After a submit it is
 *      closed (and still shows no answers).
 *   K. THE CSV. One header row plus one data row, the answers in it, the internal note in it.
 *   L. THE STATUSES. draft → sent; submitted → reviewed with the reviewer recorded; the illegal
 *      moves are refused; a submitted questionnaire's questions cannot be edited.
 *   P. THE THANK-YOU SENTENCE. The submission carries the notification outcome the provider gave,
 *      the endpoint returns it, and the page prints "the team has been notified" ONLY when that
 *      outcome is `sent`; a skipped or failed notification says the answers were saved and the team
 *      will see them. The admin detail prints the same recorded outcome.
 *   M. OVER HTTP, on the built app handler (run `bun run build` first): GET /q/<token> is 200 and
 *      shows the welcome message and the business name with no sign-in; GET /q/<unknown> is a real
 *      404; GET /app/admin/discovery unsigned is a redirect to sign-in, not the page; GET
 *      /api/q/<token> is 405 with `Allow: POST`; a POST with junk is 400 JSON and stores nothing.
 *
 * WHAT IT NEVER DOES: it never sends an email (it clears the provider key first, so the best-effort
 * send is skipped and cannot reach a real mailbox), never targets the published site, and never
 * touches a deployed database — it refuses a host that looks deployed (timescale/neon) and cleans up
 * the rows it wrote.
 */
import { createHash } from "node:crypto";
import handler from "../dist/server/server.js";
import { runMigrations } from "./migrate";
import { databaseUrl, driverKindFor, sql } from "../src/db";
import {
  DISCOVERY_ATTEMPT_LIMIT,
  DISCOVERY_SUBMIT_LIMIT,
  DISCOVERY_WELCOME,
  NANILA_LUXE_SECTIONS,
  NANILA_LUXE_TEMPLATE_NAME,
  SHOPIFY_STORE_DISCOVERY_SECTIONS,
  SHOPIFY_STORE_DISCOVERY_TEMPLATE_DESCRIPTION,
  SHOPIFY_STORE_DISCOVERY_TEMPLATE_NAME,
  allQuestions,
  countQuestions,
  discoveryConfirmationText,
  discoverySubmittedEmail,
} from "../src/config/discovery";
import {
  createQuestionnaireAs,
  emailLinkToClientAs,
  getQuestionnaireAs,
  getTemplateByName,
  listQuestionnairesAs,
  listTemplatesAs,
  loadCsvAs,
  loadPublicQuestionnaire,
  markReviewedAs,
  markSentAs,
  submitPublicQuestionnaire,
  updateQuestionnaireAs,
} from "../src/server/authz/discovery";
import { AuthorizationError } from "../src/server/authz/decide";
import type { Actor, MembershipSummary } from "../src/server/authz/types";

/* ------------------------------------------------------------------ environment guards */

const DB_URL = databaseUrl() ?? "";
if (/timescale|neon|tsdb\.cloud/i.test(DB_URL)) {
  console.error(
    "verify:discovery — refusing a deployed database. Point DATABASE_URL at a scratch Postgres.",
  );
  process.exit(1);
}

/**
 * NO REAL EMAIL MAY LEAVE THIS MACHINE. The best-effort send reads the provider key at call time;
 * clearing it here means `sendReportEmail` returns `skipped` before it builds a client, so the
 * suite exercises the real code path with no request made.
 */
process.env.BIRD_API_KEY = "";
process.env.BIRD_BASE_URL = "";

const PORT = Number(process.env.DISCOVERY_VERIFY_PORT ?? "3997");
if (PORT === 3000) {
  console.error("verify:discovery: refusing port 3000 — that is the site the platform serves");
  process.exit(1);
}
const BASE = `http://127.0.0.1:${String(PORT)}`;

/* ----------------------------------------------------------------------------- the harness */

let passed = 0;
const failures: string[] = [];

function check(name: string, ok: boolean, detail = ""): void {
  if (ok) {
    passed += 1;
    return;
  }
  failures.push(detail === "" ? name : `${name} — ${detail}`);
}

function section(title: string): void {
  console.log(`\n${title}`);
}

/* ------------------------------------------------------------------------- the actor fixtures */

function membership(organizationId: string, roleKey: string, roleKind: "staff" | "client"): MembershipSummary {
  return {
    membershipId: `fixture-${organizationId.slice(0, 8)}`,
    organizationId,
    organizationSlug: "fixture",
    organizationName: "Fixture",
    organizationKind: roleKind,
    organizationIsDemo: false,
    roleKey,
    roleLabel: roleKey,
    roleKind,
    isOwnerRole: roleKey === "staff_owner" || roleKey === "client_owner",
    locationScope: "all",
    locationIds: [],
    rolePermissions: [],
    grantedPermissions: [],
    deniedPermissions: [],
    ignoredGrants: [],
    permissions: [],
  };
}

function actorFor(organizationId: string, roleKey: string, roleKind: "staff" | "client"): Actor {
  return {
    kind: "user",
    usable: true,
    reason: "allowed",
    detail: "fixture",
    userId: "11111111-1111-1111-1111-111111111111",
    clerkUserId: "user_fixture",
    email: `${roleKey}@example.com`,
    status: "active",
    canHoldStaffRole: roleKind === "staff",
    sessionBinding: "clerk-linked",
    memberships: [membership(organizationId, roleKey, roleKind)],
    impersonatedBy: null,
    resolvedAt: Date.now(),
  };
}

const UNSIGNED: Actor = {
  kind: "anonymous",
  usable: false,
  reason: "no_session",
  detail: "no session was presented",
  userId: null,
  clerkUserId: null,
  email: null,
  status: null,
  canHoldStaffRole: false,
  sessionBinding: "none",
  memberships: [],
  impersonatedBy: null,
  resolvedAt: Date.now(),
};

/* ------------------------------------------------------------------------------ the fixtures */

const RUN = Date.now().toString(36);
const ORG_A = `test-discovery-a-${RUN}`;
const ORG_B = `test-discovery-b-${RUN}`;

async function makeOrganization(slug: string): Promise<string> {
  const rows = await sql().query(
    `insert into organizations (slug, name, kind, status)
     values ($1, $2, 'staff', 'active')
     on conflict (slug) do update set name = excluded.name
     returning id`,
    [slug, `TEST — Discovery fixture ${slug}`],
  );
  return String(rows[0]?.id ?? "");
}

async function cleanup(): Promise<void> {
  // The cascade on organizations removes every questionnaire and response this suite wrote.
  await sql().query(`delete from organizations where slug = any($1::text[])`, [[ORG_A, ORG_B]]);
  await sql().query(`delete from rate_limits where bucket = any($1::text[])`, [
    [STRICT_BUCKET, ATTEMPT_BUCKET],
  ]);
}

/** A stable, key-sorted JSON string, so a deep comparison does not depend on key order. */
function canonical(value: unknown): string {
  const walk = (input: unknown): unknown => {
    if (Array.isArray(input)) return input.map(walk);
    if (input && typeof input === "object") {
      const entries = Object.entries(input as Record<string, unknown>).sort(([a], [b]) => (a < b ? -1 : 1));
      return Object.fromEntries(entries.map(([key, item]) => [key, walk(item)]));
    }
    return input;
  };
  return JSON.stringify(walk(value));
}

const SECRET_ANSWER = "MARKER-ANSWER-9f2c-only-in-the-response-row";
const IDENTITY = {
  fullName: "TEST — Nanila Client",
  /* The admin create call names the client `clientName`; the public submit names it `fullName`.
     One fixture object serves both, and neither path reads the other's key. */
  clientName: "TEST — Nanila Client",
  businessName: "TEST — Nanila Luxe",
  email: "test-discovery@example.com",
  phone: "+12105550100",
};

/** The two counter buckets the submit throttle keeps, one strict and one lenient. */
const STRICT_BUCKET = "discovery-submit";
const ATTEMPT_BUCKET = "discovery-attempt";

/** What one of a token's counters has spent in its current window (0 when nothing was spent). */
async function spent(bucket: string, token: string): Promise<number> {
  const key = createHash("sha256").update(token).digest("hex").slice(0, 32);
  const rows = await sql().query(
    `select count from rate_limits where bucket = $1 and key = $2 order by window_start desc limit 1`,
    [bucket, key],
  );
  return Number(rows[0]?.count ?? 0);
}

async function responseCount(questionnaireId: string): Promise<number> {
  const rows = await sql().query(
    `select count(*)::int as n from discovery_responses where questionnaire_id = $1`,
    [questionnaireId],
  );
  return Number(rows[0]?.n ?? 0);
}

async function main(): Promise<void> {
  console.log(`verify:discovery — driver ${driverKindFor(DB_URL)}`);
  await runMigrations();
  await cleanup();

  const orgA = await makeOrganization(ORG_A);
  const orgB = await makeOrganization(ORG_B);
  const staffA = actorFor(orgA, "staff_owner", "staff");
  const analyst = actorFor(orgA, "staff_analyst", "staff");
  const staffB = actorFor(orgB, "staff_owner", "staff");
  const clientRole = actorFor(orgA, "client_owner", "client");

  /* A. the seeded template */
  section("A. the seeded template is the owner's own words");
  const template = await getTemplateByName(NANILA_LUXE_TEMPLATE_NAME);
  check("the seeded template exists", template !== null);
  if (template) {
    check("the template has 5 sections", template.sections.length === 5, `got ${String(template.sections.length)}`);
    check("the template has 15 questions", template.questionCount === 15, `got ${String(template.questionCount)}`);
    check(
      "the seeded questions are byte-identical to src/config/discovery.ts",
      canonical(template.sections) === canonical(NANILA_LUXE_SECTIONS),
    );
    check("the seeded welcome message is the owner's paragraph", template.welcomeMessage === DISCOVERY_WELCOME);
    check(
      "every section title is one of the owner's five",
      template.sections.map((s) => s.title).join("|") ===
        [
          "Section A: Brand & Vision",
          "Section B: Customers & Products",
          "Section C: Website & Customer Experience",
          "Section D: Operations & Resources",
          "Section E: Goals & Next Steps",
        ].join("|"),
    );
    const checkbox = allQuestions(template.sections).find((question) => question.type === "checkboxes");
    check(
      "the checkboxes question carries the owner's nine options",
      checkbox !== undefined &&
        (checkbox.options ?? []).join("|") ===
          [
            "online shopping",
            "customer reviews",
            "product videos",
            "order tracking",
            "customer accounts",
            "WhatsApp/chat support",
            "blog",
            "email signup",
            "other",
          ].join("|"),
    );
    check("question 1 is the brand-story question", allQuestions(template.sections)[0]?.prompt ===
      "What inspired you to start Nanila Luxe, and what is your brand's story?");
  }

  /* A2. the second seeded template */
  section("A2. the second seeded template is the requested scope, verbatim");
  const shopify = await getTemplateByName(SHOPIFY_STORE_DISCOVERY_TEMPLATE_NAME);
  check("the seeded Shopify template exists", shopify !== null);
  if (shopify) {
    check("it is the template named in src/config/discovery.ts", shopify.name === SHOPIFY_STORE_DISCOVERY_TEMPLATE_NAME);
    check("the Shopify template has 11 sections", shopify.sections.length === 11, `got ${String(shopify.sections.length)}`);
    check("the Shopify template has 35 questions", shopify.questionCount === 35, `got ${String(shopify.questionCount)}`);
    check(
      "the seeded Shopify questions are byte-identical to src/config/discovery.ts",
      canonical(shopify.sections) === canonical(SHOPIFY_STORE_DISCOVERY_SECTIONS),
    );
    check(
      "the seeded Shopify description is the spec's description",
      shopify.description === SHOPIFY_STORE_DISCOVERY_TEMPLATE_DESCRIPTION,
      shopify.description ?? "",
    );
    check("the seeded Shopify welcome is the shared paragraph", shopify.welcomeMessage === DISCOVERY_WELCOME);
    check(
      "the seeded Shopify section titles are the spec's eleven, in order",
      shopify.sections.map((s) => s.title).join("|") ===
        SHOPIFY_STORE_DISCOVERY_SECTIONS.map((s) => s.title).join("|"),
    );
    const accessQuestion = allQuestions(shopify.sections).find((question) => question.id === "q35");
    check(
      "question 35 still tells the client never to send a password",
      accessQuestion !== undefined && (accessQuestion.help ?? "").includes("Never send a password here"),
    );
  }
  const offered = await listTemplatesAs(staffA, { surface: "verify.discovery.templates" });
  const offeredNames = offered.map((row) => row.name);
  check(
    "both templates are offered to staff when creating a questionnaire",
    offeredNames.includes(NANILA_LUXE_TEMPLATE_NAME) &&
      offeredNames.includes(SHOPIFY_STORE_DISCOVERY_TEMPLATE_NAME),
    offeredNames.join(" | "),
  );

  /* B. creation and the token */
  section("B. a questionnaire and its unguessable token");
  const created = await createQuestionnaireAs(staffA, { templateName: NANILA_LUXE_TEMPLATE_NAME, ...IDENTITY });
  check("a staff owner can create a questionnaire", created.ok, created.ok ? "" : created.message);
  if (!created.ok) {
    console.log(`  create failed: ${created.message}`);
    for (const failure of failures) console.log(`  FAIL ${failure}`);
    await cleanup();
    process.exit(1);
  }
  const first = created.questionnaire;
  const second = await createQuestionnaireAs(staffA, {
    templateName: NANILA_LUXE_TEMPLATE_NAME,
    ...IDENTITY,
    businessName: "TEST — Nanila Luxe (second)",
  });
  check("a second questionnaire can be created", second.ok);
  const secondId = second.ok ? second.questionnaire.id : "";

  check("the token is 43 base64url characters", /^[A-Za-z0-9_-]{43}$/.test(first.publicToken), first.publicToken);
  check(
    "the token decodes to 32 bytes",
    Buffer.from(first.publicToken, "base64url").length === 32,
  );
  check("the token is not the row id", first.publicToken !== first.id);
  check("the token does not contain the row id", !first.publicToken.includes(first.id.replace(/-/g, "")));
  check(
    "two questionnaires get different tokens",
    second.ok && second.questionnaire.publicToken !== first.publicToken,
  );
  check("a new questionnaire starts as a draft", first.status === "draft");
  check("the questionnaire copied the template's 15 questions", first.questionCount === 15);
  const junkToken = await loadPublicQuestionnaire("not-a-token");
  check("a junk token opens nothing", junkToken.ok === false);
  const unknownToken = await loadPublicQuestionnaire("A".repeat(43));
  check("a well-shaped token that matches no row opens nothing", unknownToken.ok === false);

  /* C. admin-only */
  section("C. admin-only, with one generic refusal");
  async function refused(work: () => Promise<unknown>): Promise<boolean> {
    try {
      await work();
      return false;
    } catch (error) {
      return error instanceof AuthorizationError && (error as AuthorizationError).status === 403;
    }
  }
  check(
    "a client-role actor is refused the list",
    await refused(() => listQuestionnairesAs(clientRole)),
  );
  check(
    "a client-role actor is refused the detail read",
    await refused(() => getQuestionnaireAs(clientRole, { id: first.id })),
  );
  check("a client-role actor is refused the CSV", await refused(() => loadCsvAs(clientRole, { id: first.id })));
  check(
    "a client-role actor is refused creation",
    await refused(() => createQuestionnaireAs(clientRole, { ...IDENTITY })),
  );
  check("an unsigned actor is refused the list", await refused(() => listQuestionnairesAs(UNSIGNED)));
  check("an unsigned actor is refused the CSV", await refused(() => loadCsvAs(UNSIGNED, { id: first.id })));
  const analystList = await listQuestionnairesAs(analyst);
  check("a staff_analyst may read the list", analystList.length >= 1);
  check(
    "a staff_analyst may NOT create",
    await refused(() => createQuestionnaireAs(analyst, { ...IDENTITY })),
  );

  /* D. cross-tenant */
  section("D. one organization's questionnaire never reaches another's");
  const listB = await listQuestionnairesAs(staffB);
  check("staff in another organization see an empty list", listB.length === 0, `got ${String(listB.length)}`);
  const detailB = await getQuestionnaireAs(staffB, { id: first.id });
  check("staff in another organization get null for the detail read", detailB === null);
  const csvB = await loadCsvAs(staffB, { id: first.id });
  check("staff in another organization get null for the CSV", csvB === null);
  const ownList = await listQuestionnairesAs(staffA);
  check("the owning organization still sees its own questionnaires", ownList.length >= 2);

  /* E. server validation */
  section("E. the server refuses junk and writes nothing");
  const before = await responseCount(first.id);
  const noName = await submitPublicQuestionnaire({
    token: first.publicToken,
    body: { businessName: "TEST", email: "a@b.co", answers: {} },
    ip: null,
  });
  check(
    "a missing full name is refused with the field named",
    noName.ok === false && noName.code === "validation_failed" && "fullName" in (noName.fields ?? {}),
  );
  const badEmail = await submitPublicQuestionnaire({
    token: first.publicToken,
    body: { ...IDENTITY, email: "not-an-address", answers: {} },
    ip: null,
  });
  check(
    "a malformed email is refused",
    badEmail.ok === false && badEmail.code === "validation_failed" && "email" in (badEmail.fields ?? {}),
  );
  const unknownQuestion = await submitPublicQuestionnaire({
    token: first.publicToken,
    body: { ...IDENTITY, answers: { q99: "a question this form never asked" } },
    ip: null,
  });
  check(
    "an answer to a question this questionnaire does not ask is refused",
    unknownQuestion.ok === false && "q99" in (unknownQuestion.fields ?? {}),
  );
  const badOption = await submitPublicQuestionnaire({
    token: first.publicToken,
    body: { ...IDENTITY, answers: { q11: ["online shopping", "a fabricated option"] } },
    ip: null,
  });
  check(
    "a checkbox option outside the question's own list is refused",
    badOption.ok === false && "q11" in (badOption.fields ?? {}),
  );
  const tooLong = await submitPublicQuestionnaire({
    token: first.publicToken,
    body: { ...IDENTITY, answers: { q1: "x".repeat(6001) } },
    ip: null,
  });
  check("an over-long answer is refused", tooLong.ok === false && "q1" in (tooLong.fields ?? {}));
  check("none of the refused submits wrote a response row", (await responseCount(first.id)) === before);

  /**
   * THE FIVE JUNK ATTEMPTS ABOVE ARE ORDINARY MISTAKES. They spend the LENIENT counter
   * (`discovery-attempt`, DISCOVERY_ATTEMPT_LIMIT an hour) and must leave the STRICT counter
   * (`discovery-submit`, spent by a stored submission and a honeypot hit) at ZERO — that is the
   * whole point of the change: five typos must never lock a real client out. No counter is cleared
   * here, because none needs to be: the happy path below runs on the same token with the same
   * counters, which is what makes this section prove it.
   */
  const strictAfterJunk = await spent(STRICT_BUCKET, first.publicToken);
  check(
    "five invalid attempts leave the strict counter untouched",
    strictAfterJunk === 0,
    `strict=${String(strictAfterJunk)}`,
  );
  const attemptsAfterJunk = await spent(ATTEMPT_BUCKET, first.publicToken);
  check(
    "five invalid attempts spend the lenient counter",
    attemptsAfterJunk === 5,
    `attempts=${String(attemptsAfterJunk)}`,
  );

  /* F. the happy path */
  section("F. a real submission");
  const submitted = await submitPublicQuestionnaire({
    token: first.publicToken,
    body: {
      ...IDENTITY,
      answers: {
        q1: SECRET_ANSWER,
        q4: "calm, considered, luxurious",
        q11: ["online shopping", "customer reviews"],
      },
    },
    ip: "203.0.113.9",
  });
  check("a valid submission is accepted", submitted.ok, submitted.ok ? "" : submitted.message);
  check(
    "the submission carries the notification outcome the provider gave (no key → skipped)",
    submitted.ok && submitted.notify.status === "skipped",
    submitted.ok ? `status=${submitted.notify.status}` : submitted.message,
  );
  check(
    "the notification outcome says why, and does not claim a send",
    submitted.ok && submitted.notify.detail.trim() !== "",
    submitted.ok ? submitted.notify.detail : "",
  );
  check("the response row exists", (await responseCount(first.id)) === 1);
  const afterSubmit = await getQuestionnaireAs(staffA, { id: first.id });
  check("the questionnaire is now submitted", afterSubmit?.status === "submitted");
  check("the submission instant is recorded", (afterSubmit?.submittedAt ?? "") !== "");
  check(
    "the answers are stored as they were sent",
    afterSubmit?.response?.answers.q1 === SECRET_ANSWER &&
      Array.isArray(afterSubmit?.response?.answers.q11) &&
      (afterSubmit?.response?.answers.q11 as string[]).join("|") === "online shopping|customer reviews",
  );
  check(
    "the notification outcome is recorded honestly (no provider key → skipped, never sent)",
    afterSubmit?.notifyStatus === "skipped",
    `got ${String(afterSubmit?.notifyStatus)}`,
  );
  const strictAfterSubmit = await spent(STRICT_BUCKET, first.publicToken);
  check(
    "a stored submission spends the strict counter exactly once",
    strictAfterSubmit === 1,
    `strict=${String(strictAfterSubmit)}`,
  );

  /* G. duplicate submit */
  section("G. a second submit is refused, and there is still one response");
  const duplicate = await submitPublicQuestionnaire({
    token: first.publicToken,
    body: { ...IDENTITY, answers: { q1: "a second attempt" } },
    ip: null,
  });
  check(
    "the second submit answers already-submitted",
    duplicate.ok === false && duplicate.code === "already_submitted",
    duplicate.ok ? "it was accepted" : duplicate.code,
  );
  check("there is still exactly one response row", (await responseCount(first.id)) === 1);
  const strictAfterDuplicate = await spent(STRICT_BUCKET, first.publicToken);
  check(
    "the duplicate spent nothing: a second submit is refused by the one-response rule, not the counter",
    strictAfterDuplicate === 1,
    `strict=${String(strictAfterDuplicate)}`,
  );

  /* H. spam */
  section("H. the honeypot");
  const spamCreated = await createQuestionnaireAs(staffA, {
    templateName: NANILA_LUXE_TEMPLATE_NAME,
    ...IDENTITY,
    businessName: "TEST — Nanila Luxe (spam)",
  });
  if (spamCreated.ok) {
    const spam = await submitPublicQuestionnaire({
      token: spamCreated.questionnaire.publicToken,
      body: { ...IDENTITY, answers: {}, company_fax: "555-0100" },
      ip: null,
    });
    check("a filled honeypot is refused", spam.ok === false && spam.code === "spam_rejected");
    check("the honeypot submit wrote no response", (await responseCount(spamCreated.questionnaire.id)) === 0);
    const strictAfterSpam = await spent(STRICT_BUCKET, spamCreated.questionnaire.publicToken);
    check(
      "a honeypot hit spends the strict counter",
      strictAfterSpam === 1,
      `strict=${String(strictAfterSpam)}`,
    );
  } else {
    check("a questionnaire for the honeypot case could be created", false);
  }

  /* N. the two counters */
  section("N. one counter for mistakes, one for stored submissions and spam");

  /* N1. THE LENIENT CEILING. DISCOVERY_ATTEMPT_LIMIT ordinary mistakes are all answered as
     invalid attempts — none as throttled — and the next one is throttled with a message about
     ATTEMPTS, not about the link having been "submitted several times". */
  const attemptsCreated = await createQuestionnaireAs(staffA, {
    templateName: NANILA_LUXE_TEMPLATE_NAME,
    ...IDENTITY,
    businessName: "TEST — Nanila Luxe (attempts)",
  });
  if (attemptsCreated.ok) {
    const attemptsToken = attemptsCreated.questionnaire.publicToken;
    const codes: string[] = [];
    for (let index = 0; index < DISCOVERY_ATTEMPT_LIMIT; index += 1) {
      const bad = await submitPublicQuestionnaire({
        token: attemptsToken,
        body: { ...IDENTITY, email: "not-an-address", answers: {} },
        ip: null,
      });
      codes.push(bad.ok ? "accepted" : bad.code);
    }
    check(
      `${String(DISCOVERY_ATTEMPT_LIMIT)} ordinary mistakes are each answered as an invalid attempt, none as throttled`,
      codes.every((code) => code === "validation_failed"),
      [...new Set(codes)].join(","),
    );
    const overAttempts = await submitPublicQuestionnaire({
      token: attemptsToken,
      body: { ...IDENTITY, email: "not-an-address", answers: {} },
      ip: null,
    });
    check(
      "the attempt after the ceiling is throttled",
      overAttempts.ok === false && overAttempts.code === "rate_limited",
      overAttempts.ok ? "it was accepted" : overAttempts.code,
    );
    const attemptMessage = overAttempts.ok ? "" : overAttempts.message;
    check(
      "the attempt throttle message is about incomplete attempts",
      attemptMessage.includes("incomplete attempts"),
      attemptMessage,
    );
    check(
      "the attempt throttle message does NOT claim the link was submitted several times",
      !/submitted several times/i.test(attemptMessage),
      attemptMessage,
    );
    const validAfterCeiling = await submitPublicQuestionnaire({
      token: attemptsToken,
      body: { ...IDENTITY, answers: {} },
      ip: null,
    });
    check(
      "a valid submit on a link over the attempt ceiling is throttled too (the ceiling is real)",
      validAfterCeiling.ok === false && validAfterCeiling.code === "rate_limited",
      validAfterCeiling.ok ? "it was accepted" : validAfterCeiling.code,
    );
    check(
      "nothing over the attempt ceiling was stored",
      (await responseCount(attemptsCreated.questionnaire.id)) === 0,
    );
    const strictAfterAttempts = await spent(STRICT_BUCKET, attemptsToken);
    check(
      "the attempt ceiling never spent the strict counter",
      strictAfterAttempts === 0,
      `strict=${String(strictAfterAttempts)}`,
    );
  } else {
    check("a questionnaire for the attempt-ceiling case could be created", false);
  }

  /* N2. THE STRICT CEILING. Honeypot hits spend the strict counter; once it is spent, the link is
     throttled — with a message about the hourly limit, not about typos. */
  const spamLimitCreated = await createQuestionnaireAs(staffA, {
    templateName: NANILA_LUXE_TEMPLATE_NAME,
    ...IDENTITY,
    businessName: "TEST — Nanila Luxe (spam limit)",
  });
  if (spamLimitCreated.ok) {
    const spamToken = spamLimitCreated.questionnaire.publicToken;
    const spamCodes: string[] = [];
    for (let index = 0; index < DISCOVERY_SUBMIT_LIMIT; index += 1) {
      const hit = await submitPublicQuestionnaire({
        token: spamToken,
        body: { ...IDENTITY, answers: {}, company_fax: "555-0100" },
        ip: null,
      });
      spamCodes.push(hit.ok ? "accepted" : hit.code);
    }
    check(
      `${String(DISCOVERY_SUBMIT_LIMIT)} honeypot hits are each refused as spam`,
      spamCodes.every((code) => code === "spam_rejected"),
      [...new Set(spamCodes)].join(","),
    );
    const strictSpent = await spent(STRICT_BUCKET, spamToken);
    check(
      "the honeypot hits spend the strict counter",
      strictSpent === DISCOVERY_SUBMIT_LIMIT,
      `strict=${String(strictSpent)}`,
    );
    const overSpam = await submitPublicQuestionnaire({
      token: spamToken,
      body: { ...IDENTITY, answers: {}, company_fax: "555-0100" },
      ip: null,
    });
    check(
      "the hit after the strict ceiling is throttled",
      overSpam.ok === false && overSpam.code === "rate_limited",
      overSpam.ok ? "it was accepted" : overSpam.code,
    );
    const spamMessage = overSpam.ok ? "" : overSpam.message;
    check(
      "the strict throttle message is about the hourly limit, not about incomplete attempts",
      spamMessage.includes("hourly limit") && !spamMessage.includes("incomplete attempts"),
      spamMessage,
    );
    check(
      "nothing from the spam-heavy link was stored",
      (await responseCount(spamLimitCreated.questionnaire.id)) === 0,
    );
  } else {
    check("a questionnaire for the strict-ceiling case could be created", false);
  }

  /* I. the email carries no answer */
  section("I. the staff notification names the business and carries no answer");
  const email = discoverySubmittedEmail({
    businessName: IDENTITY.businessName,
    clientName: IDENTITY.fullName,
    submittedAt: "2026-11-16 10:00",
    adminUrl: `https://www.bravdata.io/app/admin/discovery/${first.id}`,
  });
  check("the email subject names the business", email.subject.includes(IDENTITY.businessName));
  check("the email links into the admin", email.html.includes(`/app/admin/discovery/${first.id}`));
  check("the email carries no answer", !email.html.includes(SECRET_ANSWER) && !email.subject.includes(SECRET_ANSWER));
  check(
    "the recorded notification detail carries no answer",
    !(afterSubmit?.notifyDetail ?? "").includes(SECRET_ANSWER),
  );
  const rowScan = await sql().query(
    `select count(*)::int as n from discovery_questionnaires
      where id = $1 and (client_name || business_name || email || coalesce(phone, '') || template_name
        || welcome_message || coalesce(internal_notes, '') || coalesce(notify_detail, '')
        || coalesce(link_email_detail, '') || sections::text) like $2`,
    [first.id, `%${SECRET_ANSWER}%`],
  );
  check(
    "the marker answer appears in no text column of the questionnaire row",
    Number(rowScan[0]?.n ?? 1) === 0,
  );
  const responseScan = await sql().query(
    `select count(*)::int as n from discovery_responses where questionnaire_id = $1 and answers::text like $2`,
    [first.id, `%${SECRET_ANSWER}%`],
  );
  check("the marker answer really is in the response row", Number(responseScan[0]?.n ?? 0) === 1);

  /* J. the public read */
  section("J. the public read shows the form and never an answer");
  const publicState = await loadPublicQuestionnaire(first.publicToken);
  check("the public read resolves the token", publicState.ok);
  if (publicState.ok) {
    check("the public read carries the business name", publicState.businessName === IDENTITY.businessName);
    check("the public read carries the welcome message", publicState.welcomeMessage === DISCOVERY_WELCOME);
    check("the public read carries the 15 questions", countQuestions(publicState.sections) === 15);
    check("a submitted questionnaire is closed to the public", publicState.open === false);
    const payload = JSON.stringify(publicState);
    check("the public payload carries no answer", !payload.includes(SECRET_ANSWER));
    check("the public payload carries no email address", !payload.includes(IDENTITY.email));
    check("the public payload carries no phone number", !payload.includes(IDENTITY.phone));
    check("the public payload carries no questionnaire id", !payload.includes(first.id));
  }

  /* K. the CSV */
  section("K. the CSV export");
  const csv = await loadCsvAs(staffA, { id: first.id });
  check("the CSV exists for the owning organization", csv !== null);
  if (csv) {
    const lines = csv.csv.trim().split(/\r\n/);
    check("the CSV is a header plus one data row", lines.length === 2, `got ${String(lines.length)}`);
    check("the CSV carries the answer", csv.csv.includes(SECRET_ANSWER));
    check("the CSV header names a question's prompt", csv.csv.includes("What inspired you to start Nanila Luxe"));
    check("the CSV carries the client name", csv.csv.includes(IDENTITY.fullName));
  }

  /* L. the statuses */
  section("L. the status moves, and the moves that are refused");
  const sentResult = await markSentAs(staffA, { id: secondId });
  check("a draft can be marked sent", sentResult.ok, sentResult.ok ? "" : sentResult.message);
  const sentAgain = await markSentAs(staffA, { id: secondId });
  check("a sent questionnaire cannot be marked sent again", sentAgain.ok === false);
  const reviewDraft = await markReviewedAs(staffA, { id: secondId });
  check("a questionnaire that was not submitted cannot be marked reviewed", reviewDraft.ok === false);
  const editAfterSubmit = await updateQuestionnaireAs(staffA, {
    id: first.id,
    sections: NANILA_LUXE_SECTIONS,
  });
  check("a submitted questionnaire's questions cannot be edited", editAfterSubmit.ok === false);
  const noteSaved = await updateQuestionnaireAs(staffA, { id: first.id, internalNotes: "Kickoff call booked." });
  check("an internal note can still be saved after submission", noteSaved.ok);
  const reviewed = await markReviewedAs(staffA, { id: first.id, note: "Read on the call." });
  check("a submitted questionnaire can be marked reviewed", reviewed.ok, reviewed.ok ? "" : reviewed.message);
  const detailAfterReview = await getQuestionnaireAs(staffA, { id: first.id });
  check("the review records who reviewed it", (detailAfterReview?.reviewedBy ?? "") !== "");
  check("the review records the note", (detailAfterReview?.internalNotes ?? "").includes("Read on the call."));
  const linkEmail = await emailLinkToClientAs(staffA, { id: secondId });
  check(
    "the link email reports what the provider did, and does not claim delivery",
    linkEmail.ok === false && linkEmail.message.includes("NOT sent"),
    linkEmail.message,
  );

  /* M. over HTTP, on the built handler */
  section("M. the pages, over HTTP on the built handler");
  const server = Bun.serve({
    port: PORT,
    hostname: "127.0.0.1",
    idleTimeout: 60,
    fetch: (request) => (handler as { fetch: (r: Request) => Response | Promise<Response> }).fetch(request),
  });
  try {
    const openForHttp = await createQuestionnaireAs(staffA, {
      templateName: NANILA_LUXE_TEMPLATE_NAME,
      ...IDENTITY,
      businessName: "TEST — Nanila Luxe (http)",
    });
    const httpToken = openForHttp.ok ? openForHttp.questionnaire.publicToken : "";

    const page = await fetch(`${BASE}/q/${httpToken}`);
    const pageBody = await page.text();
    check("GET /q/<token> is 200 with no session", page.status === 200, `status=${String(page.status)}`);
    check(
      "the page shows the welcome message and the business name",
      pageBody.includes("Thank you for sharing your vision with BravData") &&
        pageBody.includes("TEST — Nanila Luxe (http)"),
    );
    check("the page shows a progress indicator", pageBody.includes("Questions answered"));
    check("the page is not indexed", pageBody.includes("noindex"));

    const missing = await fetch(`${BASE}/q/${"Z".repeat(43)}`);
    check("GET /q/<unknown token> is a real 404", missing.status === 404, `status=${String(missing.status)}`);
    const missingBody = await missing.text();
    check(
      "the 404 body says the link does not open a questionnaire and leaks nothing",
      missingBody.includes("This link does not open a questionnaire") &&
        !missingBody.includes("TEST — Nanila Luxe"),
    );

    const adminAnon = await fetch(`${BASE}/app/admin/discovery`, { redirect: "manual" });
    check(
      "GET /app/admin/discovery unsigned redirects to sign-in rather than rendering",
      adminAnon.status >= 300 && adminAnon.status < 400,
      `status=${String(adminAnon.status)}`,
    );

    const wrongMethod = await fetch(`${BASE}/api/q/${httpToken}`);
    check(
      "GET /api/q/<token> is 405 JSON with Allow: POST",
      wrongMethod.status === 405 &&
        (wrongMethod.headers.get("allow") ?? "") === "POST" &&
        (wrongMethod.headers.get("content-type") ?? "").startsWith("application/json"),
    );

    const junkPost = await fetch(`${BASE}/api/q/${httpToken}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "nope" }),
    });
    const junkBody = (await junkPost.json()) as { ok?: boolean; code?: string; fields?: Record<string, string> };
    check(
      "POST /api/q/<token> with junk is 400 and stores nothing",
      junkPost.status === 400 && junkBody.ok === false && junkBody.code === "validation_failed",
      `status=${String(junkPost.status)} code=${String(junkBody.code)}`,
    );
    check(
      "the junk POST left the questionnaire open and unwritten",
      (await responseCount(openForHttp.ok ? openForHttp.questionnaire.id : "")) === 0,
    );

    /* P. the thank-you sentence follows the outcome, over HTTP */
    section("P. the thank-you sentence follows the notification outcome");
    const realPost = await fetch(`${BASE}/api/q/${httpToken}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...IDENTITY, answers: { q1: "A short story so far." } }),
    });
    const realBody = (await realPost.json()) as {
      ok?: boolean;
      submittedAt?: string;
      notify?: { status?: string; detail?: string };
    };
    check(
      "POST /api/q/<token> answers with the notification outcome",
      realPost.status === 200 && realBody.ok === true && typeof realBody.notify?.status === "string",
      `status=${String(realPost.status)} notify=${String(realBody.notify?.status)}`,
    );
    check(
      "with no provider key the endpoint reports `skipped`, never `sent`",
      realBody.notify?.status === "skipped",
      `got ${String(realBody.notify?.status)}`,
    );

    const savedSentence = discoveryConfirmationText({
      businessName: "TEST — Nanila Luxe (http)",
      submittedAt: realBody.submittedAt ?? "",
      notifyStatus: realBody.notify?.status,
    });
    check(
      "an un-notified submission says the answers were saved and the team will see them",
      savedSentence.includes("were saved") && savedSentence.includes("will see them"),
      savedSentence,
    );
    check(
      "an un-notified submission never claims the team was notified",
      !/notified/i.test(savedSentence),
      savedSentence,
    );
    const notifiedSentence = discoveryConfirmationText({
      businessName: "TEST — Nanila Luxe (http)",
      submittedAt: realBody.submittedAt ?? "",
      notifyStatus: "sent",
    });
    check(
      "only an accepted notification prints the `notified` sentence",
      notifiedSentence.includes("has been notified") && notifiedSentence.includes("were saved"),
      notifiedSentence,
    );

    const pageSource = await Bun.file(new URL("../src/routes/q.$token.tsx", import.meta.url)).text();
    check(
      "the thank-you page builds its sentence from the outcome the server returned",
      pageSource.includes("discoveryConfirmationText({") && pageSource.includes("notifyStatus: done.notifyStatus"),
    );
    check(
      "the thank-you page does not hardcode the `notified` claim",
      !pageSource.includes("has been notified"),
    );
    const adminSource = await Bun.file(
      new URL("../src/routes/app.admin.discovery.$id.tsx", import.meta.url),
    ).text();
    check(
      "the admin detail prints the recorded staff-notification outcome",
      adminSource.includes("Staff notification: {emailSentence(questionnaire.notifyStatus, questionnaire.notifyDetail)}"),
    );
  } finally {
    server.stop(true);
  }

  await cleanup();

  console.log("");
  if (failures.length === 0) {
    console.log(`verify:discovery: ${String(passed)} passed, 0 failed`);
    process.exit(0);
  }
  console.log(`verify:discovery: ${String(passed)} passed, ${String(failures.length)} failed`);
  for (const failure of failures) console.log(`  FAIL ${failure}`);
  process.exit(1);
}

await main();
