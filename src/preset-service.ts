import { eq } from "drizzle-orm";
import { db } from "@/db";
import { configProfiles, type ConfigProfiles } from "@/db/schema";

type PresetSaveResult =
  { success: true; data: ConfigProfiles } | { success: false; data: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "23505"
  );
}

export async function savePresetRecord(
  presetName: string,
  presetDescription: string,
  contentConfig: unknown,
  presetId?: string,
): Promise<PresetSaveResult> {
  const name = presetName.trim();
  const description = presetDescription.trim();

  if (!name || name.length > 100 || description.length > 500) {
    return { success: false, data: "Invalid preset name or description." };
  }
  if (!isRecord(contentConfig)) {
    return { success: false, data: "Preset configuration must be an object." };
  }

  const serializedConfig = JSON.stringify(contentConfig);
  if (
    !serializedConfig ||
    Buffer.byteLength(serializedConfig, "utf8") > 256 * 1024
  ) {
    return { success: false, data: "Preset configuration is too large." };
  }

  try {
    if (presetId) {
      const [updatedPreset] = await db
        .update(configProfiles)
        .set({
          profileName: name,
          description,
          contentConfig,
          updatedAt: new Date(),
        })
        .where(eq(configProfiles.id, presetId))
        .returning();

      if (!updatedPreset) {
        return { success: false, data: "Preset not found." };
      }
      return { success: true, data: updatedPreset };
    }

    const [newPreset] = await db
      .insert(configProfiles)
      .values({
        profileName: name,
        description,
        contentConfig,
      })
      .returning();

    return { success: true, data: newPreset };
  } catch (error) {
    if (isUniqueViolation(error)) {
      return {
        success: false,
        data: "A preset with this name already exists.",
      };
    }
    throw error;
  }
}
