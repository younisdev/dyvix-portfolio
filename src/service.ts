"use server";

import { and, count, desc, eq, gte } from "drizzle-orm";
import { db } from "./db";
import {
  configProfiles,
  gitUserCache,
  reposInformationCache,
  users,
} from "./db/schema";
import { RequireOwner } from "./auth/guard";
import { savePresetRecord } from "./preset-service";

export async function getPresetData() {
  try {
    await RequireOwner();
    const presets = await db
      .select()
      .from(configProfiles)
      .orderBy(desc(configProfiles.isActive));

    return { success: true, data: presets };
  } catch (error) {
    console.error("Failed to fetch presets:", error);
    return { success: false, data: [] };
  }
}

export async function deletePreset(
  presetId: string,
): Promise<{ success: boolean; data: string }> {
  try {
    await RequireOwner();
    const [deleted] = await db
      .delete(configProfiles)
      .where(eq(configProfiles.id, presetId))
      .returning({ name: configProfiles.profileName });

    const presetName = deleted?.name || "Preset";
    return { success: true, data: `${presetName} was successfully deleted.` };
  } catch (error) {
    console.error("Failed to delete preset:", error);
    return { success: false, data: "Failed to delete preset" };
  }
}

export async function perfomSavePreset(
  presetName: string,
  presetDescription: string,
  contentConfig: unknown,
  presetId?: string,
) {
  try {
    await RequireOwner();
    return await savePresetRecord(
      presetName,
      presetDescription,
      contentConfig,
      presetId,
    );
  } catch (err) {
    console.error("Error saving Preset", err);
    return { success: false, data: "Failed to save preset." };
  }
}

export async function performPresetActivation(presetId: string) {
  try {
    await RequireOwner();
    const isDeactivated = await deactivePresets();

    if (!isDeactivated.success) {
      return { success: false, data: "Failed to activate Preset" };
    }

    const [updatedPreset] = await db
      .update(configProfiles)
      .set({ isActive: true, updatedAt: new Date() })
      .where(eq(configProfiles.id, presetId))
      .returning();

    if (!updatedPreset) {
      return { success: false, data: "Preset not found." };
    }
    return { success: true, data: updatedPreset };
  } catch (err) {
    console.error("Error Activating Preset", err);
    return { success: false, data: "Failed to activate Preset" };
  }
}
export async function performPresetDeactivation(presetId: string) {
  try {
    await RequireOwner();
    const [updatedPreset] = await db
      .update(configProfiles)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(configProfiles.id, presetId))
      .returning();

    if (!updatedPreset) {
      return { success: false, data: "Preset not found." };
    }
    return { success: true, data: updatedPreset };
  } catch (err) {
    console.error("Error Deactivating Preset", err);
    return { success: false, data: "Failed to deactivate Preset" };
  }
}

export async function deactivePresets() {
  try {
    await RequireOwner();
    await db
      .update(configProfiles)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(configProfiles.isActive, true));
    return { success: true, data: "Presets deactivated successfully" };
  } catch (err) {
    console.error("Error Deactivating Preset", err);
    return { success: false, data: "Failed to deactivate Preset" };
  }
}

const dataExpiresIn = 7;

async function CacheContributionData(
  target: { repo: string; user: string },
  data: Record<string, any>,
  type: "repo" | "user",
) {
  try {
    const now = new Date();
    if (type === "repo") {
      await db
        .insert(reposInformationCache)
        .values({
          githubUser: target.user,
          repo: target.repo,
          repoInfo: data["repoData"],
          userContribution: data["contributionData"],
        })
        .onConflictDoUpdate({
          target: [
            reposInformationCache.repo,
            reposInformationCache.githubUser,
          ],
          set: {
            githubUser: target.user,
            repo: target.repo,
            repoInfo: data["repoData"],
            userContribution: data["contributionData"],
            createdAt: now,
          },
        });
    } else {
      await db
        .insert(gitUserCache)
        .values({ targetUser: target.user, userInfo: data })
        .onConflictDoUpdate({
          target: gitUserCache.targetUser,
          set: { userInfo: data, createdAt: now },
        });
    }
  } catch (err) {
    throw new Error("Failed to cache contributions data");
  }
}

