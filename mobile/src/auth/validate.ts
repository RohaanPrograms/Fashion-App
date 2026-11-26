// What the log-in and "save your wardrobe" forms say before sending anything:
// a plainly wrong email or a too-short password is caught on the spot, in
// words, instead of after a round trip to the server (which checks again).

export const MIN_PASSWORD = 8;

// Something@something.something, no spaces: loose on purpose. The server and
// the emailed code are the real check; this only catches obvious slips.
const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function emailProblem(email: string): string | null {
  const e = email.trim();
  if (e.length === 0) return "Enter your email address.";
  if (!EMAIL_SHAPE.test(e)) return "Enter an email like name@example.com.";
  return null;
}

export function passwordProblem(password: string): string | null {
  return password.length < MIN_PASSWORD ? `Use at least ${MIN_PASSWORD} characters.` : null;
}

// Supabase's code length is a project setting (8 digits on ours); the server
// accepts 6 to 10, so the form does too.
export function codeProblem(code: string): string | null {
  if (code.length === 0) return "Enter the code from the email.";
  if (!/^\d{6,10}$/.test(code)) return "The code is 6 to 10 digits.";
  return null;
}
