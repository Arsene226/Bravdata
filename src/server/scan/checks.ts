/**
 * The checks. One function per check, one row per check in
 * `/home/team/shared/bravdata/SCAN-CHECKS-v1.md`.
 *
 * Rules every check here obeys, without exception:
 *  - a check that did not run returns `status: 'failed-to-run'` and says why; it is
 *    never folded into a finding as if it had run;
 *  - a value we could not read is "we could not determine this from public
 *    information" — never a zero, never a dash, never "not reported" (that sentence
 *    belongs to the monthly report);
 *  - a real zero is written as a real zero, in words, and is counted;
 *  - nothing here produces a score, an index, a grade or a comparison;
 *  - nothing here names or measures another business;
 *  - every `priority` label below is admitted by the method's ladder
 *    (`./priority.ts`, ruling Q2), not by a second set of rules. Which clause admits
 *    which label, check by check — the ladder's own words are quoted:
 *
 *    | check | label | the clause of the ladder that admits it |
 *    |---|---|---|
 *    | site.reachability (4xx/5xx) | blocking | "the one fetch of the address returned a 4xx or 5xx" — the status only; nothing is read from the error body (method rule 8(ii)) |
 *    | site.reachability (no response reached us) | **none — no priority label** | no ladder clause admits it: "we did not get a page" is not one of the four blocking shapes; a run outcome recorded about our own request (method rule 8(i)) |
 *    | site.reachability (our own refusal: `private-host-refused`, `unsupported-scheme`) | **none — no priority label** | as above, and never rendered in a sentence about the business (method rule 8(i)) |
 *    | site.reachability (redirect loop) | blocking | "the redirect chain never reached a page inside the printed limit" |
 *    | site.tls_certificate (served over http) | blocking | "the connection was unencrypted" |
 *    | site.tls_certificate (does not validate) | blocking | "the certificate did not validate" |
 *    | site.tls_certificate (expires within 30 days) | worth-fixing | BY EXTENSION: "the path exists but is degraded" |
 *    | site.redirect_chain (loop) | blocking | "the redirect chain never reached a page inside the printed limit" |
 *    | site.redirect_chain (variant 4xx) | worth-fixing | "a link we fetched did not return a page" |
 *    | site.redirect_chain (variant refused our client: 401/403/429/451) | **no priority label** | the variant answered and turned this client away, so what it returns to a visitor is not something this run saw (self-audit section 8 item 3; the same rule site.reachability applies) |
 *    | site.response_time (over the printed figure) | note | "a single response-time sample over the printed threshold" |
 *    | links.fetched (broken link) | worth-fixing | "a link we fetched did not return a page" |
 *    | page.title (absent) | worth-fixing | BY EXTENSION: "the path exists but is degraded" |
 *    | page.title (count outside the range) | note | "a count outside a printed range that may be deliberate (a title or a description)" |
 *    | page.meta_description (absent) | worth-fixing | BY EXTENSION: "the path exists but is degraded" |
 *    | page.meta_description (count outside the range) | note | the same printed-range clause as the title |
 *    | clarity.fixed_elements (name, address or hours absent) | worth-fixing | "the home page does not carry an address that other pages carry" (the Q2 wording note in `SCAN-PRIORITY-RULING-20260925.md` §3 still applies to the comparison line) |
 *    | contact.phone_path (no tel: link, no number in text, **no number in structured data**, another channel found) | worth-fixing | "no telephone number and no tap-to-call link appears anywhere in the HTML we read while the run found another channel it could use" (ruling E) |
 *    | contact.phone_path (number only in the page's structured data) | worth-fixing | "a number appears only in the page's machine-readable structured data (JSON-LD), and in neither the page's text nor a link that dials it" (ruling C) |
 *    | contact.phone_path (number as plain text) | worth-fixing | "a number appears as plain text and not as a link that dials it" |
 *    | contact.phone_path — **blocking** | **removed: this check awards no blocking label** | the no-channel test is one test, evaluated once by the getting-in-touch pass; one part of it is not enough (rule (f), vertical ruling 2) |
 *    | appointment.path (no channel at all) | **note** where a way to visit is published; **no label** otherwise — never blocking (vertical ruling 2) | rule (f) |
 *    | appointment.path (booking link that did not reach a booking page) | **worth-fixing — was blocking** | "a link we fetched did not return a page — and that includes a booking link we were offered that did not reach a booking page" (ruling B) |
 *    | appointment.path (form present, no booking link) | worth-fixing | "a form exists with no stated reply expectation" — **flagged, see residual G: the clause requires the expectation to be missing, the current test fires on the absent booking link alone** |
 *    | appointment.path (booking link refused our client: 401/403/429/451) | **no priority label** | the booking host answered and turned this client away, so whether that address reaches a booking page for a visitor is not something this run saw (self-audit section 8 item 3) |
 *    | appointment.path (a printed phrase only) | no label from the phrase itself | a printed phrase is not a booking path (ruling D); it is quoted in "what we saw" and never satisfies or defeats the conjunction |
 *    | crawl.robots_txt (absent) | note | "a robots.txt or sitemap.xml that is absent" (ruling Q8) |
 *    | crawl.robots_txt ("Disallow: /") | worth-fixing | BY EXTENSION: "the path exists but is degraded" |
 *    | crawl.sitemap_xml (absent) | note | "a robots.txt or sitemap.xml that is absent" (ruling Q8) |
 *    | identity.consistency (a field differs) | worth-fixing | "two of the business's own pages state different values for the same field" |
 *
 *    The **four** labels marked BY EXTENSION are the ladder's lists read as the
 *    admitted tests and admitting no listed clause exactly — the certificate expiring
 *    within 30 days, a title absent, a description absent, and `robots.txt` with
 *    "Disallow: /". They are not silently widened here: each is flagged for the method
 *    owner in /home/team/shared/bravdata/SCAN-RULINGS-CODE-EVIDENCE.md.
 *
 *    One observed shape is deliberately NOT a fourth path, and it is worth naming
 *    here because it is easy to mistake for one: a link Cloudflare's email protection
 *    has rewritten (`/cdn-cgi/l/email-protection#<hex>`). It is not a telephone
 *    number, not a booking path and not a form, so it neither satisfies nor defeats
 *    the ladder's no-channel test: it is a link this client cannot follow at all,
 *    named as a limit of the run (`NotFollowedLink` in `./crawl.ts`) and as an
 *    observation in GET IN TOUCH. The ladder's "no path" clause is ruled: it is a note
 *    or no label, never blocking (vertical ruling 2). A link we cannot
 *    follow is not evidence of an absent channel, and rule 8(i)'s reasoning applies to
 *    it — our inability to fetch is not a fact about the business.
 *
 * Derived from `/home/team/shared/analysis/FREE-VISIBILITY-CHECK.md` and
 * `/home/team/shared/analysis/METRIC-DICTIONARY-v1.md`; where the method does not
 * define a behaviour, `derivesFrom` names the open question instead of a line; all ten
 * have since been ruled and every `derivesFrom` now cites the ruling.
 */

import { PLAN_COVERAGE, SCAN_LIMITS, UNAVAILABLE_SOURCES, absenceRowState } from '~/config/scan';
import type { CrawlContext } from './crawl';
import { CLIENT_REFUSED_STATUSES, isClientRefusedStatus } from './crawl';
import { declaredNames, TITLE_DERIVED_NAME_WHERE } from './html';
import type { Area, CheckResult, CheckStatus, Observation, Priority } from './types';
import { OBSERVED_TIMEZONE } from './types';
import { WORDING, stampChicago } from './wording';

export interface CheckRuntime {
  ctx: CrawlContext;
  now: Date;
  flags: { skipLinks: boolean; skipSecondaries: boolean };
  /** Only ever true in the control harness, so a local fixture can be scanned. */
  allowPrivate: boolean;
}

export interface CheckDefinition {
  id: string;
  title: string;
  area: Area;
  /** The method line or ruling this derives from. */
  derivesFrom: string;
  run: (rt: CheckRuntime) => CheckResult;
}

/**
 * The three observation-context strings, exported so the Visibility Score's own
 * observations (`./score.ts`) are written by the SAME words the method's checks use.
 * The values are unchanged; only their visibility changed.
 */
export const DEVICE =
  'server-side HTTP client (Bun fetch); no browser, no JavaScript execution, no viewport, not logged in as anyone';
export const VIEWPORT = 'n/a — this engine has no viewport, so nothing here is a viewport observation';
export const LOCALE =
  'a cloud machine running the BravData scan engine (clock America/Chicago); not the business\u2019s city and not any one customer\u2019s device';

interface ObservationInput {
  checkId: string;
  area: Area;
  subject: string;
  source: string;
  seen: string;
  agreement: Observation['agreement'];
  confidence: Observation['confidence'];
  confidenceReason: string;
  doesNotShow: string;
  evidence: Record<string, unknown>;
  now: Date;
}

function observation(input: ObservationInput): Observation {
  return {
    checkId: input.checkId,
    area: input.area,
    subject: input.subject,
    observedAt: stampChicago(input.now),
    observedAtUtc: input.now.toISOString(),
    observedTimezone: OBSERVED_TIMEZONE,
    deviceClass: DEVICE,
    viewport: VIEWPORT,
    observedLocale: LOCALE,
    loggedOut: true,
    source: input.source,
    seen: input.seen,
    agreement: input.agreement,
    confidence: input.confidence,
    confidenceReason: input.confidenceReason,
    doesNotShow: input.doesNotShow,
    evidence: input.evidence,
  };
}

/**
 * The short label a reader's status column shows for a check, and nothing else
 * (ruling Q10 + the Slice 2 third family). `''` when the check ran; the three absences
 * are never merged, never swapped, never shortened to a dash or a blank, and never
 * written as a zero.
 */
function labelForStatus(status: CheckStatus): string {
  if (status === 'failed-to-run') return WORDING.didNotRunLabel;
  if (status === 'not-checked-connect-account') return WORDING.notCheckedConnectAccount;
  if (status === 'not-checked-no-held-source') return WORDING.noHeldSourceLabel;
  return '';
}

function result(
  def: { id: string; title: string; area: Area; derivesFrom: string },
  fields: Omit<CheckResult, 'id' | 'title' | 'area' | 'derivesFrom' | 'statusLabel'>,
): CheckResult {
  return {
    id: def.id,
    title: def.title,
    area: def.area,
    derivesFrom: def.derivesFrom,
    statusLabel: labelForStatus(fields.status),
    ...fields,
  };
}

/**
 * The coverage label a reader sees (ruling Q3): one of exactly two factual forms,
 * verbatim from the ruling. It names no plan, states no price, counts nothing a
 * plan includes and carries no call to action, so the free check still sells
 * nothing. `plan` and `note` stay on the object for the plan-request surface and
 * are never rendered in a free check.
 */
function planCoverageFor(key: string | null) {
  if (!key) return null;
  const entry = PLAN_COVERAGE[key];
  if (!entry) {
    throw new Error(`no plan-coverage entry for key "${key}"`);
  }
  if (entry.plan === null && !entry.whoInstead) {
    throw new Error(`plan-coverage entry "${key}" is not covered and names no one to do it instead`);
  }
  return {
    covered: entry.plan !== null,
    plan: entry.plan,
    note: entry.note,
    label:
      entry.plan !== null ? WORDING.coverageCovered : WORDING.coverageNotCovered(entry.whoInstead as string),
  };
}

/* ---------------------------------------------------------------- site health */

