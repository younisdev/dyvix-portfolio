const sysVars: Record<string, () => string> = {
  date: () => new Date().toISOString().split("T")[0],
  year: () => String(new Date().getFullYear()),
  day: () => String(new Date().getDate()),
  month: () => String(new Date().getMonth() + 1),
};

export function parseMainConfigVars<T extends object>(config: T): T {
  const variables = config as Record<string, unknown>;

  function interpolate(value: unknown): unknown {
    if (typeof value === "string") {
      return value.replace(
        /\$\{(%?)(\w+)\1\}/g,
        (match, isSys, key: string) => {
          const replacement = isSys
            ? sysVars[key.toLowerCase()]?.()
            : variables[key];
          return replacement == null ? match : String(replacement);
        },
      );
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
