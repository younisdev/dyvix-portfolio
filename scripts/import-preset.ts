import { perfomSavePreset } from "@/service";
import { confirm, input } from "@inquirer/prompts";
import { styleText } from "node:util";
import localConfig from "../dyvix.config.json";

let presetName: string;
let presetDescription: string;

try {
  presetName = (await input({ message: "Preset Name:" })).trim();

  if (!presetName) {
    console.error(styleText("red", "✖ Preset Name is required."));
    process.exit(1);
  }

  presetDescription =
    (await input({ message: "Preset Description (Optional):" })).trim() ||
    "Default description";

  const ok = await confirm({
    message: "Are you sure about importing the local config?",
    default: false,
  });

  if (!ok) {
    console.log(styleText("yellow", "\n✖ Cancelled"));
    process.exit(0);
  }
} catch {
  console.log(styleText("yellow", "\n✖ Cancelled"));
  process.exit(0);
}

try {
  const res = await perfomSavePreset(
    presetName,
    presetDescription,
    localConfig,
    undefined,
    { skipAuth: true },
  );

  if (!res.success) {
    console.error(styleText("red", `\n✖ Failed: ${res.data}`));
    process.exit(1);
  }

  console.log(styleText("green", `✔ "${presetName}" preset imported.`));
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