const reachability: CheckDefinition = {
  id: 'site.reachability',
  title: 'Reachability (HTTP status and final URL)',
  area: 'SITE HEALTH',
  derivesFrom: 'FREE-VISIBILITY-CHECK.md:52 (clarity pass fetches the home page) — the fetch result itself',
  run: ({ ctx, now }) => {
    const m = ctx.main;
    const subject = `GET ${ctx.requestedUrl}`;
    if (m.stoppedReason === 'too-many-redirects') {
      // We did observe this: the address never reached a page because it kept
      // redirecting. Reporting it as "the check did not run" would hide a real fact.
      return result(reachability, {
        status: 'ran',
        failureReason: '',
        observation: observation({
          checkId: 'site.reachability',
          area: 'SITE HEALTH',
          subject,
          source: ctx.requestedUrl,
          seen: `No page was reached: the address redirected ${String(m.hops.length)} times and we stopped after ${String(SCAN_LIMITS.maxRedirects)} hops. The last hop we followed sent us to ${String(m.hops[m.hops.length - 1]?.location ?? 'nowhere')}.`,
          agreement: 'not-applicable',
          confidence: 'high',
          confidenceReason: 'each hop and its destination were read from the responses themselves',
          doesNotShow:
            'Whether some browser would eventually land somewhere. We stopped deliberately rather than following an endless chain, and we did not try a different address.',
          evidence: { stoppedReason: m.stoppedReason, hops: m.hops, maxRedirects: SCAN_LIMITS.maxRedirects },
          now,
        }),
        findingLine: `The address never reached a page: it redirected ${String(m.hops.length)} times before we stopped at the ${String(SCAN_LIMITS.maxRedirects)}-hop limit. A visitor following that address gets no page.`,
        whatThisSuggests: null,
        nextStep:
          'Ask whoever hosts the site to look at the redirect rules: an address that redirects to itself, or to each other in a loop, never reaches a page.',
        priority: 'blocking',
        planCoverageKey: 'site-health',
      });
    }
    if (m.status === null) {
      const reason = m.error?.message ?? 'the request failed with no message';
      // Method rule 8(i): a page we did not get is a run outcome and NEVER a finding
      // about the business. This branch therefore awards **no priority label** — the
      // ladder's blocking list is a closed list of four shapes, and "we did not get a
      // page" is not one of them — and it carries no next step for the business.
      // Where the reason is our OWN refusal, nothing here is written as a sentence
      // about the business at all. What the pages would have shown is reported
      // instead by the checks that could not run, in the coverage block's own words.
      const refusedByUs = m.stoppedReason === 'private-host-refused' || m.stoppedReason === 'unsupported-scheme';
      return result(reachability, {
        status: 'ran',
        failureReason: '',
        observation: observation({
          checkId: 'site.reachability',
          area: 'SITE HEALTH',
          subject,
          source: ctx.requestedUrl,
          seen: refusedByUs
            ? `We did not read the address we were given (${reason}). ${WORDING.refusalIsOurOwn}`
            : `The request did not reach a page: ${reason} (our client reported ${m.stoppedReason}). ${WORDING.runOutcomeNotAFinding}`,
          agreement: 'not-applicable',
          confidence: 'high',
          confidenceReason: 'the failure was read directly from our own client and is quoted as it was reported',
          doesNotShow: `${WORDING.runOutcomeNotAFinding} It does not show that the address is down for anyone else.`,
          evidence: { stoppedReason: m.stoppedReason, error: m.error, hops: m.hops, refusedByUs },
          now,
        }),
        findingLine: refusedByUs
          ? `We did not read the address we were given: this run refused to fetch it (${reason}). ${WORDING.refusalIsOurOwn}`
          : `The address did not give us a page on this run: ${reason}. ${WORDING.runOutcomeNotAFinding} ${WORDING.noLabelForRunOutcome}`,
        whatThisSuggests: null,
        nextStep: null,
        priority: null,
        planCoverageKey: null,
      });
    }
    const redirected = m.redirectCount > 0 && m.finalUrl && m.finalUrl !== ctx.requestedUrl;
    const seen = redirected
      ? `HTTP ${String(m.status)} at ${String(m.finalUrl)} after ${String(m.redirectCount)} redirect(s), starting from ${ctx.requestedUrl}.`
      : `HTTP ${String(m.status)} at ${ctx.requestedUrl} with no redirect.`;
    // 2026-10-08 (self-audit §8 item 3): a 401, 403, 429 or 451 is the server refusing
    // OUR CLIENT, not a defect in the site. It is the same class as rule 8(i)'s run
    // outcome — something our own request met — so it awards no priority label, carries
    // no step for the business, and is never written as a sentence about visitors.
    const refused = isClientRefusedStatus(m.status);
    const bad = !refused && m.status >= 400;
    return result(reachability, {
      status: 'ran',
      failureReason: '',
      observation: observation({
        checkId: 'site.reachability',
        area: 'SITE HEALTH',
        subject,
        source: m.finalUrl ?? ctx.requestedUrl,
        seen: refused
          ? `${seen} That answer is our client being refused: ${WORDING.clientRefusedIsNotAFinding}`
          : seen,
        agreement: 'not-applicable',
        confidence: 'high',
        confidenceReason: 'the status code and the final URL were read from the response itself',
        doesNotShow: refused
          ? `${WORDING.clientRefusedIsNotAFinding} It also says nothing about pages behind a login.`
          : 'One sample from one machine at one moment. It does not show that every visitor gets this status, and it says nothing about pages behind a login.',
        evidence: {
          status: m.status,
          finalUrl: m.finalUrl,
          redirectCount: m.redirectCount,
          contentType: m.contentType,
          bodyBytes: m.bodyBytes,
          hops: m.hops,
          clientRefused: refused,
          clientRefusedStatuses: CLIENT_REFUSED_STATUSES,
        },
        now,
      }),
      findingLine: refused
        ? `The address we were given answered HTTP ${String(m.status)} — denied to our client, not a broken page. ${WORDING.clientRefusedIsNotAFinding}`
        : bad
          ? `Coming back to the address we were given, the answer was HTTP ${String(m.status)}, so a visitor following that address did not reach a page.`
          : `The address we were given answered HTTP ${String(m.status)}${redirected ? `, after ${String(m.redirectCount)} redirect(s), ending at ${String(m.finalUrl)}` : ''}.`,
      whatThisSuggests: null,
      nextStep: bad
        ? 'Check where that address is meant to point and give visitors a link that reaches a page.'
        : null,
      priority: bad ? 'blocking' : null,
      planCoverageKey: bad ? 'site-health' : null,
    });
  },
};

const tlsCertificate: CheckDefinition = {
  id: 'site.tls_certificate',
  title: 'HTTPS and the certificate presented',
  area: 'SITE HEALTH',
  derivesFrom: 'FREE-VISIBILITY-CHECK.md, "Site health is a separate block, never a fourth finding" (ruling Q1) — the block places this observation',
  run: ({ ctx, now }) => {
    const t = ctx.tls;
    const subject = `TLS certificate presented by ${ctx.host}`;
    if (!t.attempted) {
      const overHttp = new URL(ctx.finalUrl ?? ctx.requestedUrl).protocol === 'http:';
      // The unencrypted-connection blocking shape is admitted only where we actually
      // read a page from that address. Where no response reached us at all — a host
      // that never answered, or an address we refused to fetch — nothing about the
      // business's connection was observed, so this check did not run: rule 8(i) makes
      // that a run outcome, and a blocking label here would be a sentence about a site
      // we never read (the same class as the reachability branch above).
      if (overHttp && ctx.main.status !== null) {
        return result(tlsCertificate, {
          status: 'ran',
          failureReason: '',
          observation: observation({
            checkId: 'site.tls_certificate',
            area: 'SITE HEALTH',
            subject,
            source: ctx.requestedUrl,
            seen:
              'The address we were given is http, so no certificate was presented and the page was read over an unencrypted connection.',
            agreement: 'not-applicable',
            confidence: 'high',
            confidenceReason: 'the scheme is what we asked for and what answered',
            doesNotShow:
              'Whether the business also has an https version of the same address, which we did not try unless a redirect sent us there.',
            evidence: { requestedScheme: 'http', error: t.error },
            now,
          }),
          findingLine:
            'The address we were given is served over http, so nothing on the page was encrypted in transit. Visitors are also shown a "not secure" notice in most browsers on a form page.',
          whatThisSuggests: null,
          nextStep:
            'Ask whoever hosts the site to switch it to https and to redirect the http address to it; most hosts do this with a free certificate in a few minutes.',
          priority: 'blocking',
          planCoverageKey: 'site-health',
        });
      }
      return result(tlsCertificate, {
        status: 'failed-to-run',
        failureReason:
          ctx.main.status === null
            ? `no page of the business\u2019s own content was read on this run (${ctx.main.error?.message ?? ctx.main.stoppedReason}), so the connection was never observed`
            : (t.error ?? 'no certificate could be read'),
        observation: observation({
          checkId: 'site.tls_certificate',
          area: 'SITE HEALTH',
          subject,
          source: ctx.requestedUrl,
          seen: WORDING.failedToRun(
            'the connection and the certificate this host presented',
            ctx.main.status === null
              ? `no page of the business\u2019s own content was read on this run (${ctx.main.error?.message ?? ctx.main.stoppedReason})`
              : (t.error ?? 'no certificate could be read'),
          ),
          agreement: 'not-applicable',
          confidence: 'not-verifiable',
          confidenceReason: 'nothing was observed, so there is nothing to be confident about',
          doesNotShow: 'Nothing. The check did not run.',
          evidence: { tls: t, noPracticePageRead: ctx.main.status === null },
          now,
        }),
        findingLine: null,
        whatThisSuggests: null,
        nextStep: null,
        priority: null,
        planCoverageKey: null,
      });
    }

    if (t.connected && t.authorized === false) {
      return result(tlsCertificate, {
        status: 'ran',
        failureReason: '',
        observation: observation({
          checkId: 'site.tls_certificate',
          area: 'SITE HEALTH',
          subject,
          source: ctx.finalUrl ?? ctx.requestedUrl,
          seen: `The certificate my client was presented with does not validate for ${ctx.host}: ${String(t.authorizationError ?? 'no reason given')}. Subject "${String(t.subject ?? 'not shown')}", issuer "${String(t.issuer ?? 'not shown')}", valid to ${String(t.validTo ?? 'not shown')}.`,
          agreement: 'mismatch',
          confidence: 'high',
          confidenceReason: 'the certificate and the validation failure were read from the TLS handshake itself',
          doesNotShow:
            'Whether a particular browser would still let the visitor through, and whether the business has another valid certificate it serves to some visitors. We read the certificate this host presented to us.',
          evidence: {
            authorized: t.authorized,
            authorizationError: t.authorizationError,
            subject: t.subject,
            issuer: t.issuer,
            validFrom: t.validFrom,
            validTo: t.validTo,
            daysUntilExpiry: t.daysUntilExpiry,
            subjectAltNames: t.subjectAltNames,
            protocol: t.protocol,
          },
          now,
        }),
        findingLine: `The certificate the site presents for ${ctx.host} does not validate: "${String(t.authorizationError ?? 'no reason given')}" (issuer "${String(t.issuer ?? 'not shown')}", valid to ${String(t.validTo ?? 'not shown')}). A visitor's browser is shown a security warning before they reach the page.`,
        whatThisSuggests: null,
        nextStep:
          'Ask whoever hosts the site to install a valid certificate for the address you publish, and to renew it automatically.',
        priority: 'blocking',
        planCoverageKey: 'site-health',
      });
    }

    if (t.connected && t.authorized === true) {
      return result(tlsCertificate, {
        status: 'ran',
        failureReason: '',
        observation: observation({
          checkId: 'site.tls_certificate',
          area: 'SITE HEALTH',
          subject,
          source: ctx.finalUrl ?? ctx.requestedUrl,
          seen: `The certificate validates for ${ctx.host}. Issuer "${String(t.issuer ?? 'not shown')}", valid to ${String(t.validTo ?? 'not shown')}${t.daysUntilExpiry === null ? '' : ` (${String(t.daysUntilExpiry)} days from this run)`}, protocol ${String(t.protocol ?? 'not stated by our client')}.`,
          agreement: 'match',
          confidence: 'high',
          confidenceReason: 'the certificate and its validity were read from the TLS handshake itself',
          doesNotShow:
            'That the certificate stays valid: we read it once, on the date recorded, and a certificate can expire.',
          evidence: {
            authorized: t.authorized,
            subject: t.subject,
            issuer: t.issuer,
            validTo: t.validTo,
            daysUntilExpiry: t.daysUntilExpiry,
            subjectAltNames: t.subjectAltNames,
            protocol: t.protocol,
          },
          now,
        }),
        findingLine: `The site is served over https and the certificate validates for ${ctx.host} (issuer "${String(t.issuer ?? 'not shown')}", valid to ${String(t.validTo ?? 'not shown')}).`,
        whatThisSuggests: null,
        nextStep: t.daysUntilExpiry !== null && t.daysUntilExpiry < 30
          ? `This certificate expires in ${String(t.daysUntilExpiry)} days — check that renewal is automatic.`
          : null,
        priority: t.daysUntilExpiry !== null && t.daysUntilExpiry < 30 ? 'worth-fixing' : null,
        planCoverageKey: t.daysUntilExpiry !== null && t.daysUntilExpiry < 30 ? 'site-health' : null,
      });
    }

    return result(tlsCertificate, {
      status: 'failed-to-run',
      failureReason: t.error ?? 'the TLS handshake did not complete',
      observation: observation({
        checkId: 'site.tls_certificate',
        area: 'SITE HEALTH',
        subject,
        source: ctx.requestedUrl,
        seen: WORDING.failedToRun('the certificate this host presented', t.error ?? 'the TLS handshake did not complete'),
        agreement: 'not-applicable',
        confidence: 'not-verifiable',
        confidenceReason: 'nothing was observed, so there is nothing to be confident about',
        doesNotShow: 'Nothing. The check did not run.',
        evidence: { tls: t },
        now,
      }),
      findingLine: null,
      whatThisSuggests: null,
      nextStep: null,
      priority: null,
      planCoverageKey: null,
    });
  },
};

