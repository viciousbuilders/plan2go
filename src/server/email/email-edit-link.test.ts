import { describe, expect, it } from "vitest";
import type { Trip } from "@/core/model/trip";
import { createEditKey, hashEditKey } from "../ownership/edit-key";
import type { RateLimitDecision } from "../rate-limit/window";
import type {
  CreatedTrip,
  DayCitySet,
  DayCleared,
  DayDeleted,
  DayEndpointSet,
  DayStartSet,
  DaysSwapped,
  LegModeSet,
  SettingsUpdated,
  StopAdded,
  StopChanged,
  TripDeleted,
  TripRepository,
} from "../repositories/trip-repository";
import type { EmailLinkNeeds } from "./email-edit-link";
import { emailEditLink, tooManyFromHere } from "./email-edit-link";
import type { Email, EmailSent } from "./send-email";

const SLUG = "amber-quay-4k7n2q9mrv";
const KEY = createEditKey();
const ORIGIN = "https://plan2go.example";
const NOT_STUBBED = "This stub only answers what emailing a link asks.";

const TRIP: Trip = {
  id: "trip",
  slug: SLUG,
  title: "Hanoi with the kids",
  timeZone: "Asia/Ho_Chi_Minh",
  userId: null,
  centre: null,
  cityName: null,
  days: [],
  revision: 0,
};

const repository: TripRepository = {
  findBySlug: (slug) => Promise.resolve(slug === SLUG ? TRIP : null),
  findEditKeyHash: (slug) => Promise.resolve(slug === SLUG ? hashEditKey(KEY) : null),
  findRevision: () => Promise.resolve(null),
  create: () => Promise.reject<CreatedTrip>(new Error(NOT_STUBBED)),
  updateSettings: () => Promise.reject<SettingsUpdated>(new Error(NOT_STUBBED)),
  delete: () => Promise.reject<TripDeleted>(new Error(NOT_STUBBED)),
  findPlaceByProviderId: () => Promise.resolve(null),
  addStop: () => Promise.reject<StopAdded>(new Error(NOT_STUBBED)),
  setDayEndpoint: () => Promise.reject<DayEndpointSet>(new Error(NOT_STUBBED)),
  setDayStart: () => Promise.reject<DayStartSet>(new Error(NOT_STUBBED)),
  setDayCity: () => Promise.reject<DayCitySet>(new Error(NOT_STUBBED)),
  swapDays: () => Promise.reject<DaysSwapped>(new Error(NOT_STUBBED)),
  clearDay: () => Promise.reject<DayCleared>(new Error(NOT_STUBBED)),
  deleteDay: () => Promise.reject<DayDeleted>(new Error(NOT_STUBBED)),
  setLegMode: () => Promise.reject<LegModeSet>(new Error(NOT_STUBBED)),
  updateStop: () => Promise.reject<StopChanged>(new Error(NOT_STUBBED)),
  removeStop: () => Promise.reject<StopChanged>(new Error(NOT_STUBBED)),
  arrangeStops: () => Promise.reject<StopChanged>(new Error(NOT_STUBBED)),
};

const ALLOWED: RateLimitDecision = { allowed: true, remaining: 2, retryAfterSeconds: 0 };
const SPENT: RateLimitDecision = { allowed: false, remaining: 0, retryAfterSeconds: 3600 };

/** Everything emailing needs, keeping what was sent and what the trip's budget was asked. */
function needs(answer: EmailSent = { status: "sent" }, budget: RateLimitDecision = ALLOWED) {
  const sent: Email[] = [];
  const counted: string[] = [];
  const given: EmailLinkNeeds = {
    repository,
    origin: ORIGIN,
    tripBudget: (slug) => {
      counted.push(slug);
      return Promise.resolve(budget);
    },
    send: (email) => {
      sent.push(email);
      return Promise.resolve(answer);
    },
  };
  return { given, sent, counted };
}

const REQUEST = { slug: SLUG, editKey: KEY, address: "someone@example.com" };

describe("emailEditLink", () => {
  it("sends the trip's own links, on this deployment's address, to the address given", async () => {
    const { given, sent } = needs();

    expect(await emailEditLink(REQUEST, given)).toEqual({ status: "sent" });
    expect(sent).toHaveLength(1);
    expect(sent[0]?.to).toBe("someone@example.com");
    expect(sent[0]?.subject).toBe("Your editing link for Hanoi with the kids");
    expect(sent[0]?.text).toContain(`${ORIGIN}/t/${SLUG}/edit/${KEY}`);
    expect(sent[0]?.text).toContain(`${ORIGIN}/t/${SLUG}\n`);
  });

  it("sends nothing, and spends nothing of the trip's, for a wrong key", async () => {
    const { given, sent, counted } = needs();

    const answer = await emailEditLink({ ...REQUEST, editKey: createEditKey() }, given);

    expect(answer.status).toBe("refused");
    expect(sent).toHaveLength(0);
    expect(counted).toHaveLength(0);
  });

  it("says the same of a trip that is not there as of a wrong key", async () => {
    const wrongKey = await emailEditLink({ ...REQUEST, editKey: createEditKey() }, needs().given);
    const noTrip = await emailEditLink({ ...REQUEST, slug: "olive-jetty-0000000000" }, needs().given);

    expect(noTrip).toEqual(wrongKey);
  });

  it("stops once the trip has been emailed as often as a day allows", async () => {
    const { given, sent } = needs({ status: "sent" }, SPENT);

    const answer = await emailEditLink(REQUEST, given);

    expect(answer).toEqual({
      status: "refused",
      message:
        "This trip's link has been emailed as often as it can be today. Copy the link instead, or try again tomorrow.",
    });
    expect(sent).toHaveLength(0);
  });

  it("says to copy the link when Resend is busy", async () => {
    const answer = await emailEditLink(REQUEST, needs({ status: "busy" }).given);

    expect(answer.status).toBe("refused");
    expect(answer.status === "refused" && answer.message).toContain("Copy the link instead");
  });

  it("keeps a failure's reason for the alert, and the address out of it", async () => {
    const answer = await emailEditLink(
      REQUEST,
      needs({ status: "failed", reason: "Resend refused it: 403 validation_error" }).given,
    );

    expect(answer).toEqual({
      status: "failed",
      message: "The email could not be sent. Copy the link instead, or try again in a moment.",
      reason: "Resend refused it: 403 validation_error",
    });
    expect(JSON.stringify(answer)).not.toContain("someone@example.com");
  });
});

describe("tooManyFromHere", () => {
  it("says how many minutes to wait, rounded up, and at least one", () => {
    expect(tooManyFromHere(61)).toContain("Wait 2 minutes");
    expect(tooManyFromHere(5)).toContain("Wait 1 minute ");
  });
});
