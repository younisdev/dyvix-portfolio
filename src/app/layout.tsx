import type { Metadata } from "next";
import { cache } from "react";
import "./globals.css";
import { parseMainConfigVars } from "./utils";
import { db } from "@/db";
import { configProfiles } from "@/db/schema";
import { eq } from "drizzle-orm";
import path from "path";
import { promises as fs } from "fs";

export const getActiveConfig = cache(async () => {
  try {
    const [activeProfile] = await db
      .select()
      .from(configProfiles)
      .where(eq(configProfiles.isActive, true))
      .limit(1);
    if (activeProfile?.contentConfig) {
      return parseMainConfigVars(activeProfile.contentConfig);
    }
  } catch (err) {
    console.warn(
      "Failed to load dynamic config from DB, falling back to JSON:",
      err,
    );
  }

  const rawConfig = await getFallbackConfig();

  return parseMainConfigVars(rawConfig);
});

async function getFallbackConfig() {
  const filePath = path.join(process.cwd(), "dyvix.config.json");
  const rawContent = await fs.readFile(filePath, "utf-8");
  const rawConfig = JSON.parse(rawContent);
  return rawConfig;
}

export async function generateMetadata(): Promise<Metadata> {
  const config = await getActiveConfig();
  const title =
    config?.components?.nav?.header || config?.name || "Dyvix Portfolio";
  const description =
    config?.description || "A developer portfolio built with Dyvix Portfolio.";

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      images: [
        {
          url: "/og-image.png",
          width: 1200,
          height: 630,
          alt: `${title} portfolio preview`,
        },
      ],
    },
  };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`h-full antialiased`}>
      <body className="h-full flex w-full flex-col">{children}</body>
    </html>
  );
}
