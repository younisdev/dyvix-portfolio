"use client";

import Image from "next/image";
import React from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { DyvixModal } from "dyvix-ui";
import contactThemes from "../../../registery/contact/theme.json";
import { parseThemePropertyconfig } from "@/app/utils";

interface ContactItem {
  type?: string;
  label?: string;
  value?: string;
  url: string;
  icon?: string;
}

interface ContactProps {
  data: {
    type: "contacts";
    id?: string;
    foregroundColor?: string;
    heading?: string;
    subheading?: string;
    status?: {
      text: string;
      active: boolean;
    };
    content?: ContactItem[];
  };
  globalForegroundColor?: string;
  theme?: string;
  tl?: gsap.core.Timeline | null;
  disableAnimation?: boolean;
}

const EMPTY_CONTENT: ContactItem[] = [];

gsap.registerPlugin(ScrollTrigger);

function getSafeContactUrl(value: string): URL | null {
  try {
    const url = new URL(value);
    if (["https:", "http:", "mailto:", "tel:"].includes(url.protocol)) {
      return url;
    }
  } catch {
    return null;
  }

  return null;
}

function getContactValue(item: ContactItem, url: URL): string {
  if (item.value) return item.value;
  if (url.protocol === "mailto:" || url.protocol === "tel:") {
    try {
      return decodeURIComponent(url.pathname);
    } catch {
      return url.pathname;
    }
  }
  return `${url.host}${url.pathname === "/" ? "" : url.pathname}`;
}

export default function BodyContactSection({
  data,
  globalForegroundColor,
  disableAnimation = false,
  theme,
}: ContactProps) {
  const foregroundColor =
    data?.foregroundColor || globalForegroundColor || "#f8fafc";

  const themeProperties = contactThemes.find(
    (ele) => ele.theme === theme,
  )?.properties;
  const overrides = parseThemePropertyconfig(
    themeProperties as Record<string, any>,
    "contact",
  );
  const content = data?.content ?? EMPTY_CONTENT;
  const containerRef = React.useRef<HTMLElement>(null);
  const mailtoContact = content.find((item) => {
    const url = getSafeContactUrl(item.url);
    return url?.protocol === "mailto:";
  });
  const emailUrl = mailtoContact ? getSafeContactUrl(mailtoContact.url) : null;
  const recipient = emailUrl?.pathname.replace(/^\/+/, "") ?? "";
  const canSendEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient);
  const [showMessageForm, setShowMessageForm] = React.useState(false);

  useGSAP(() => {
    if (
      disableAnimation ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const animatedElements = containerRef.current?.querySelectorAll(
      ".contact-status, .contact-header, .subheading, .contact-link, .contact-or, .contact-message-trigger",
    );

    if (!animatedElements?.length) return;

    gsap.fromTo(
      animatedElements,
      { opacity: 0, y: 20 },
      {
        opacity: 1,
        y: 0,
        duration: 0.9,
        stagger: 0.3,
        ease: "power2.out",
        scrollTrigger: {
          trigger: containerRef.current,
          start: "top 82%",
          toggleActions: "play none none reverse",
        },
      },
    );
  }, [disableAnimation]);

  return (
    <section
      id="contact-section"
      ref={containerRef}
      aria-labelledby={`${data?.id || "contacts"}-heading`}
      className="flex w-full flex-col items-center gap-6 px-5 py-24"
      style={{ color: foregroundColor, ...overrides }}
    >
      {data.status?.text && (
        <p
          className={`contact-status ${data.status.active ? "is-active" : "is-inactive"}`}
        >
          <span className="contact-status-indicator" aria-hidden="true" />
          {data.status.text}
        </p>
      )}

      <h2
        className="scroll-id-pointer mt-2"
        id={data?.id || "contacts"}
        aria-label={data.heading || "Contact"}
      >
        <span
          className="contact-header section-header text-center text-4xl font-bold md:text-5xl"
          id={`${data?.id || "contacts"}-heading`}
        >
          {data.heading || "Let's talk"}
        </span>
      </h2>

      {data.subheading && (
        <p className="subheading max-w-xl mt-12 text-center text-base leading-relaxed text-slate-300">
          {data.subheading}
        </p>
      )}

      <div className="mt-16 grid w-full max-w-3xl grid-cols-1 gap-4 sm:grid-cols-2">
        {content.map((item, index) => {
          const url = getSafeContactUrl(item.url);
          if (!url) return null;

          const isExternal =
            url.protocol === "https:" || url.protocol === "http:";
          const label = item.label || item.type || "Contact";

          return (
            <a
              key={`${item.url}-${index}`}
              className="contact-link"
              href={url.href}
              target={isExternal ? "_blank" : undefined}
              rel={isExternal ? "noopener noreferrer" : undefined}
              aria-label={`${label}: ${getContactValue(item, url)}${isExternal ? " (opens in a new tab)" : ""}`}
              style={
                disableAnimation ? { opacity: 1, transform: "none" } : undefined
              }
            >
              {item.icon && (
                <span className="contact-icon" aria-hidden="true">
                  <Image
                    src={item.icon}
                    alt=""
                    width={28}
                    height={28}
                    unoptimized
                  />
                </span>
              )}
              <span className="contact-link-copy">
                <span className="contact-link-label">{label}</span>
                <span className="contact-link-value">
                  {getContactValue(item, url)}
                </span>
              </span>
              <span className="contact-link-arrow" aria-hidden="true">
                ↗
              </span>
            </a>
          );
        })}
      </div>
      {canSendEmail && (
        <>
          <span className="contact-or my-5">Or send a quick message</span>
          <button
            type="button"
            className="contact-message-trigger"
            aria-haspopup="dialog"
            onClick={() => setShowMessageForm(true)}
          >
            Send a message
            <span aria-hidden="true">↗</span>
          </button>
          {showMessageForm && (
            <DyvixModal
              animation="glitch"
              background="#14171F"
              type="form"
              title="Send a message"
              dynamicPositioning={false}
              onClose={() => setShowMessageForm(false)}
              elements={[
                {
                  amount: 1,
                  type: "text",
                  name: "subject",
                  placeholder: "Subject",
                  validation: "mandatory",
                },
                {
                  amount: 1,
                  type: "textarea",
                  name: "message",
                  placeholder: "Tell me about your project or question...",
                  validation: "mandatory",
                },
              ]}
              onSubmit={(formData) => {
                const subject =
                  typeof formData.subject === "string"
                    ? formData.subject.trim()
                    : "";
                const message =
                  typeof formData.message === "string"
                    ? formData.message.trim()
                    : "";
                const query = new URLSearchParams({ subject, body: message });

                window.location.href = `mailto:${recipient}?${query.toString()}`;
              }}
            />
          )}
        </>
      )}
    </section>
  );
}