async function getCachedData(
  target: { repo: string; user: string },
  type: "repo" | "user",
) {
  try {
    const CACHE_TTL_MS = dataExpiresIn * 24 * 60 * 60 * 1000;
    const freshThrreshold = new Date(Date.now() - CACHE_TTL_MS);

    if (type === "repo") {
      const records = await db
        .select()
        .from(reposInformationCache)
        .where(
          and(
            eq(reposInformationCache.repo, target.repo),
            gte(reposInformationCache.createdAt, freshThrreshold),
            eq(reposInformationCache.githubUser, target.user),
          ),
        );
      return {
        repoData: records[0]?.repoInfo,
        contributionData: records[0]?.userContribution,
      };
    } else {
      const records = await db
        .select()
        .from(gitUserCache)
        .where(
          and(
            eq(gitUserCache.targetUser, target.user),
            gte(gitUserCache.createdAt, freshThrreshold),
          ),
        );

      return records[0]?.userInfo;
    }
  } catch (err) {
    console.error("Cache read failed:", err);
    return null;
  }
}

export async function fetchRepoData(repo: string, targetUser: string) {
  if (
    !/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo) ||
    !/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/.test(targetUser)
  ) {
    throw new Error("Invalid GitHub repository or username.");
  }

  const cachedData = await getCachedData(
    { repo: repo, user: targetUser },
    "repo",
  );

  if (cachedData && Object.values(cachedData).every((v) => v !== undefined)) {
    return cachedData;
  }

  const token = process.env.GITHUB_TOKEN;

  const gitHeaders = {
    "X-GitHub-Api-Version": "2022-11-28",
    Accept: "application/vnd.github+json",
    "User-Agent": "Portfolio-App",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
  try {
    const repoUrl = `https://api.github.com/repos/${repo
      .split("/")
      .map(encodeURIComponent)
      .join("/")}`;
    const pullRequestUrl = new URL("https://api.github.com/search/issues");
    pullRequestUrl.searchParams.set(
      "q",
      `type:pr author:${targetUser} repo:${repo}`,
    );
    const commitsUrl = new URL("https://api.github.com/search/commits");
    commitsUrl.searchParams.set("q", `author:${targetUser} repo:${repo}`);

    const [repoDataRes, prDataRes, commitDataRes] = await Promise.all([
      fetch(repoUrl, {
        headers: gitHeaders,
      }),
      fetch(pullRequestUrl, {
        headers: gitHeaders,
      }),
      fetch(commitsUrl, {
        headers: {
          ...gitHeaders,
          Accept: "application/vnd.github.cloak-preview+json",
        },
      }),
    ]);

    const failedResponse = [repoDataRes, prDataRes, commitDataRes].find(
      (response) => !response.ok,
    );
    if (failedResponse) {
      throw new Error(`GitHub API request failed (${failedResponse.status}).`);
    }

    const [repoData, prData, commitData] = await Promise.all([
      repoDataRes.json(),
      prDataRes.json(),
      commitDataRes.json(),
    ]);

    const contributionData = { prData: prData, commitData: commitData };
    const data = { repoData: repoData, contributionData: contributionData };
    await CacheContributionData({ repo: repo, user: targetUser }, data, "repo");
    return data;
  } catch (err) {
    console.error("Failed to fetch GitHub contribution data:", err);
    throw new Error("Failed to fetch GitHub contribution data.");
  }
}

export async function GetPresetsCount() {
  try {
    await RequireOwner();
    const [{ total }] = await db
      .select({ total: count() })
      .from(configProfiles);
    return { success: true, data: total };
  } catch (err) {
    console.error("Error finding presets data count", err);
    return { success: false, data: "Failed to get presets count" };
  }
}
export async function GetUsersCount() {
  try {
    await RequireOwner();
    const [{ total }] = await db.select({ total: count() }).from(users);
    return { success: true, data: total };
  } catch (err) {
    console.error("Error finding users count", err);
    return { success: false, data: "Failed to get users count" };
  }
}

export async function GetRepoCachCount() {
  try {
    await RequireOwner();
    const [{ total }] = await db
      .select({ total: count() })
      .from(reposInformationCache);
    return { success: true, data: total };
  } catch (err) {
    console.error("Error finding cached repos count", err);
    return { success: false, data: "Failed to get cached repos count" };
  }
}