const redirectChain: CheckDefinition = {
  id: 'site.redirect_chain',
  title: 'Redirect chain, www/non-www and trailing slash',
  area: 'SITE HEALTH',
  derivesFrom: 'FREE-VISIBILITY-CHECK.md, "Site health is a separate block, never a fourth finding" (ruling Q1) — the redirect chain and the printed hop limit travel with it',
  run: ({ ctx, now }) => {
    const m = ctx.main;
    if (m.status === null && m.hops.length === 0) {
      return result(redirectChain, {
        status: 'failed-to-run',
        failureReason: `the first request failed (${m.error?.message ?? 'no message'}), so there was no chain to record`,
        observation: observation({
          checkId: 'site.redirect_chain',
          area: 'SITE HEALTH',
          subject: `Redirect chain for ${ctx.requestedUrl}`,
          source: ctx.requestedUrl,
          seen: WORDING.failedToRun('the redirect chain', `the first request failed (${m.error?.message ?? 'no message'})`),
          agreement: 'not-applicable',
          confidence: 'not-verifiable',
          confidenceReason: 'nothing was observed, so there is nothing to be confident about',
          doesNotShow: 'Nothing. The check did not run.',
          evidence: { stops: m.hops.length },
          now,
        }),
        findingLine: null,
        whatThisSuggests: null,
        nextStep: null,
        priority: null,
        planCoverageKey: null,
      });
    }

    const chain = m.hops
      .map((h) => `${h.url} answered ${String(h.status)} and sent us to ${String(h.location ?? 'nowhere')}`)
      .join('; ');
    const variantLines = ctx.variants.map(
      (v) =>
        `${v.url} answered ${v.status === null ? `nothing (${v.error ?? 'no response'})` : `HTTP ${String(v.status)}${v.location ? ` and sent us to ${v.location}` : ' with no redirect'}`}`,
    );
    const loops = m.stoppedReason === 'too-many-redirects';
    const downgrade = m.hops.some((h) => h.location?.startsWith('http://') === true) && ctx.requestedUrl.startsWith('https://');
    const seen = [
      m.redirectCount === 0 ? `${ctx.requestedUrl} answered with no redirect.` : `The chain from ${ctx.requestedUrl}: ${chain}.`,
      loops ? `We stopped after ${String(m.hops.length)} redirects without reaching a page.` : '',
      variantLines.length > 0 ? `Variants, each fetched once without following it: ${variantLines.join('; ')}.` : '',
    ]
      .filter(Boolean)
      .join(' ');

    // A variant that refused OUR CLIENT (401/403/429/451) is not a failed variant: the server
    // answered and turned this client away, so what that address returns to a visitor is not
    // something this run observed (self-audit section 8 item 3; the same rule site.reachability
    // applies). Refusals are named on their own and award no priority label and no step.
    const refusedVariants = ctx.variants.filter((v) => isClientRefusedStatus(v.status));
    const failedVariants = ctx.variants.filter(
      (v) => !isClientRefusedStatus(v.status) && (v.status === null || (v.status !== null && v.status >= 400)),
    );
    const lines: string[] = [];
    if (loops) {
      lines.push(
        `The address redirected more than ${String(SCAN_LIMITS.maxRedirects)} times without reaching a page. We stopped and recorded where the chain had got to rather than following it further.`,
      );
    } else if (m.redirectCount === 0) {
      lines.push('The address answered directly, with no redirect.');
    } else {
      lines.push(
        `The address answered after ${String(m.redirectCount)} redirect(s), ending at ${String(m.finalUrl)}. Each hop's status and destination were read from the response.`,
      );
    }
    if (downgrade) lines.push('At least one hop in the chain sent the visitor from https to http, so part of the journey is unencrypted.');
    // The method requires the word "variant" and the exact URL on this line, and requires that
    // the address we were given is never described as the one that failed: a variant is a
    // different form of the address, fetched once.
    for (const v of failedVariants) {
      lines.push(`The variant ${v.url} answered ${v.status === null ? `nothing (${v.error ?? 'no response'})` : `HTTP ${String(v.status)}`}.`);
    }
    for (const v of refusedVariants) {
      lines.push(`The variant ${v.url} refused our client (HTTP ${String(v.status)}). ${WORDING.clientRefusedIsNotAFinding}`);
    }

    const priority: Priority | null = loops ? 'blocking' : failedVariants.length > 0 ? 'worth-fixing' : null;
    return result(redirectChain, {
      status: 'ran',
      failureReason: '',
      observation: observation({
        checkId: 'site.redirect_chain',
        area: 'SITE HEALTH',
        subject: `Redirect chain for ${ctx.requestedUrl}`,
        source: m.finalUrl ?? ctx.requestedUrl,
        seen,
        agreement: 'not-applicable',
        confidence: 'high',
        confidenceReason: 'each hop was read from the response, and each variant was fetched once and its first answer recorded',
        doesNotShow:
          'It does not show which address you intend people to land on, and a variant we did not try may behave differently. A variant was fetched once, without following its own chain.',
        evidence: {
          hops: m.hops,
          redirectCount: m.redirectCount,
          stoppedReason: m.stoppedReason,
          variants: ctx.variants,
          failedVariantCount: failedVariants.length,
          refusedVariantCount: refusedVariants.length,
          refusedVariants: refusedVariants.map((v) => ({ url: v.url, status: v.status })),
          downgrade,
        },
        now,
      }),
      findingLine: lines.join(' '),
      whatThisSuggests: null,
      nextStep: loops
        ? 'Ask whoever hosts the site to look at the redirect rules: an address that redirects to itself never reaches a page.'
        : failedVariants.length > 0
          ? 'Decide which single address you want people to use, then make every other form of it redirect to it.'
          : null,
      priority,
      planCoverageKey: priority ? 'site-health' : null,
    });
  },
};

const responseTime: CheckDefinition = {
  id: 'site.response_time',
  title: 'Response time (single sample, method stated)',
  area: 'SITE HEALTH',
  derivesFrom: 'FREE-VISIBILITY-CHECK.md, "1. Response time is one dated sample, never a comparison" (ruling Q4) — the sentence this check prints is the one the method states',
  run: ({ ctx, now }) => {
    const m = ctx.main;
    if (m.status === null) {
      return result(responseTime, {
        status: 'failed-to-run',
        failureReason: `the page did not load (${m.error?.message ?? 'no message'}), so there was no response to time`,
        observation: observation({
          checkId: 'site.response_time',
          area: 'SITE HEALTH',
          subject: `Time to load ${ctx.requestedUrl}`,
          source: ctx.requestedUrl,
          seen: WORDING.failedToRun('the response time', `the page did not load (${m.error?.message ?? 'no message'})`),
          agreement: 'not-applicable',
          confidence: 'not-verifiable',
          confidenceReason: 'nothing was observed, so there is nothing to be confident about',
          doesNotShow: 'Nothing. The check did not run.',
          evidence: {},
          now,
        }),
        findingLine: null,
        whatThisSuggests: null,
        nextStep: null,
        priority: null,
        planCoverageKey: null,
      });
    }
    const over = m.elapsedMs > SCAN_LIMITS.slowResponseThresholdMs;
    return result(responseTime, {
      status: 'ran',
      failureReason: '',
      observation: observation({
        checkId: 'site.response_time',
        area: 'SITE HEALTH',
        subject: `Time to load ${ctx.finalUrl ?? ctx.requestedUrl}`,
        source: ctx.finalUrl ?? ctx.requestedUrl,
        seen: `The final response arrived in ${String(m.elapsedMs)} ms on our single sample from this machine (the figure this scan prints alongside it is ${String(SCAN_LIMITS.slowResponseThresholdMs)} ms). One sample is not a benchmark.`,
        agreement: 'not-applicable',
        confidence: 'medium',
        confidenceReason: 'one sample from one machine: a single measurement cannot be reproduced and cannot show consistency',
        doesNotShow: WORDING.responseTimeMethod,
        evidence: {
          elapsedMs: m.elapsedMs,
          thresholdMs: SCAN_LIMITS.slowResponseThresholdMs,
          method: WORDING.responseTimeMethod,
          measurement: 'one HTTP GET, timed from request to last byte of the body, monotonic clock, on the final response of the redirect chain',
          samples: 1,
        },
        now,
      }),
      findingLine:
        `The final response arrived in ${String(m.elapsedMs)} ms on our single sample from this machine (the figure this scan prints alongside it is ${String(SCAN_LIMITS.slowResponseThresholdMs)} ms). One sample is not a benchmark.` +
        (over
          ? ` That is over the ${String(SCAN_LIMITS.slowResponseThresholdMs)} ms figure this scan prints, which is our own printed figure and not an industry standard.`
          : ''),
      whatThisSuggests: null,
      nextStep: over
        ? 'Open the site on a phone using mobile data rather than office wifi, and if it feels slow to you, ask your host what the server response time is.'
        : null,
      priority: over ? 'note' : null,
      planCoverageKey: over ? 'site-health' : null,
    });
  },
};

