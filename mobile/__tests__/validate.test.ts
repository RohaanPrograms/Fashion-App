// What the log-in and "save your wardrobe" forms say before sending anything:
// a plainly wrong email or a too-short password is caught on the spot, in
// words, instead of after a round trip to the server.
import { MIN_PASSWORD, codeProblem, emailProblem, passwordProblem } from "../src/auth/validate";

test("an empty email asks for one", () => {
  expect(emailProblem("")).toBe("Enter your email address.");
  expect(emailProblem("   ")).toBe("Enter your email address.");
});

test.each(["abc", "a@b", "a@b.", "@example.com", "name@", "na me@example.com"])("%p isn't an email", (email) => {
  expect(emailProblem(email)).toBe("Enter an email like name@example.com.");
});

test("a normal address is fine, spaces around it ignored", () => {
  expect(emailProblem("name@example.com")).toBeNull();
  expect(emailProblem("  first.last+tag@mail.co.uk ")).toBeNull();
});

test(`a password needs at least ${MIN_PASSWORD} characters`, () => {
  expect(passwordProblem("1234567")).toBe("Use at least 8 characters.");
  expect(passwordProblem("12345678")).toBeNull();
  expect(passwordProblem("")).toBe("Use at least 8 characters.");
});

test("the emailed code: 6 to 10 digits", () => {
  expect(codeProblem("")).toBe("Enter the code from the email.");
  expect(codeProblem("12345")).toBe("The code is 6 to 10 digits.");
  expect(codeProblem("12345678")).toBeNull();
  expect(codeProblem("12345678901")).toBe("The code is 6 to 10 digits.");
});
