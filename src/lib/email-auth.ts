import { z } from "zod";

export const parsedCredentials = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(1024),
});

export const registrationInput = parsedCredentials.extend({
  name: z.string().trim().max(100).nullish(),
  email: parsedCredentials.shape.email.transform((value) => value.toLowerCase()),
  password: z.string().min(8).max(72).refine(
    (password) => Buffer.byteLength(password, "utf8") <= 72,
    "Password must not exceed 72 bytes"
  ),
});