const linksFetched: CheckDefinition = {
  id: 'links.fetched',
  title: 'Links fetched, with the broken ones listed',
  area: 'SITE HEALTH',
  derivesFrom: 'FREE-VISIBILITY-CHECK.md:55 (click each publicly offered channel to its first step) and WORKED-EXAMPLE-visibility-check.md:245 (a broken link is reproduced and reported with what it opened); a link only JavaScript can resolve is a limit of the run and is never a broken link — FREE-VISIBILITY-CHECK.md:58 ("not verifiable from outside — state that as a limit, never as a finding") and :84 (the client "runs no JavaScript")',
  run: ({ ctx, now, flags }) => {
    const subject = `Links found on the pages we read of ${ctx.origin}`;
    if (flags.skipLinks) {
      return result(linksFetched, {
        status: 'failed-to-run',
        failureReason: 'link checking was switched off for this run (--skip-links), so no link was fetched',
        observation: observation({
          checkId: 'links.fetched',
          area: 'SITE HEALTH',
          subject,
          source: ctx.origin,
          seen: WORDING.failedToRun('the links on the pages we read', 'link checking was switched off for this run (--skip-links)'),
          agreement: 'not-applicable',
          confidence: 'not-verifiable',
          confidenceReason: 'nothing was observed, so there is nothing to be confident about',
          doesNotShow: 'Nothing. The check did not run.',
          evidence: {},
          now,
        }),
        findingLine: null,
        whatThisSuggests: null,
        nextStep: null,
        priority: null,
        planCoverageKey: null,
      });
    }
    const broken = ctx.links.filter((l) => l.broken);
    // Refusals are kept OUT of the broken list and named on their own (self-audit §8
    // item 3): the server answered, and it turned our client away, so what a visitor
    // gets from that address is not something this run observed.
    const refused = ctx.links.filter((l) => l.refused);
    const refusedClause =
      refused.length === 0
        ? ''
        : ` ${String(refused.length)} link(s) refused our client (HTTP 401/403/429/451): ${refused
            .map((l) => `${l.url} (HTTP ${String(l.status)}, linked from ${l.foundOn})`)
            .join('; ')}. ${WORDING.clientRefusedLinkIsNotABrokenLink}`;
    // The links we never fetched at all, because their target exists only after
    // JavaScript has run (Cloudflare's email protection). They are a limit of this
    // run, not a finding: fetching one returns a status for a path nobody visits, so
    // reporting it as broken would be a wrong sentence in front of a client.
    const notFollowed = ctx.notFollowedLinks;
    const notFollowedClause = notFollowed.length === 0 ? '' : ` ${WORDING.javascriptEmailLinkNotFollowed(notFollowed.length)}`;
    const brokenList = broken
      .map((l) => `${l.url} — ${l.status === null ? `no response (${l.error ?? l.stoppedReason})` : `HTTP ${String(l.status)}`} (linked from ${l.foundOn})`)
      .join('; ');
    const capped = ctx.linksCheckedCapped
      ? ` We stopped at ${String(SCAN_LIMITS.maxLinksChecked)} links (the cap this scan prints), so this is not every link on the site.`
      : '';
    const seen =
      `We fetched ${String(ctx.links.length)} of the ${String(ctx.linksFound)} distinct links found on the pages we read. ` +
      (broken.length === 0
        ? `${refused.length === 0 ? 'All of them returned a page: 0 did not.' : 'None of them failed to return a page for the link itself: 0 did.'}${capped}`
        : `${String(broken.length)} did not return a page: ${brokenList}.${capped}`) +
      refusedClause +
      notFollowedClause;

    return result(linksFetched, {
      status: 'ran',
      failureReason: '',
      observation: observation({
        checkId: 'links.fetched',
        area: 'SITE HEALTH',
        subject,
        source: ctx.origin,
        seen,
        agreement: broken.length === 0 ? 'match' : 'mismatch',
        confidence: 'high',
        confidenceReason: 'each link was fetched once and its status recorded as returned',
        doesNotShow:
          'We followed the links as a client, not as a browser: a link that works for us may fail for a visitor behind a different network, and a link that 404s for us is one we saw fail once, on the date recorded. ' +
          (notFollowed.length === 0
            ? 'Every link we found was fetched.'
            : `${String(notFollowed.length)} link(s) we found were not fetched at all, because their target is built by a script in the browser and this client executes no JavaScript: what they do when a visitor clicks them is not checked and is not claimed here (they are named in the evidence, never in the broken list).`),
        evidence: {
          linksFound: ctx.linksFound,
          linksChecked: ctx.links.length,
          notFollowedCount: notFollowed.length,
          notFollowed,
          capped: ctx.linksCheckedCapped,
          cap: SCAN_LIMITS.maxLinksChecked,
          brokenCount: broken.length,
          refusedCount: refused.length,
          refused,
          broken,
        },
        now,
      }),
      findingLine:
        ctx.links.length === 0
          ? 'No links at all were found on the pages we read, so there was nothing to check. This is not a zero from fetched links: no link was fetched, and we say so rather than reporting "0 broken".'
          : refused.length > 0 && broken.length === 0
            ? `${refusedClause} The other ${String(ctx.links.length - refused.length)} link(s) we checked returned a page (a real zero of broken links, counted).`
          : broken.length === 0
            ? `Nothing we fetched was broken: all ${String(ctx.links.length)} links we checked returned a page (a real zero, counted — not a substituted figure).${capped}${notFollowedClause}`
            : `${String(broken.length)} link(s) on the pages we read did not return a page: ${brokenList}.${capped}${notFollowedClause}`,
      whatThisSuggests: null,
      nextStep:
        ctx.links.length === 0 || broken.length === 0
          ? null
          : 'Open each address listed above yourself and either fix it or remove the link, so nobody taps it and lands nowhere.',
      priority: broken.length === 0 ? null : 'worth-fixing',
      planCoverageKey: broken.length === 0 ? null : 'site-health',
    });
  },
};

/* -------------------------------------------------------------------- clarity */

const pageTitle: CheckDefinition = {
  id: 'page.title',
  title: 'Page title: present or absent, and its length',
  area: 'CLARITY',
  derivesFrom: 'FREE-VISIBILITY-CHECK.md, "2. A title or a description is counted, in our own printed range, and never judged" (ruling Q5) — the range printed is our own scripts/verify-metadata.ts range',
  run: ({ ctx, now }) => {
    const subject = `Title of ${ctx.finalUrl ?? ctx.requestedUrl}`;
    if (!ctx.mainPage) {
      return result(pageTitle, {
        status: 'failed-to-run',
        failureReason: 'the page did not load as HTML on this run, so there was no title to read',
        observation: observation({
          checkId: 'page.title',
          area: 'CLARITY',
          subject,
          source: ctx.requestedUrl,
          seen: WORDING.failedToRun('the page title', 'the page did not load as HTML on this run'),
          agreement: 'not-applicable',
          confidence: 'not-verifiable',
          confidenceReason: 'nothing was observed, so there is nothing to be confident about',
          doesNotShow: 'Nothing. The check did not run.',
          evidence: { stoppedReason: ctx.main.stoppedReason },
          now,
        }),
        findingLine: null,
        whatThisSuggests: null,
        nextStep: null,
        priority: null,
        planCoverageKey: null,
      });
    }
    const page = ctx.mainPage;
    const base = {
      limits: { max: SCAN_LIMITS.titleMaxChars, min: SCAN_LIMITS.titleMinChars },
    };
    if (page.title === null) {
      return result(pageTitle, {
        status: 'ran',
        failureReason: '',
        observation: observation({
          checkId: 'page.title',
          area: 'CLARITY',
          subject,
          source: page.url,
          seen: 'The HTML we were served contains no <title> element at all, so no title is set for this page.',
          agreement: 'missing',
          confidence: 'high',
          confidenceReason: 'we searched the served HTML for the element and quoted the result of that search',
          doesNotShow:
            'It does not say what a search engine would show; that is the search engine\u2019s own choice, and we do not report rankings or positions.',
          evidence: { present: false, ...base },
          now,
        }),
        findingLine:
          `The page has no title element in the HTML we were served, so no title is set for this page. ${WORDING.notObservedInSearchEngine}`,
        whatThisSuggests: null,
        nextStep: 'Add a title of about 50-60 characters naming your business and the city, and give every other page its own.',
        priority: 'worth-fixing',
        planCoverageKey: 'pages-and-copy',
      });
    }
    const chars = page.titleChars;
    const over = chars > SCAN_LIMITS.titleMaxChars;
    const under = chars < SCAN_LIMITS.titleMinChars;
    return result(pageTitle, {
      status: 'ran',
      failureReason: '',
      observation: observation({
        checkId: 'page.title',
        area: 'CLARITY',
        subject,
        source: page.url,
        seen: `The title as served is "${page.title}" — ${String(chars)} characters. The range this scan prints alongside it is ${String(SCAN_LIMITS.titleMinChars)}-${String(SCAN_LIMITS.titleMaxChars)} characters.`,
        agreement: 'not-applicable',
        confidence: 'high',
        confidenceReason: 'the title was read from the served HTML and its length counted, not estimated',
        doesNotShow:
          'A length is not a ranking factor we can measure, and a title over the range may be a deliberate choice. We report the count, not a penalty.',
        evidence: { present: true, title: page.title, chars, ...base, over, under },
        now,
      }),
      findingLine: over
        ? `The page title is ${String(chars)} characters, over the ${String(SCAN_LIMITS.titleMaxChars)}-character ceiling this scan prints, so part of it may be cut short where a title is shown. ${WORDING.notObservedInSearchEngine}`
        : under
          ? `The page title is ${String(chars)} characters, shorter than the ${String(SCAN_LIMITS.titleMinChars)}-character floor this scan prints, so it carries little about the business.`
          : `The page title is set, ${String(chars)} characters, inside the ${String(SCAN_LIMITS.titleMinChars)}-${String(SCAN_LIMITS.titleMaxChars)}-character range this scan prints: "${page.title}".`,
      whatThisSuggests: null,
      nextStep: over
        ? 'Shorten the title to what matters most and keep the rest for the description.'
        : under
          ? 'Add the city and what your business does to the title.'
          : null,
      priority: over || under ? 'note' : null,
      planCoverageKey: over || under ? 'pages-and-copy' : null,
    });
  },
};

const pageDescription: CheckDefinition = {
  id: 'page.meta_description',
  title: 'Meta description: present or absent, and its length',
  area: 'CLARITY',
  derivesFrom: 'FREE-VISIBILITY-CHECK.md, "2. A title or a description is counted, in our own printed range, and never judged" (ruling Q5) — the range printed is our own scripts/verify-metadata.ts range',
  run: ({ ctx, now }) => {
    const subject = `Meta description of ${ctx.finalUrl ?? ctx.requestedUrl}`;
    if (!ctx.mainPage) {
      return result(pageDescription, {
        status: 'failed-to-run',
        failureReason: 'the page did not load as HTML on this run, so there was no description to read',
        observation: observation({
          checkId: 'page.meta_description',
          area: 'CLARITY',
          subject,
          source: ctx.requestedUrl,
          seen: WORDING.failedToRun('the meta description', 'the page did not load as HTML on this run'),
          agreement: 'not-applicable',
          confidence: 'not-verifiable',
          confidenceReason: 'nothing was observed, so there is nothing to be confident about',
          doesNotShow: 'Nothing. The check did not run.',
          evidence: { stoppedReason: ctx.main.stoppedReason },
          now,
        }),
        findingLine: null,
        whatThisSuggests: null,
        nextStep: null,
        priority: null,
        planCoverageKey: null,
      });
    }
    const page = ctx.mainPage;
    const limits = { max: SCAN_LIMITS.descriptionMaxChars, min: SCAN_LIMITS.descriptionMinChars };
    if (page.metaDescription === null) {
      return result(pageDescription, {
        status: 'ran',
        failureReason: '',
        observation: observation({
          checkId: 'page.meta_description',
          area: 'CLARITY',
          subject,
          source: page.url,
          seen: 'The HTML we were served contains no meta description element at all.',
          agreement: 'missing',
          confidence: 'high',
          confidenceReason: 'we searched the served HTML for the element and quoted the result of that search',
          doesNotShow:
            'Whether a search engine writes its own description instead: it usually can, and we do not report what any search engine showed.',
          evidence: { present: false, limits },
          now,
        }),
        findingLine:
          `There is no description set for the page in the HTML we were served. ${WORDING.notObservedInSearchEngine}`,
        whatThisSuggests: null,
        nextStep:
          'Write a description of about 120-155 characters saying what your business does, who for and where, and put it on every page.',
        priority: 'worth-fixing',
        planCoverageKey: 'pages-and-copy',
      });
    }
    const chars = page.metaDescriptionChars;
    const over = chars > SCAN_LIMITS.descriptionMaxChars;
    const under = chars < SCAN_LIMITS.descriptionMinChars;
    return result(pageDescription, {
      status: 'ran',
      failureReason: '',
      observation: observation({
        checkId: 'page.meta_description',
        area: 'CLARITY',
        subject,
        source: page.url,
        seen: `The description as served is "${page.metaDescription}" — ${String(chars)} characters. The range this scan prints alongside it is ${String(SCAN_LIMITS.descriptionMinChars)}-${String(SCAN_LIMITS.descriptionMaxChars)} characters.`,
        agreement: 'not-applicable',
        confidence: 'high',
        confidenceReason: 'the description was read from the served HTML and its length counted, not estimated',
        doesNotShow:
          'Whether a search engine uses this text or replaces it. We report what the page serves, not what any engine displayed.',
        evidence: { present: true, description: page.metaDescription, chars, limits, over, under },
        now,
      }),
      findingLine: over
        ? `The page description is ${String(chars)} characters, over the ${String(SCAN_LIMITS.descriptionMaxChars)}-character ceiling this scan prints, so the end of it may be cut short where a description is shown. ${WORDING.notObservedInSearchEngine}`
        : under
          ? `The page description is ${String(chars)} characters, shorter than the ${String(SCAN_LIMITS.descriptionMinChars)}-character floor this scan prints.`
          : `The page description is set, ${String(chars)} characters, inside the ${String(SCAN_LIMITS.descriptionMinChars)}-${String(SCAN_LIMITS.descriptionMaxChars)}-character range this scan prints.`,
      whatThisSuggests: null,
      nextStep: over
        ? 'Trim the description so the whole of it can be shown.'
        : under
          ? 'Add what you do, who it is for and where you are.'
          : null,
      priority: over || under ? 'note' : null,
      planCoverageKey: over || under ? 'pages-and-copy' : null,
    });
  },
};

