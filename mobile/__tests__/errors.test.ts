// Every failure the visitor sees goes through friendlyError: plain words they
// can act on, never a server address, raw data or a developer's message.
import { friendlyError } from "../src/api/errors";

const OFFLINE = "You're offline, or FitFeed can't be reached. Check your connection and try again.";
const SESSION = "Your session has ended. Log in again to continue.";
const TOO_MANY = "Too many tries just now. Wait a minute and try again.";
const TROUBLE = "FitFeed is having trouble right now. Try again in a moment.";
const FALLBACK = "Couldn't load your wardrobe.";

test("no connection: says so, and never shows the server's address", () => {
  expect(friendlyError({ status: 0, detail: "" }, FALLBACK)).toBe(OFFLINE);
  expect(friendlyError({ status: 0, detail: "Could not reach https://api.example.com" }, FALLBACK)).toBe(OFFLINE);
});

test("a refused session: log in again", () => {
  expect(friendlyError({ status: 401, detail: "Invalid or expired token" }, FALLBACK)).toBe(SESSION);
});

test("too many tries: the server's own sentence when it sent one", () => {
  expect(friendlyError({ status: 429, detail: "Please wait a minute before asking for another code." }, FALLBACK)).toBe(
    "Please wait a minute before asking for another code."
  );
  expect(friendlyError({ status: 429, detail: "" }, FALLBACK)).toBe(TOO_MANY);
});

test.each([500, 502, 503, 504])("server trouble (%i): try again in a moment", (status) => {
  expect(friendlyError({ status, detail: "Database unavailable" }, FALLBACK)).toBe(TROUBLE);
});

test.each([400, 404, 409, 422])("a refusal (%i) written as a plain sentence is shown as it is", (status) => {
  expect(friendlyError({ status, detail: "Only one bag per set: Tote and Clutch." }, FALLBACK)).toBe(
    "Only one bag per set: Tote and Clutch."
  );
});

test("a refusal that isn't a plain sentence falls back to the screen's own words", () => {
  expect(friendlyError({ status: 422, detail: "" }, FALLBACK)).toBe(FALLBACK);
  expect(friendlyError({ status: 422, detail: '[{"type":"value_error","loc":["body","email"]}]' }, FALLBACK)).toBe(FALLBACK);
  expect(friendlyError({ status: 400, detail: '{"error":"bad"}' }, FALLBACK)).toBe(FALLBACK);
  expect(friendlyError({ status: 404, detail: "See https://example.com/help" }, FALLBACK)).toBe(FALLBACK);
  expect(friendlyError({ status: 400, detail: "x".repeat(201) }, FALLBACK)).toBe(FALLBACK);
});

test("anything that isn't one of our errors falls back", () => {
  for (const err of [new Error("boom"), "boom", null, undefined, 42, { status: "500", detail: "x" }]) {
    expect(friendlyError(err, FALLBACK)).toBe(FALLBACK);
  }
});

test("whatever goes in, no address or raw data comes out", () => {
  const inputs = [
    { status: 0, detail: "Could not reach http://127.0.0.1:8000" },
    { status: 422, detail: "[{}]" },
    { status: 400, detail: "see http://x.io" },
    { status: 503, detail: '{"a":1}' },
    { status: 409, detail: "That email is already registered. Log in instead." },
  ];
  for (const err of inputs) {
    expect(friendlyError(err, FALLBACK)).not.toMatch(/https?:|[{[]/);
  }
});
