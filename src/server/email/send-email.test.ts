import { describe, expect, it } from "vitest";
import type { Email } from "./send-email";
import { emailSettings, sendEmail } from "./send-email";

const EMAIL: Email = {
  to: "someone@example.com",
  subject: "Your editing link for Hanoi",
  text: "words",
  html: "<p>words</p>",
};
const SETTINGS = { apiKey: "re_test", from: "plan2go <links@example.com>" };

/** A stand-in for fetch that answers once, and keeps what it was asked. */
function answering(status: number, body: unknown) {
  const asked: { url: string; init: RequestInit | undefined }[] = [];
  const send: typeof fetch = (input, init) => {
    asked.push({ url: String(input), init });
    return Promise.resolve(new Response(JSON.stringify(body), { status }));
  };
  return { send, asked };
}

describe("emailSettings", () => {
  it("is switched on only with both the key and the sender", () => {
    expect(emailSettings({ RESEND_API_KEY: "re_1", EMAIL_FROM: "a <a@b.c>" })).toEqual({
      apiKey: "re_1",
      from: "a <a@b.c>",
    });
    expect(emailSettings({ RESEND_API_KEY: "re_1" })).toBeNull();
    expect(emailSettings({ EMAIL_FROM: "a <a@b.c>" })).toBeNull();
    expect(emailSettings({ RESEND_API_KEY: " ", EMAIL_FROM: "a <a@b.c>" })).toBeNull();
  });
});

describe("sendEmail", () => {
  it("sends one email to the one address, from the sender set up for it", async () => {
    const { send, asked } = answering(200, { id: "email-1" });

    expect(await sendEmail(EMAIL, SETTINGS, send)).toEqual({ status: "sent" });
    expect(asked).toHaveLength(1);
    expect(asked[0]?.url).toBe("https://api.resend.com/emails");
    const sent = JSON.parse(String(asked[0]?.init?.body)) as Record<string, unknown>;
    expect(sent).toEqual({
      from: "plan2go <links@example.com>",
      to: ["someone@example.com"],
      subject: EMAIL.subject,
      text: EMAIL.text,
      html: EMAIL.html,
    });
    expect(new Headers(asked[0]?.init?.headers).get("Authorization")).toBe("Bearer re_test");
  });

  it("says Resend is busy when it is over its own limits", async () => {
    const { send } = answering(429, { name: "daily_quota_exceeded", message: "You have reached your daily email sending quota." });

    expect(await sendEmail(EMAIL, SETTINGS, send)).toEqual({ status: "busy" });
  });

  it("gives Resend's name for a refusal and never its message, which can hold the address", async () => {
    const { send } = answering(422, {
      name: "validation_error",
      message: "Invalid `to` field: someone@example.com",
    });

    const sent = await sendEmail(EMAIL, SETTINGS, send);

    expect(sent).toEqual({ status: "failed", reason: "Resend refused it: 422 validation_error" });
    expect(JSON.stringify(sent)).not.toContain("someone@example.com");
  });

  it("fails as data when Resend cannot be reached", async () => {
    const send: typeof fetch = () => Promise.reject(new TypeError("fetch failed"));

    expect(await sendEmail(EMAIL, SETTINGS, send)).toEqual({
      status: "failed",
      reason: "Resend could not be reached (TypeError)",
    });
  });

  it("does not take an answer it does not understand for a sent email", async () => {
    const { send } = answering(200, { ok: true });

    expect((await sendEmail(EMAIL, SETTINGS, send)).status).toBe("failed");
  });
});
