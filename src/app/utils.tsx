export function parseMainConfigVars<T extends object>(config: T): T {
  const variables = config as Record<string, unknown>;

  function interpolate(value: unknown): unknown {
    if (typeof value === "string") {
      return value.replace(/\$\{(\w+)\}/g, (_, key: string) => {
        const replacement = variables[key];
        return replacement == null ? "" : String(replacement);
      });
    }

    if (Array.isArray(value)) {
      return value.map(interpolate);
    }

    if (typeof value === "object" && value !== null) {
      return Object.fromEntries(
        Object.entries(value).map(([key, child]) => [key, interpolate(child)]),
      );
    }

    return value;
  }

  return interpolate(config) as T;
}

export function parseThemePropertyconfig(
  config: Record<string, any>,
  component: string,
) {
  if (!config || typeof config !== "object") return {};
  const result: Record<string, any> = {};

  Object.entries(config).forEach(([key, val]) => {
    result[`--dyvix-${component}-${key}`] = val;
  });

  return result;
}

import bcrypt from "bcryptjs";

const SALT_ROUNDS = 10;

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function verifyPassword(
  password: string,
  hash: string,
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}