const fixedElements: CheckDefinition = {
  id: 'clarity.fixed_elements',
  title: 'Fixed elements in the served HTML: name, address and hours',
  area: 'CLARITY',
  derivesFrom:
    'FREE-VISIBILITY-CHECK.md:53-54 (the clarity pass marks each fixed element present/absent/present-but-not-on-first-screen). The viewport half of that pass is NOT done by this engine and is stated in the fixed words the method gives for the skipped mobile half (ruling Q9)',
  run: ({ ctx, now }) => {
    const page = ctx.mainPage;
    const subject = `Fixed elements served on ${ctx.finalUrl ?? ctx.requestedUrl}`;
    if (!page) {
      return result(fixedElements, {
        status: 'failed-to-run',
        failureReason: 'the page did not load as HTML on this run, so no element could be looked for',
        observation: observation({
          checkId: 'clarity.fixed_elements',
          area: 'CLARITY',
          subject,
          source: ctx.requestedUrl,
          seen: WORDING.failedToRun('the name, address and hours in the served HTML', 'the page did not load as HTML on this run'),
          agreement: 'not-applicable',
          confidence: 'not-verifiable',
          confidenceReason: 'nothing was observed, so there is nothing to be confident about',
          doesNotShow: 'Nothing. The check did not run.',
          evidence: {},
          now,
        }),
        findingLine: null,
        whatThisSuggests: null,
        nextStep: null,
        priority: null,
        planCoverageKey: null,
      });
    }
    const names = declaredNames(page);
    const addresses = [...page.addressCandidatesInText, ...page.jsonLdAddresses];
    const hours = page.hoursMentions;
    const present: string[] = [];
    const absent: string[] = [];
    (names.length > 0 ? present : absent).push('your business name');
    (addresses.length > 0 ? present : absent).push('an address');
    (hours.length > 0 ? present : absent).push('hours text');
    const quote = (v: string) => `"${v.length > 90 ? `${v.slice(0, 90)}\u2026` : v}"`;

    return result(fixedElements, {
      status: 'ran',
      failureReason: '',
      observation: observation({
        checkId: 'clarity.fixed_elements',
        area: 'CLARITY',
        subject,
        source: page.url,
        seen:
          `In the HTML we were served for the home page: ${present.length > 0 ? `${present.join(', ')} present` : 'nothing present'}` +
          `${absent.length > 0 ? `; ${absent.join(', ')} absent from it` : ''}.` +
          (names[0] ? ` Name read as ${quote(names[0].value)} (${names[0].where}).` : '') +
          (hours[0] ? ` Hours text read as ${quote(hours[0])}.` : ''),
        agreement: absent.length === 0 ? 'match' : 'missing',
        confidence: 'medium',
        confidenceReason:
          'read from the served HTML by pattern matching, and we ran no browser: a value drawn by JavaScript is not seen, and "in the served HTML" is not the same as "on the first screen"',
        doesNotShow:
          'Where any of this appears on a screen. We have no viewport, so we cannot say what is or is not on a phone\u2019s first screen — that part of the method\u2019s clarity pass is not done here.',
        evidence: {
          namesPresent: names,
          addressCandidates: addresses,
          hoursMentions: hours,
          present,
          absent,
          textLength: page.textLength,
        },
        now,
      }),
      findingLine:
        absent.length === 0
          ? `The home page HTML we were served carries ${present.join(', ')} (quoted above). We cannot say where on the screen any of it appears.`
          : `The home page HTML we were served does not carry ${absent.join(' or ')} anywhere in it${present.length > 0 ? `, though it does carry ${present.join(' and ')}` : ''}.`,
      whatThisSuggests: null,
      nextStep:
        absent.length === 0
          ? null
          : `Put ${absent.join(' and ')} on the home page itself, so someone who lands there sees them without opening a menu.`,
      priority: absent.length > 0 ? 'worth-fixing' : null,
      planCoverageKey: absent.length > 0 ? 'pages-and-copy' : null,
    });
  },
};

/* --------------------------------------------------------- getting in touch */

const phonePath: CheckDefinition = {
  id: 'contact.phone_path',
  title: 'Telephone path: a tel: link, or only text',
  area: 'GET IN TOUCH',
  derivesFrom:
    'FREE-VISIBILITY-CHECK.md:55 (every publicly offered channel: telephone, form, online booking, text/portal, hours and a published address a customer is invited to come to) and WORKED-EXAMPLE-visibility-check.md:247 (W19: the number printed as plain text, not a tap-to-call link)',
  run: ({ ctx, now }) => {
    const subject = `Telephone path in the HTML of the pages we read (${String(ctx.allPages.length)})`;
    if (ctx.allPages.length === 0) {
      return result(phonePath, {
        status: 'failed-to-run',
        failureReason: 'no page of the business\u2019s own site loaded as HTML, so no telephone path could be looked for',
        observation: observation({
          checkId: 'contact.phone_path',
          area: 'GET IN TOUCH',
          subject,
          source: ctx.requestedUrl,
          seen: WORDING.failedToRun('the telephone path', 'no page loaded as HTML on this run'),
          agreement: 'not-applicable',
          confidence: 'not-verifiable',
          confidenceReason: 'nothing was observed, so there is nothing to be confident about',
          doesNotShow: 'Nothing. The check did not run.',
          evidence: {},
          now,
        }),
        findingLine: null,
        whatThisSuggests: null,
        nextStep: null,
        priority: null,
        planCoverageKey: null,
      });
    }
    const telLinks = [...new Set(ctx.allPages.flatMap((p) => p.telLinks))];
    const numbersInText = [...new Set(ctx.allPages.flatMap((p) => p.phoneNumbersInText))];
    // Ruling C: a telephone number declared in the page's machine-readable structured
    // data IS a number the HTML we were served carried. It is read here as the third
    // source, it counts as FOUND, and it defeats the telephone half of the
    // no-channel test — so the sentence that says no telephone number appears in the
    // HTML we read can never be reached while this list is not empty.
    const structuredNumbers = [...new Set(ctx.allPages.flatMap((p) => p.jsonLdTelephones))];
    const homeTel = ctx.mainPage?.telLinks ?? [];
    const seen =
      telLinks.length > 0
        ? `A tap-to-call link is present in the HTML we were served: tel:${telLinks[0]}${telLinks.length > 1 ? ` (and ${String(telLinks.length - 1)} more)` : ''}${homeTel.length > 0 ? ', including on the home page' : ', but not on the home page'}.`
        : numbersInText.length > 0
          ? `No tel: link appears in the HTML we were served, but a telephone number is printed as text: ${numbersInText.slice(0, 3).join(', ')}.`
          : structuredNumbers.length > 0
            ? `The telephone number appears only in the page's machine-readable structured data (JSON-LD), and in neither the page's text nor a link that dials it. Declared there: ${structuredNumbers.slice(0, 3).join(', ')}.`
            : 'No telephone number and no tap-to-call link appears anywhere in the HTML we read: not in the page\u2019s text, not in a link that dials it, and not in the page\u2019s machine-readable structured data.';

    const noPhone = telLinks.length === 0 && numbersInText.length === 0 && structuredNumbers.length === 0;
    const structuredOnly = telLinks.length === 0 && numbersInText.length === 0 && structuredNumbers.length > 0;
    const textOnly = telLinks.length === 0 && numbersInText.length > 0;
    // Ruling E and rule (f): this check reads ONE channel of the no-channel test,
    // so it never awards `blocking` from it. Where the telephone alone is absent and
    // the run found another channel it could use — a form, or a booking link that
    // loaded — the telephone observation is `worth-fixing`, and the phone action
    // survives. Where nothing about the channels could be observed (no page loaded),
    // the check does not run at all and no label is assigned.
    const otherChannel =
      ctx.booking.some((b) => b.loaded) ||
      ctx.allPages.some((p) => p.forms.some((f) => f.inputCount > 0 || f.hasTextarea));
    const label: Priority | null = structuredOnly || textOnly || (noPhone && otherChannel) ? 'worth-fixing' : null;
    return result(phonePath, {
      status: 'ran',
      failureReason: '',
      observation: observation({
        checkId: 'contact.phone_path',
        area: 'GET IN TOUCH',
        subject,
        source: ctx.mainPage?.url ?? ctx.origin,
        seen,
        agreement: noPhone ? 'missing' : 'match',
        confidence: noPhone || textOnly ? 'medium' : 'high',
        confidenceReason:
          noPhone || textOnly
            ? 'absence was searched for across the pages we read, in the page text, in a link that dials and in the page\u2019s structured data, and we ran no browser: a number drawn by JavaScript, or held in an image, is not seen'
            : 'the tel: link was read from the served HTML',
        doesNotShow:
          'Whether anyone answers the number. That is not verifiable from outside: we did not call, because a test call takes a line a customer may be trying to reach.',
        evidence: {
          telLinks,
          numbersInText,
          jsonLdTelephones: structuredNumbers,
          otherChannelFound: otherChannel,
          pagesRead: ctx.allPages.map((p) => p.url),
          onHomePage: homeTel.length > 0,
        },
        now,
      }),
      findingLine: noPhone
        ? 'No telephone number and no tap-to-call link appears anywhere in the HTML we read: not in the page\u2019s text, not in a link that dials it, and not in the page\u2019s machine-readable structured data.'
        : structuredOnly
          ? `The number appears only in the page\u2019s machine-readable structured data (JSON-LD), and in neither the page\u2019s text nor a link that dials it (${structuredNumbers.slice(0, 3).join(', ')}), so a reader looking at the page cannot see it and a phone cannot dial it in one tap.`
          : textOnly
            ? `The number appears as plain text (${numbersInText.slice(0, 3).join(', ')}), not as a link that dials it, so on a phone it has to be copied by hand.`
            : `The phone number is a tap-to-call link in the served HTML${homeTel.length > 0 ? ', on the home page among others' : ', though not on the home page'}.`,
      whatThisSuggests: null,
      nextStep: noPhone
        ? otherChannel
          ? 'Add your telephone number to the home page and to the contact page, as a tap-to-call link.'
          : null
        : structuredOnly
          ? 'Put the number your page already declares in its structured data where a reader can see it, as a tap-to-call link.'
          : textOnly
            ? 'Make the number a tap-to-call link everywhere it appears, so a phone can dial it in one tap.'
            : null,
      priority: label,
      planCoverageKey: label ? 'contact-path' : null,
    });
  },
};

