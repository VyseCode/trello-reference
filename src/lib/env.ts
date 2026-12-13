import { z } from "zod";

const schema = z.object({
  MONGODB_URI: z.string().min(1),
  JWT_SECRET: z.string().min(32),
  PORT: z.coerce.number().int().positive().optional(),
});

export function getEnv() {
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    throw new Error(`Invalid environment: ${parsed.error.issues.map((i) => i.message).join(", ")}`);
  }
  return parsed.data;
}
export function jwtSecret() {
  return getEnv().JWT_SECRET;
}
