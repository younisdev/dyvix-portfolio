"use client";

import { lazy, Suspense } from "react";
import FooterSection from "./footer";

interface SectionData {
  type: string;
  id: string;
  [key: string]: any;
}

interface bodyProps {
  config: Record<string, any>;
  footerConfig: Record<string, any>;
  tl?: gsap.core.Timeline | null;
  disableAnimation?: boolean;
}

const COMPONENT_MAP: Record<
  string,
  React.LazyExoticComponent<React.ComponentType<any>>
> = {
  hero: lazy(() => import("./BodyComponents/hero")),
  projects: lazy(() => import("./BodyComponents/projects")),
  contributions: lazy(() => import("./BodyComponents/contributions")),
  contacts: lazy(() => import("./BodyComponents/contacts")),
};

const SECTION_PRIORITY = ["hero", "projects", "contributions", "contacts"];

function getComponent(type: string) {
  return COMPONENT_MAP[type];
}

export default function BodyCompiler({
  config,
  tl,
  footerConfig,
  disableAnimation = false,
}: bodyProps) {
  const sections = Object.entries(
    (config?.sections ?? {}) as Record<string, SectionData>,
  )
    .sort(([a], [b]) => {
      const idxA = SECTION_PRIORITY.indexOf(a);
      const idxB = SECTION_PRIORITY.indexOf(b);
      return (idxA === -1 ? 99 : idxA) - (idxB === -1 ? 99 : idxB);
    })
    .map(([, section]) => section);

  const theme = config?.theme;

  return (
    <Suspense fallback={null}>
      <main>
        {sections.map((section) => {
          const SectionComponent = getComponent(section.type);

          if (!SectionComponent) {
            console.warn(`Component type "${section.type}" is not registered.`);
            return null;
          }

          return (
            <SectionComponent
              key={section.id}
              data={section}
              theme={theme}
              tl={tl}
              {...(disableAnimation && { disableAnimation })}
            />
          );
        })}
      </main>

      <FooterSection
        config={footerConfig}
        tl={tl}
        disableAnimation={disableAnimation}
      />
    </Suspense>
  );
}