const appointmentPath: CheckDefinition = {
  id: 'appointment.path',
  title: 'Getting-in-touch path: booking link, form, or request text',
  area: 'GET IN TOUCH',
  derivesFrom:
    'FREE-VISIBILITY-CHECK.md:55-57 (every publicly offered channel, each clicked to its first step only) and WORKED-EXAMPLE-visibility-check.md:245-246 (W17 a booking link that opened a 404; W18 a form whose first step loaded)',
  run: ({ ctx, now }) => {
    const subject = `Appointment path offered by ${ctx.origin}`;
    const booking = ctx.booking;
    const formsWithFields = ctx.allPages
      .flatMap((p) => p.forms.map((f) => ({ page: p.url, form: f })))
      .filter((f) => f.form.inputCount > 0 || f.form.hasTextarea);
    const phrases = [...new Set(ctx.allPages.flatMap((p) => p.appointmentPhrases))];
    if (ctx.allPages.length === 0) {
      return result(appointmentPath, {
        status: 'failed-to-run',
        failureReason: 'no page of the business\u2019s own site loaded as HTML, so the way to get in touch could be looked for',
        observation: observation({
          checkId: 'appointment.path',
          area: 'GET IN TOUCH',
          subject,
          source: ctx.requestedUrl,
          seen: WORDING.failedToRun('the way to get in touch', 'no page loaded as HTML on this run'),
          agreement: 'not-applicable',
          confidence: 'not-verifiable',
          confidenceReason: 'nothing was observed, so there is nothing to be confident about',
          doesNotShow: 'Nothing. The check did not run.',
          evidence: {},
          now,
        }),
        findingLine: null,
        whatThisSuggests: null,
        nextStep: null,
        priority: null,
        planCoverageKey: null,
      });
    }

    // A booking host that refused OUR CLIENT (401/403/429/451) is not a booking path that
    // failed to load: it answered, and it turned this client away (self-audit section 8 item 3,
    // the same rule `links.fetched` applies). Such a link is kept OUT of the broken list, named
    // on its own, and awards no priority label and no step -- what a visitor gets from that
    // address is not something this run observed.
    const refusedBooking = booking.filter((b) => b.refused);
    const brokenBooking = booking.filter((b) => !b.loaded && !b.refused);
    const workingBooking = booking.filter((b) => b.loaded);
    const refusedBookingClause =
      refusedBooking.length === 0
        ? ''
        : `${String(refusedBooking.length)} booking link(s) refused our client (HTTP 401/403/429/451): ${refusedBooking
            .map((b) => `${b.url} (HTTP ${String(b.status)})`)
            .join('; ')}. ${WORDING.clientRefusedLinkIsNotABrokenLink}`;
    // The no-channel test is ONE test of three channels (rule (f)), not a blocking
    // shape (vertical ruling 2): this is the pass that reads all three. The telephone
    // term is read from the page's text, from a link that dials it AND from the page's
    // machine-readable structured data (ruling C), so a number declared only in
    // JSON-LD defeats it.
    const telLinks = [...new Set(ctx.allPages.flatMap((p) => p.telLinks))];
    const numbersInText = [...new Set(ctx.allPages.flatMap((p) => p.phoneNumbersInText))];
    const structuredNumbers = [...new Set(ctx.allPages.flatMap((p) => p.jsonLdTelephones))];
    const noPhoneAnywhere = telLinks.length === 0 && numbersInText.length === 0 && structuredNumbers.length === 0;
    const parts: string[] = [];
    if (noPhoneAnywhere) {
      parts.push(
        'No telephone number and no tap-to-call link appears anywhere in the HTML we read: not in the page\u2019s text, not in a link that dials it, and not in the page\u2019s machine-readable structured data.',
      );
    }
    if (booking.length > 0) {
      parts.push(
        `${String(booking.length)} link(s) on the pages we read look like a booking path, and we opened each to its first step only: ` +
          booking
            .map((b) => `${b.url} — ${b.status === null ? `no response (${b.error ?? b.stoppedReason})` : `HTTP ${String(b.status)}`}`)
            .join('; '),
      );
    }
    if (refusedBooking.length > 0) parts.push(refusedBookingClause.trim());
    parts.push(
      formsWithFields.length > 0
        ? `A form with ${String(formsWithFields[0]?.form.inputCount ?? 0)} input(s)${formsWithFields[0]?.form.hasTextarea ? ' and a free-text field' : ''} is present on ${String(formsWithFields[0]?.page ?? 'a page we read')}.`
        : 'No form was found on the pages we read.',
    );
    // Ruling D: a printed phrase asking the reader to book an appointment is NOT a
    // booking path. It is quoted here as what the page says, it never supplies the
    // booking half of the no-channel test, and it never prevents that test from
    // being met — so it is deliberately absent from every test below.
    if (phrases.length > 0) parts.push(`The page says: ${phrases.map((p) => `"${p}"`).join(' / ')}`);

    const hasBookingOrForm = booking.length > 0 || formsWithFields.length > 0;
    // The one no-channel test, evaluated once, by the pass that reads all three channels.
    const noChannelObserved = noPhoneAnywhere && booking.length === 0 && formsWithFields.length === 0;
    // Vertical ruling 2: the absence of every contact channel is never blocking. Where
    // the same HTML also publishes a way to come to the business — an address or
    // opening hours, the fields `clarity.fixed_elements` already reads — the
    // observation is `note`, because a visit is a way to get in touch. The signal is
    // read from address and hours only, never from a printed phrase (ruling D, below).
    const wayToVisit = ctx.allPages.some(
      (p) =>
        p.addressCandidatesInText.length > 0 || p.jsonLdAddresses.length > 0 || p.hoursMentions.length > 0,
    );
    // Ruling B: a booking link we were offered that did not reach a booking page is
    // ALWAYS worth-fixing and never blocking, whether or not another route works and
    // whether or not it is the only booking link — a booking path did appear in the
    // HTML we read, so the conjunction's third test fails.
    // Residual G (flagged, not ruled): the form-present-and-no-booking-link row below
    // still fires on the absent booking link alone, while the clause it cites needs
    // the reply expectation to be missing. Left exactly as it was; the lead owns it.
    const worst: Priority | null =
      brokenBooking.length > 0 || (formsWithFields.length > 0 && booking.length === 0)
        ? 'worth-fixing'
        : noChannelObserved && wayToVisit
          ? 'note'
          : null;

    const lines: string[] = [];
    if (brokenBooking.length > 0) {
      lines.push(
        `A booking link we were offered did not reach a booking page: ${brokenBooking
          .map((b) => `${b.url} answered ${b.status === null ? `nothing (${b.error ?? b.stoppedReason})` : `HTTP ${String(b.status)}`}`)
          .join('; ')}. We went no further and submitted nothing.`,
      );
    }
    if (refusedBooking.length > 0) {
      // The same clause `links.fetched` writes for a refused link, so one shape is described
      // in one way wherever it appears. It names the refusal, says the link is not listed as
      // broken, and leaves the label at null: no part of this sentence is about the business.
      lines.push(refusedBookingClause.trim());
    }
    if (workingBooking.length > 0) {
      lines.push(`The booking link ${workingBooking[0]?.url ?? ''} loaded (HTTP ${String(workingBooking[0]?.status ?? '')}); we did not submit anything on it.`);
    }
    if (booking.length === 0 && formsWithFields.length > 0) {
      lines.push(
        `There is no online-booking link we could find, but there is a form on ${String(formsWithFields[0]?.page ?? 'a page')} with ${String(formsWithFields[0]?.form.inputCount ?? 0)} field(s); we did not fill it in.`,
      );
    }
    if (noChannelObserved) {
      lines.push(WORDING.walkinNoChannelObserved);
      if (wayToVisit) lines.push(WORDING.walkinWayToVisitNote);
    }
    if (booking.length === 0 && formsWithFields.length === 0 && phrases.length > 0) {
      lines.push('The page talks about requesting an appointment, but no link or form for doing it was in the HTML we read.');
    }
    // A link Cloudflare's email protection has rewritten is a way to write to the
    // business that this client cannot follow at all. It is named here as the thing we
    // could not check, and it is never counted as a telephone path, a booking path or
    // a form, and never as a claim that anyone reads the email.
    const obfuscatedEmailLinks = ctx.notFollowedLinks;
    if (obfuscatedEmailLinks.length > 0) {
      lines.push(WORDING.javascriptEmailContactPath(obfuscatedEmailLinks.length));
    }

    return result(appointmentPath, {
      status: 'ran',
      failureReason: '',
      observation: observation({
        checkId: 'appointment.path',
        area: 'GET IN TOUCH',
        subject,
        source: ctx.mainPage?.url ?? ctx.origin,
        seen: parts.join(' '),
        agreement: !hasBookingOrForm ? 'missing' : brokenBooking.length > 0 ? 'mismatch' : 'match',
        confidence: !hasBookingOrForm ? 'medium' : 'high',
        confidenceReason: !hasBookingOrForm
          ? 'absence was searched for in the served HTML, and we ran no browser: a booking widget drawn by JavaScript is not seen'
          : 'each link was opened to its first step and its status read from the response',
        doesNotShow:
          'Whether anyone reads the form or answers a booking request: not verifiable from outside. We submitted nothing, so a form that loads tells us it loads and nothing more.',
        evidence: {
          bookingLinksFound: booking,
          forms: formsWithFields,
          appointmentPhrases: phrases,
          // The no-channel test's three terms, recorded so the test is checkable rather
          // than asserted: the telephone term is read from all three sources.
          telephoneTerm: {
            telLinks,
            numbersInText,
            jsonLdTelephones: structuredNumbers,
            foundAnywhere: !noPhoneAnywhere,
          },
          noChannelObserved,
          wayToVisit,
          refusedBookingCount: refusedBooking.length,
          refusedBooking,
          openedToFirstStepOnly: true,
          submitted: false,
          // Never one of the three paths the ladder's "no path" clause is about; named
          // so a reader (and the harness) can see exactly what was not followed.
          notFollowedLinks: obfuscatedEmailLinks,
        },
        now,
      }),
      findingLine: lines.join(' '),
      whatThisSuggests: null,
      nextStep:
        brokenBooking.length > 0
          ? 'Open the booking link yourself on a phone and either fix what it opens or take the link off the page until it works.'
          : !hasBookingOrForm
            ? wayToVisit
              ? 'If you want people to call, message or book as well as visit, add one obvious way to do it — a tap-to-call number, a booking link, or a short form — to the home page.'
              : null
            : booking.length === 0 && formsWithFields.length > 0
              ? 'Tell people on the form how long a reply takes, if you track it, so nobody wonders whether it was received.'
              : null,
      priority: worst,
      planCoverageKey: worst ? 'contact-path' : null,
    });
  },
};

/* -------------------------------------------------------------- discoverability */

