export const engineeringPrograms = [
  "Civil Engineering",
  "Computer Engineering",
  "Electrical Engineering",
  "Electronics Engineering",
  "Mechanical Engineering",
] as const;

export type RegistrationInput = {
  firstName: string;
  middleName: string;
  lastName: string;
  suffix: string;
  program: typeof engineeringPrograms[number];
  yearLevel: number;
  email: string;
  password: string;
  confirmPassword: string;
};

export function validateRegistration(value: unknown): { data: RegistrationInput; error?: never } | { error: string; data?: never } {
  if (!value || typeof value !== "object" || Array.isArray(value)) return { error: "Complete the registration form." };
  const input = value as Record<string, unknown>;
  for (const [key, label, optional, limit] of [
    ["firstName", "First name", false, 40], ["middleName", "Middle name", true, 40],
    ["lastName", "Last name", false, 40], ["suffix", "Suffix", true, 10],
  ] as const) {
    const name = input[key] ?? "";
    if (typeof name !== "string" || /[\x00-\x1f\x7f]/.test(name)) return { error: `${label} contains invalid characters.` };
    if (!optional && !name.trim()) return { error: `${label} is required.` };
    if (name.trim().length > limit) return { error: `Keep ${label.toLowerCase()} to ${limit} characters.` };
  }
  if (!engineeringPrograms.includes(input.program as RegistrationInput["program"])) return { error: "Choose an engineering program." };
  if (typeof input.yearLevel !== "number" || !Number.isInteger(input.yearLevel) || input.yearLevel < 1 || input.yearLevel > 5) return { error: "Choose a year level from 1 to 5." };
  if (typeof input.email !== "string" || input.email.trim().length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) return { error: "Enter a valid email address." };
  if (typeof input.password !== "string" || input.password.length < 8 || input.password.length > 128) return { error: "Use a password with 8–128 characters." };
  if (input.password !== input.confirmPassword) return { error: "The passwords do not match." };
  return { data: {
    firstName: (input.firstName as string).trim(), middleName: ((input.middleName ?? "") as string).trim(),
    lastName: (input.lastName as string).trim(), suffix: ((input.suffix ?? "") as string).trim(),
    program: input.program as RegistrationInput["program"], yearLevel: input.yearLevel,
    email: input.email.trim().toLowerCase(), password: input.password, confirmPassword: input.confirmPassword as string,
  } };
}

export function registrationMetadata(input: RegistrationInput) {
  return {
    payoneer_registration_version: 1,
    first_name: input.firstName, middle_name: input.middleName || null,
    last_name: input.lastName, suffix: input.suffix || null,
    program: input.program, year_level: input.yearLevel,
    display_name: [input.firstName, input.middleName, input.lastName, input.suffix].filter(Boolean).join(" ").slice(0, 80),
  };
}
