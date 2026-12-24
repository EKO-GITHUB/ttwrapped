"use client";

import Link from "next/link";
import { ReactNode, createContext, useContext, useEffect, useState, useSyncExternalStore } from "react";
import { useTexts } from "@/i18n/Texts_Provider";
import { Language, localize_path } from "@/i18n/languages";
import { Ad_Unit, is_public_entry } from "@/lib/adsense";
import { get_file_request } from "@/lib/file_request";

type Landing = { unit: Ad_Unit; ready: boolean };
const Landing_Context = createContext<Landing | "private" | null>(null);

// Removing a script does not unload it. Keep the document's role fixed across Next navigation,
// hash changes and Back. The server renders the public controls without a script until hydration.
let public_document: boolean | undefined;

export function Landing_Page({ unit, language, children }: { unit: Ad_Unit; language: Language; children: ReactNode }) {
  const is_public = useSyncExternalStore(
    subscribe,
    () => is_public_document(language),
    () => undefined,
  );
  const landing = is_public === false ? "private" : { unit, ready: is_public === true };
  useEffect(() => {
    if (!is_public) return;
    // Older links can also be pasted into a tab that already has the public page open.
    const handle_hash = () => {
      const { hash } = window.location;
      if (hash === "#demo" || hash.startsWith("#friend")) {
        window.location.replace(private_address(language) + hash);
      }
    };
    window.addEventListener("hashchange", handle_hash);
    handle_hash();
    return () => window.removeEventListener("hashchange", handle_hash);
  }, [is_public, language]);
  return <Landing_Context value={landing}>{children}</Landing_Context>;
}

function is_public_document(language: Language) {
  public_document ??= is_public_entry(window.location, language) && get_file_request() === null;
  return public_document;
}

function subscribe() {
  return () => {};
}

export function useLanding() {
  const value = useContext(Landing_Context);
  return value === "private" ? null : value;
}

export function useAnalyzer_Address() {
  const { language } = useTexts();
  return useContext(Landing_Context) ? private_address(language) : localize_path(language, "/");
}

export function private_address(language: Language) {
  return `${localize_path(language, "/")}?open=1`;
}

export function Footer_Link(props: { children: ReactNode; className: string; href: string }) {
  return useLanding() ? <a {...props} /> : <Link {...props} />;
}

type Consent_Window = Window & {
  googlefc?: {
    callbackQueue?: { CONSENT_API_READY: () => void }[];
    showRevocationMessage?: () => void;
  };
};

export function Ad_Choices({ className }: { className: string }) {
  const { t } = useTexts();
  const landing = useLanding();
  const [available, set_available] = useState(false);

  useEffect(() => {
    if (!landing?.ready) return;
    const browser: Consent_Window = window;
    browser.googlefc ??= {};
    const queue = (browser.googlefc.callbackQueue ??= []);
    let active = true;
    queue.push({
      CONSENT_API_READY: () => {
        if (active && browser.googlefc?.showRevocationMessage) set_available(true);
      },
    });
    return () => {
      active = false;
    };
  }, [landing?.ready]);

  if (!available) return null;
  const handle_choices = () => (window as Consent_Window).googlefc?.showRevocationMessage?.();
  return (
    <button
      type="button"
      className={className}
      onClick={handle_choices}
    >
      {t("page.ad_choices")}
    </button>
  );
}