const robotsTxt: CheckDefinition = {
  id: 'crawl.robots_txt',
  title: 'robots.txt fetched, with its status',
  area: 'DISCOVERABILITY',
  derivesFrom:
    'FREE-VISIBILITY-CHECK.md, "5. robots.txt and sitemap.xml belong to discoverability, as crawl facts" (ruling Q8)',
  run: ({ ctx, now }) => {
    const r = ctx.robots;
    const subject = `GET ${r.url}`;
    if (r.status === null) {
      return result(robotsTxt, {
        status: 'failed-to-run',
        failureReason: `the request for robots.txt failed (${r.error ?? r.stoppedReason})`,
        observation: observation({
          checkId: 'crawl.robots_txt',
          area: 'DISCOVERABILITY',
          subject,
          source: r.url,
          seen: WORDING.failedToRun('robots.txt', `the request failed (${r.error ?? r.stoppedReason})`),
          agreement: 'not-applicable',
          confidence: 'not-verifiable',
          confidenceReason: 'nothing was observed, so there is nothing to be confident about',
          doesNotShow: 'Nothing. The check did not run.',
          evidence: { stoppedReason: r.stoppedReason },
          now,
        }),
        findingLine: null,
        whatThisSuggests: null,
        nextStep: null,
        priority: null,
        planCoverageKey: null,
      });
    }
    const disallowAll = r.status === 200 && r.body !== null && /^\s*disallow\s*:\s*\/\s*$/im.test(r.body) && !/^\s*allow\s*:/im.test(r.body);
    const seen =
      r.status === 200
        ? `${r.url} answered HTTP 200 (${String(r.bytes ?? 0)} bytes)${disallowAll ? '. It carries a "Disallow: /" rule and no Allow rule, which asks crawlers not to read any of the site' : ''}.`
        : `${r.url} answered HTTP ${String(r.status)}: no robots.txt is published.`;
    return result(robotsTxt, {
      status: 'ran',
      failureReason: '',
      observation: observation({
        checkId: 'crawl.robots_txt',
        area: 'DISCOVERABILITY',
        subject,
        source: r.url,
        seen,
        agreement: r.status === 200 ? 'match' : 'missing',
        confidence: 'high',
        confidenceReason: 'the file was fetched and its status and first rule read from the response',
        doesNotShow:
          'What a crawler will do with it. A robots.txt is a request, and whether a given crawler obeys it is that crawler\u2019s behaviour, which we cannot see.',
        evidence: {
          status: r.status,
          bytes: r.bytes,
          contentType: r.contentType,
          disallowAll,
          body: r.body === null ? null : r.body.slice(0, 2_000),
        },
        now,
      }),
      findingLine:
        r.status === 200
          ? `robots.txt is published at ${r.url} (HTTP 200, ${String(r.bytes ?? 0)} bytes)${disallowAll ? ' and it asks crawlers not to read any of the site ("Disallow: /" with no Allow rule)' : ''}.`
          : `There is no robots.txt at ${r.url} (HTTP ${String(r.status)}), so nothing there tells a crawler anything either way.`,
      whatThisSuggests: WORDING.robotsCrawlFact,
      nextStep: disallowAll
        ? 'Check that "Disallow: /" is what you intend: as published it asks crawlers to stay out of the whole site.'
        : null,
      // ladder: note — "a robots.txt or sitemap.xml that is absent" (ruling Q8);
      // ladder: worth-fixing — "Disallow: /" is not listed, admitted by extension.
      priority: disallowAll ? 'worth-fixing' : r.status === 200 ? null : 'note',
      planCoverageKey: disallowAll ? 'pages-and-copy' : null,
    });
  },
};

const sitemapXml: CheckDefinition = {
  id: 'crawl.sitemap_xml',
  title: 'sitemap.xml fetched, with its status',
  area: 'DISCOVERABILITY',
  derivesFrom:
    'FREE-VISIBILITY-CHECK.md, "5. robots.txt and sitemap.xml belong to discoverability, as crawl facts" (ruling Q8)',
  run: ({ ctx, now }) => {
    const s = ctx.sitemap;
    const subject = `GET ${s.url}`;
    if (s.status === null) {
      return result(sitemapXml, {
        status: 'failed-to-run',
        failureReason: `the request for a sitemap failed (${s.error ?? s.stoppedReason})`,
        observation: observation({
          checkId: 'crawl.sitemap_xml',
          area: 'DISCOVERABILITY',
          subject,
          source: s.url,
          seen: WORDING.failedToRun('sitemap.xml', `the request failed (${s.error ?? s.stoppedReason})`),
          agreement: 'not-applicable',
          confidence: 'not-verifiable',
          confidenceReason: 'nothing was observed, so there is nothing to be confident about',
          doesNotShow: 'Nothing. The check did not run.',
          evidence: { stoppedReason: s.stoppedReason },
          now,
        }),
        findingLine: null,
        whatThisSuggests: null,
        nextStep: null,
        priority: null,
        planCoverageKey: null,
      });
    }
    const urlCount = s.body ? (s.body.match(/<loc>/gi) ?? []).length : 0;
    const declared = ctx.sitemapDeclaredInRobots;
    const seen =
      s.status === 200
        ? `${s.url} answered HTTP 200 (${String(s.bytes ?? 0)} bytes) and lists ${String(urlCount)} address(es)${urlCount === 0 ? ' — we counted no <loc> entries in it' : ''}.`
        : `${s.url} answered HTTP ${String(s.status)}: no sitemap is published at that address.${declared ? ` robots.txt names ${declared}.` : ''}`;
    return result(sitemapXml, {
      status: 'ran',
      failureReason: '',
      observation: observation({
        checkId: 'crawl.sitemap_xml',
        area: 'DISCOVERABILITY',
        subject,
        source: s.url,
        seen,
        agreement: s.status === 200 ? 'match' : 'missing',
        confidence: 'high',
        confidenceReason: 'the file was fetched and its status and entry count read from the response',
        doesNotShow:
          'Whether a search engine has read it, or how many of those addresses it has indexed: that is not public information we can see.',
        evidence: {
          status: s.status,
          bytes: s.bytes,
          contentType: s.contentType,
          locCount: urlCount,
          declaredInRobots: declared,
          bodyStart: s.body === null ? null : s.body.slice(0, 1_000),
        },
        now,
      }),
      findingLine:
        s.status === 200
          ? `A sitemap is published at ${s.url} (HTTP 200, ${String(s.bytes ?? 0)} bytes, ${String(urlCount)} address(es) listed).`
          : `There is no sitemap at ${s.url} (HTTP ${String(s.status)}), so there is no list at that address for a crawler to read besides the links on your pages.`,
      whatThisSuggests: WORDING.sitemapCrawlFact,
      nextStep: s.status === 200 ? null : 'Publish a sitemap listing the pages you want read, and name it in robots.txt.',
      priority: s.status === 200 ? null : 'note',
      planCoverageKey: s.status === 200 ? null : 'pages-and-copy',
    });
  },
};

/* ------------------------------------------------------------------ identity */

function normaliseFieldValue(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9+]/g, '');
}

/**
 * A telephone number is compared by its digits, never by how it is written: "+12103432173",
 * "12103432173", "201 343 2173" and "(210) 343-2173" are one number in four formats, and
 * a raw-string comparison reported them as a disagreement on a live scan. A US number
 * written with its country code is the same number as the one without it, so a leading 1
 * on an 11-digit number is dropped before comparing. Genuinely different digits stay
 * different.
 */
function normalisePhoneValue(value: string): string {
  const digits = value.replace(/\D+/g, '');
  return digits.length === 11 && digits.startsWith('1') ? digits.slice(1) : digits;
}

/**
 * A street address is compared on what identifies the premises — the street number, the
 * street name and the unit — never on how the rest of it is written. "21750 Hardy Oak
 * Blvd., Suite 9, San Antonio TX" and "21750 Hardy Oak Blvd., Suite 9 San Antonio , TX
 * 78258" are one address in two renderings, and a raw-string comparison reported them as
 * a disagreement on a live scan. Punctuation, spacing and case are dropped, a trailing
 * city, state and ZIP are not part of the key, "Suite"/"Ste"/"Unit"/"#" all read as the
 * same unit marker, and a spelled-out street suffix equals its abbreviation. A different
 * street number, street name or unit still differs.
 */
const ADDRESS_SUFFIX: Record<string, string> = {
  street: 'street',
  st: 'street',
  avenue: 'avenue',
  ave: 'avenue',
  boulevard: 'boulevard',
  blvd: 'boulevard',
  road: 'road',
  rd: 'road',
  drive: 'drive',
  dr: 'drive',
  lane: 'lane',
  ln: 'lane',
  court: 'court',
  ct: 'court',
  place: 'place',
  pl: 'place',
  parkway: 'parkway',
  pkwy: 'parkway',
  highway: 'highway',
  hwy: 'highway',
  circle: 'circle',
  cir: 'circle',
  terrace: 'terrace',
  ter: 'terrace',
  trail: 'trail',
  trl: 'trail',
  square: 'square',
  sq: 'square',
  way: 'way',
};

const ADDRESS_UNIT_MARKERS = new Set(['suite', 'ste', 'unit', 'apt', 'apartment', 'bldg', 'building', 'floor', 'fl', 'rm', 'room']);

/** Two-letter US state and territory abbreviations, used only to drop a trailing state. */
const US_STATE_ABBRS = new Set(
  ('al ak az ar ca co ct de dc fl ga hi id il in ia ks ky la me md ma mi mn ms mo mt ne nv nh nj nm ny nc nd oh ok or pa ri sc sd tn tx ut vt va wa wv wi wy pr vi gu as mp').split(' '),
);

type AddressParts = { number: string; street: string; unit: string };

/** The identifying parts of a written address, or null when it carries no street number. */
function addressParts(value: string): AddressParts | null {
  // A ZIP is never part of the street, so it goes before anything is read.
  const withoutZip = value.replace(/\b\d{5}(?:-\d{4})?\s*$/, ' ');
  // "#9" is a unit written without a word; it becomes one marker before tokenising.
  const tokens = withoutZip
    .toLowerCase()
    .replace(/#/g, ' suite ')
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 0);
  const numberAt = tokens.findIndex((t) => /^\d+[a-z]?$/.test(t));
  if (numberAt < 0) return null;
  const number = tokens[numberAt] ?? '';
  const rest = tokens.slice(numberAt + 1);
  const street: string[] = [];
  let unit = '';
  let foundSuffix = false;
  for (let i = 0; i < rest.length; i += 1) {
    const token = rest[i] ?? '';
    if (ADDRESS_UNIT_MARKERS.has(token)) {
      // The unit is the token after the marker; anything beyond it (a city, a state, a
      // ZIP) does not identify the premises and is not compared.
      unit = rest[i + 1] ?? '';
      break;
    }
    const suffix = ADDRESS_SUFFIX[token];
    if (suffix) {
      street.push(suffix);
      foundSuffix = true;
      if (ADDRESS_UNIT_MARKERS.has(rest[i + 1] ?? '')) unit = rest[i + 2] ?? '';
      break;
    }
    street.push(token);
  }
  // With no recognised suffix the street name runs to the end of the tokens, so a
  // trailing state abbreviation is dropped here instead.
  if (!foundSuffix) {
    while (street.length > 1) {
      const last = street[street.length - 1] ?? '';
      if (!US_STATE_ABBRS.has(last)) break;
      street.pop();
    }
  }
  if (street.length === 0) return null;
  return { number, street: street.join(' '), unit };
}

type FieldValue = { value: string; pages: string[] };

/**
 * Addresses grouped by the premises they identify — street number and street name. A page
 * that writes the building without its unit has not contradicted a page that writes the
 * unit: the same premises is named, less precisely. So those two renderings count as one
 * value, shown as the rendering that states the unit, and the pages of both are recorded.
 * Two different units in one building stay two values, and a different street stays
 * different. A value with no street number is compared on its whole normalised text,
 * since nothing identifies it more precisely than that.
 */
function collectAddressValues(perPage: { url: string; addresses: string[] }[]): FieldValue[] {
  const byPremises = new Map<string, { parts: AddressParts; value: string; pages: string[] }[]>();
  const unnumbered = new Map<string, FieldValue>();
  for (const p of perPage) {
    for (const v of p.addresses) {
      const parts = addressParts(v);
      if (parts === null) {
        const key = normaliseFieldValue(v);
        if (!key) continue;
        const existing = unnumbered.get(key);
        if (existing) {
          if (!existing.pages.includes(p.url)) existing.pages.push(p.url);
        } else {
          unnumbered.set(key, { value: v, pages: [p.url] });
        }
        continue;
      }
      const premises = parts.number + ' ' + parts.street;
      const group = byPremises.get(premises) ?? [];
      const existing = group.find((g) => g.parts.unit === parts.unit);
      if (existing) {
        if (!existing.pages.includes(p.url)) existing.pages.push(p.url);
      } else {
        group.push({ parts, value: v, pages: [p.url] });
      }
      byPremises.set(premises, group);
    }
  }
  const out: FieldValue[] = [...unnumbered.values()];
  for (const group of byPremises.values()) {
    const withUnit = group.filter((g) => g.parts.unit.length > 0);
    if (withUnit.length <= 1) {
      const chosen = withUnit[0] ?? group[0];
      if (chosen) out.push({ value: chosen.value, pages: [...new Set(group.flatMap((g) => g.pages))] });
    } else {
      for (const g of withUnit) out.push({ value: g.value, pages: g.pages });
    }
  }
  return out;
}

