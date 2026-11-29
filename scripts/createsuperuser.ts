import { registerUser } from "@/auth/service";
import { db } from "@/db";
import { input, password, confirm } from "@inquirer/prompts";
import { styleText } from "util";

let email: string;
let username: string;
let pass: string;
let ok: boolean;

try {
  email = (await input({ message: "Email:" })).trim();
  username = (await input({ message: "Username:" })).trim();
  pass = (await password({ message: "Password:", mask: "*" })).trim();

  if (!email || !username || !pass) {
    console.error(
      styleText(
        "red",
        "✖ Aborted: email, username, and password are all required",
      ),
    );
    process.exit(1);
  }
  ok = await confirm({ message: "Create superuser?" });

  if (!ok) {
    console.log(styleText("red", "✖ Cancelled"));
    process.exit(0);
  }
} catch {
  console.log(styleText("red", "\n✖ Cancelled"));
  process.exit(0);
}

try {
  await db.transaction(async (tx) => {
    await registerUser(username, email, pass, tx);
  });
  console.log(styleText("green", `✔ Superuser "${username}" created.`));
  process.exit(0);
} catch (err) {
  console.error(
    styleText(
      "red",
      `\n✖ Failed: ${err instanceof Error ? err.message : "Unknown error"}`,
    ),
  );
  process.exit(1);
}
