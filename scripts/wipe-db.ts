import { db } from "@/db";
import { confirm, input } from "@inquirer/prompts";
import { sql } from "drizzle-orm";
import { styleText } from "node:util";

const tables = [
  "users",
  "configProfiles",
  "reposInformationCache",
  "gitUserCache",
];

const dbHost = new URL(process.env.DATABASE_URL!).host;
console.log(styleText("yellow", `⚠ Target database: ${dbHost}`));

try {
  const ok = await confirm({
    message: "Are you sure about wiping the db",
    default: false,
  });

  if (!ok) {
    console.log(styleText("red", "\n✖ Cancelled"));
    process.exit(0);
  }

  const check = await input({ message: 'Type "WIPE" to confirm:' });
  if (check.trim() !== "WIPE") {
    console.log(styleText("yellow", "✖ Cancelled (confirmation mismatch)"));
    process.exit(0);
  }
} catch {
  console.log(styleText("red", "\n✖ Cancelled"));
  process.exit(0);
}

try {
  const target = sql.join(
    tables.map((t) => sql.identifier(t)),
    sql.raw(", "),
  );
  await db.execute(sql`TRUNCATE TABLE ${target} RESTART IDENTITY CASCADE`);
  console.log(styleText("green", "✔ Database wiped successfully."));
  process.exit(0);
} catch (err) {
  const cause =
    err instanceof Error && err.cause instanceof Error
      ? err.cause.message
      : err instanceof Error
        ? err.message
        : "Unknown error";
  console.error(styleText("red", `\n✖ Failed: ${cause}`));

  process.exit(1);
}