const identityConsistency: CheckDefinition = {
  id: 'identity.consistency',
  title: 'Name, telephone and address as the site\u2019s own pages declare them',
  area: 'DISCOVERABILITY',
  derivesFrom:
    'FREE-VISIBILITY-CHECK.md:45-47 (the snapshot) and :48-51 (field-by-field consistency, both values recorded) as WORKED-EXAMPLE-visibility-check.md:234-239 (W6-W11) — RESTRICTED here to the business\u2019s own fetched pages, which the method now states as its own rule (ruling Q7)',
  run: ({ ctx, now }) => {
    const subject = `Name, telephone and address across ${String(ctx.allPages.length)} page(s) of ${ctx.origin}`;
    const pages = ctx.allPages;
    if (pages.length < 2) {
      return result(identityConsistency, {
        status: 'ran',
        failureReason: '',
        observation: observation({
          checkId: 'identity.consistency',
          area: 'DISCOVERABILITY',
          subject,
          source: ctx.mainPage?.url ?? ctx.origin,
          seen:
            pages.length === 0
              ? WORDING.couldNotDetermineBecause('no page of the business\u2019s own site loaded, so there was nothing to compare')
              : `${WORDING.couldNotDetermineBecause(WORDING.ownPagesOnly)} Only ${String(pages.length)} page of the site was read on this run, so there was no second page to compare it against. Nothing was compared, and nothing is claimed.`,
          agreement: 'not-applicable',
          confidence: 'not-verifiable',
          confidenceReason: 'one page cannot agree or disagree with itself',
          doesNotShow:
            'Whether the business\u2019s pages agree with each other, and whether they agree with any public listing or directory — none of which this engine reads.',
          evidence: { pagesRead: pages.map((p) => p.url), pagesCompared: pages.length },
          now,
        }),
        findingLine:
          pages.length === 0
            ? null
            : 'Only one page of the site could be read, so we could not compare the business\u2019s own name, number or address between pages.',
        whatThisSuggests: null,
        nextStep: null,
        priority: null,
        planCoverageKey: null,
      });
    }

    const perPage = pages.map((p) => {
      // Only a name the page declares AS a name is compared — structured data, og:site_name,
      // the <h1>. A <title> is the page's own subject ("Plumber in San Antonio, TX, Fix
      // Leaks..."), so comparing titles reported two pages that both name the business
      // correctly as a contradiction. That was a real false finding on a live scan.
      const names = declaredNames(p).filter((n) => n.where !== TITLE_DERIVED_NAME_WHERE);
      const phones = [...new Set([...p.telLinks, ...p.jsonLdTelephones, ...p.phoneNumbersInText])];
      const addresses = [...new Set([...p.jsonLdAddresses, ...p.addressCandidatesInText])];
      return {
        url: p.url,
        name: names[0]?.value ?? null,
        nameWhere: names[0]?.where ?? null,
        phones,
        addresses,
      };
    });

    const collect = (pick: (p: (typeof perPage)[number]) => string[], field: 'phones' | 'name') => {
      const values = new Map<string, { value: string; pages: string[] }>();
      for (const p of perPage) {
        const raw = field === 'name' ? (p.name ? [p.name] : []) : pick(p);
        for (const v of raw) {
          const key = field === 'phones' ? normalisePhoneValue(v) : normaliseFieldValue(v);
          if (!key) continue;
          const existing = values.get(key);
          if (existing) {
            if (!existing.pages.includes(p.url)) existing.pages.push(p.url);
          } else {
            values.set(key, { value: v, pages: [p.url] });
          }
        }
      }
      return [...values.values()];
    };

    const phoneValues = collect((p) => p.phones, 'phones');
    const addressValues = collectAddressValues(perPage);
    const nameValues = collect(() => [], 'name');

    const describe = (values: { value: string; pages: string[] }[]) =>
      values.map((v) => `"${v.value}" (on ${v.pages.length === 1 ? v.pages[0] : `${String(v.pages.length)} pages: ${v.pages.join(', ')}`})`).join(' and ');

    const mismatches: string[] = [];
    const lines: string[] = [];
    if (phoneValues.length > 1) {
      mismatches.push('telephone');
      lines.push(
        `The business\u2019s own pages disagree about the telephone number: ${describe(phoneValues)}. Both values are recorded; we do not decide which is correct.`,
      );
    } else if (phoneValues.length === 1) {
      lines.push(`The telephone number is the same on every page we read: ${describe(phoneValues)}.`);
    } else {
      lines.push('No telephone number appeared in the HTML of any page we read.');
    }
    if (addressValues.length > 1) {
      mismatches.push('address');
      lines.push(
        `The business\u2019s own pages disagree about the address: ${describe(addressValues)}. Both values are recorded; we do not decide which is correct.`,
      );
    } else if (addressValues.length === 1) {
      lines.push(`The address is the same on every page we read: ${describe(addressValues)}.`);
    } else {
      lines.push('No street address appeared in the HTML of any page we read.');
    }
    const pagesDeclaringName = new Set(nameValues.flatMap((v) => v.pages)).size;
    if (nameValues.length > 1) {
      mismatches.push('name');
      lines.push(`The name is written differently on different pages: ${describe(nameValues)}.`);
    } else if (nameValues.length === 1) {
      lines.push(
        pagesDeclaringName === pages.length
          ? `The name reads the same on every page we read: ${describe(nameValues)}.`
          : `The name reads the same on every page that declares one: ${describe(nameValues)}. ${String(pagesDeclaringName)} of the ${String(pages.length)} pages we read declared a business name (structured data, og:site_name or an <h1>); a page title is a page\u2019s own subject, not a name, so titles are not compared.`,
      );
    } else {
      lines.push(
        'No page we read declared the business\u2019s name in a form we can compare (structured data, og:site_name or an <h1>). A page title is a page\u2019s own subject, not a name, so titles are not compared.',
      );
    }

    const priority: Priority | null = mismatches.length > 0 ? 'worth-fixing' : null;
    return result(identityConsistency, {
      status: 'ran',
      failureReason: '',
      observation: observation({
        checkId: 'identity.consistency',
        area: 'DISCOVERABILITY',
        subject,
        source: ctx.mainPage?.url ?? ctx.origin,
        seen: `${lines.join(' ')} (Values were read from ${String(pages.length)} page(s) of the business\u2019s own site; no third-party listing, directory or profile was read.)`,
        agreement: mismatches.length > 0 ? 'mismatch' : 'match',
        confidence: 'medium',
        confidenceReason:
          'values were extracted from the served HTML by pattern matching and are quoted with the page each came from; a number or address drawn by JavaScript, or held in an image, is not seen',
        doesNotShow:
          'Which of two disagreeing values is correct — that is the business\u2019s call, and we did not make it. It also says nothing about a public listing or a directory: this engine reads none of those, so it cannot report a mismatch between the site and a listing.',
        evidence: {
          pagesCompared: perPage,
          phoneValues,
          addressValues,
          nameValues,
          mismatchedFields: mismatches,
        },
        now,
      }),
      findingLine: lines.join(' '),
      whatThisSuggests: null,
      nextStep:
        mismatches.length > 0
          ? `Make your own pages agree on the ${mismatches.join(' and the ')}: decide which one is right, then change the others.`
          : null,
      priority,
      planCoverageKey: priority ? 'identity-consistency' : null,
    });
  },
};

/* ----------------------------------- not checked — one absence, and it is its own */

function unavailableCheck(source: (typeof UNAVAILABLE_SOURCES)[number]): CheckDefinition {
  const id = `unavailable.${source.id}`;
  // The label and the status this source's OWN absence carries (ruling Q10 + the Slice 2
  // third family). A source a customer can connect is never labelled as one we hold, and a
  // source BravData holds itself — the search source — is never labelled as a connect-account
  // one: no account or credential of the customer's can produce it, so that label would name
  // a remedy that does not exist. The admission test lives in `~/config/scan.ts`.
  //
  // WHICH ABSENCE THIS IS, from the one place that decides it (`absenceRowState`). Three states
  // now, not two: a source the customer can connect, a source BravData holds none of, and — since
  // the Places wiring — a read BRAVDATA HOLDS ITSELF with its own credential. When our own read
  // is held and this run produced no listing, the honest label is `Not checked — did not run`
  // (the remedy is a re-run) and NEVER `Connect account`, which would name a remedy the customer
  // does not need. (`engine.ts` removes this check entirely on a run that DID read the listing,
  // so the check and the reading can never contradict each other.)
  const row = absenceRowState(source);
  const isCustomerConnectable = row.kind === 'connect-account';
  const label =
    row.kind === 'connect-account'
      ? WORDING.notCheckedConnectAccount
      : row.kind === 'no-held-source'
        ? WORDING.noHeldSourceLabel
        : WORDING.didNotRunLabel;
  const status: CheckStatus = isCustomerConnectable
    ? 'not-checked-connect-account'
    : row.kind === 'no-held-source'
      ? 'not-checked-no-held-source'
      : 'failed-to-run';
  const why = row.why;
  const readSourceLine = isCustomerConnectable
    ? 'no source was read'
    : row.kind === 'no-held-source'
      ? 'no source was read \u2014 we hold no search source at all'
      : 'no source was read on this run \u2014 the read is BravData\u2019s own and it produced no listing';
  return {
    id,
    title: `${source.what} — not checked`,
    area: source.area,
    derivesFrom:
      'Business plan rev 15, "Current focus — the MVP" (the sources that are not real without credentials) and the owner\u2019s direction: findings, not scores; no source, no finding',
    run: ({ now }) =>
      result(
        { id, title: `${source.what} — not checked`, area: source.area, derivesFrom: 'business plan rev 15' },
        {
          status,
          failureReason: why,
          observation: observation({
            checkId: id,
            area: source.area,
            subject: source.what,
            source: readSourceLine,
            // A held-but-unread read states itself in the method's fixed "did not run" words,
            // which is the sentence the label stands for; every other absence prints its label.
            seen: row.kind === 'did-not-run' ? WORDING.failedToRun(source.what, why) : label,
            agreement: 'not-applicable',
            confidence: 'not-verifiable',
            confidenceReason: isCustomerConnectable
              ? 'we hold no credential for this source, so nothing about it was observed'
              : row.kind === 'no-held-source'
                ? 'no account or credential of the customer\u2019s can produce this source and we hold none ourselves, so nothing about it was observed'
                : 'BravData holds this read itself and this run produced no listing for this business, so nothing about it was observed',
            doesNotShow:
              'Nothing is known about this at all. It is not zero, not "none found" and not a silence: the source was never read.',
            evidence: {
              what: source.what,
              why,
              needs: row.needs,
              absenceFamily: row.family,
              source: isCustomerConnectable ? 'none — no credential' : row.kind === 'no-held-source' ? 'none — we hold no search source' : 'none read on this run',
            },
            now,
          }),
          findingLine: `${source.what}: ${label}. ${why.charAt(0).toUpperCase()}${why.slice(1)}.`,
          whatThisSuggests: null,
          nextStep: null,
          priority: null,
          planCoverageKey: 'connected-sources',
        },
      ),
  };
}

/* ------------------------------------------------------------------ registry */

export const CHECKS: CheckDefinition[] = [
  // Site health — reported separately, because the method has exactly three areas.
  reachability,
  tlsCertificate,
  redirectChain,
  responseTime,
  linksFetched,
  // The method's three areas.
  identityConsistency,
  robotsTxt,
  sitemapXml,
  pageTitle,
  pageDescription,
  fixedElements,
  phonePath,
  appointmentPath,
  // Sources we hold no credential for: never a zero, never a silent omission.
  ...UNAVAILABLE_SOURCES.map(unavailableCheck),
];

export { planCoverageFor };
