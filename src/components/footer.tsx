"use client";

import React from "react";
import Image from "next/image";
import { parseThemePropertyconfig } from "@/app/utils";
import footerThemes from "../../registery/footer/theme.json";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import gsap from "gsap";

interface FooterProps {
  config: Record<string, any>;
  tl?: gsap.core.Timeline | null;
  disableAnimation?: boolean;
}

gsap.registerPlugin(ScrollTrigger);

export default function FooterSection({
  config,
  tl,
  disableAnimation,
}: FooterProps) {
  void tl;

  const theme = config?.["theme"] || "";
  const themeProperties = footerThemes.find(
    (ele) => ele.theme === theme,
  )?.properties;
  const overrides = parseThemePropertyconfig(
    themeProperties as Record<string, any>,
    "footer",
  );

  const containerRef = React.useRef<HTMLElement>(null);
  const infoRef = React.useRef<HTMLElement[]>([]);
  const linksRef = React.useRef<HTMLElement[]>([]);
  const socialsRef = React.useRef<HTMLElement[]>([]);

  React.useEffect(() => {
    const refresh = () => ScrollTrigger.refresh();
    const raf = requestAnimationFrame(refresh);
    document.fonts?.ready.then(refresh);
    window.addEventListener("load", refresh);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("load", refresh);
    };
  }, []);

  useGSAP(
    () => {
      const footer = containerRef.current;
      if (!footer) return;

      const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;

      const targets = [
        ...infoRef.current,
        ...linksRef.current,
        ...socialsRef.current,
      ].filter(Boolean);

      if (disableAnimation || prefersReducedMotion) {
        gsap.set([footer, ...targets], {
          clearProps: "opacity,visibility,transform",
        });
        return;
      }

      gsap.set(footer, { autoAlpha: 0, y: 16 });
      if (targets.length > 0) {
        gsap.set(targets, { autoAlpha: 0, y: 12 });
      }

      const footerTl = gsap.timeline({
        scrollTrigger: {
          trigger: footer,
          start: "top 95%",
          end: "bottom bottom",
          once: true,
          invalidateOnRefresh: true,
        },
      });

      footerTl.to(footer, {
        autoAlpha: 1,
        y: 0,
        duration: 0.35,
        ease: "power2.out",
      });

      if (targets.length > 0) {
        footerTl.to(
          targets,
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.35,
            stagger: 0.06,
            ease: "power2.out",
          },
          "<0.08",
        );
      }
    },
    {
      scope: containerRef,
      revertOnUpdate: true,
      dependencies: [disableAnimation, config?.links, config?.socials],
    },
  );

  return (
    <footer
      style={overrides}
      ref={containerRef}
      className="w-full h-fit mt-3 flex flex-col md:flex-row items-stretch justify-around gap-8 px-6 py-8"
    >
      <div className="footer-info flex flex-col gap-2 items-center text-center">
        <span
          ref={(ele) => {
            if (ele) infoRef.current[0] = ele;
          }}
          className="font-bold"
        >
          {config?.copyright}
        </span>
        <span
          ref={(ele) => {
            if (ele) infoRef.current[1] = ele;
          }}
          className="text-sm opacity-80"
        >
          {config?.tagline}
        </span>
      </div>

      <div className="flex flex-row gap-12 md:gap-20">
        {Array.isArray(config?.links) && config.links.length > 0 && (
          <div className="footer-links flex flex-col gap-1 items-center">
            <span
              className="footer-links-header mb-2 font-medium"
              ref={(ele) => {
                if (ele) linksRef.current[0] = ele;
              }}
            >
              Links
            </span>
            {config.links.map((link: Record<string, any>, index: number) => (
              <a
                className="hover:opacity-80 transition-opacity"
                key={`footer-link-${link?.label ?? "item"}-${index}`}
                href={link?.href || "#"}
                ref={(ele) => {
                  if (ele) linksRef.current[index + 1] = ele;
                }}
              >
                {link?.label}
              </a>
            ))}
          </div>
        )}

        {Array.isArray(config?.socials) && config.socials.length > 0 && (
          <div className="footer-socials flex flex-col gap-2 items-center">
            <span
              ref={(ele) => {
                if (ele) socialsRef.current[0] = ele;
              }}
              className="footer-socials-header mb-1 font-medium"
            >
              Socials
            </span>
            {config.socials.map(
              (social: Record<string, any>, index: number) => {
                const href = social?.href || "#";
                const isExternal = href.startsWith("http");

                return (
                  <a
                    ref={(ele) => {
                      if (ele) socialsRef.current[index + 1] = ele;
                    }}
                    className="opacity-80 hover:opacity-100 transition-opacity"
                    target={isExternal ? "_blank" : undefined}
                    rel={isExternal ? "noopener noreferrer" : undefined}
                    key={`footer-social-${social?.label ?? "item"}-${index}`}
                    href={href}
                    aria-label={social?.label || `social link-${index}`}
                  >
                    {social?.icon && (
                      <Image
                        src={social.icon}
                        alt={social?.label || `social link-${index}`}
                        width={16}
                        height={16}
                        unoptimized
                        className="invert"
                      />
                    )}
                  </a>
                );
              },
            )}
          </div>
        )}
      </div>
    </footer>
  );
}
