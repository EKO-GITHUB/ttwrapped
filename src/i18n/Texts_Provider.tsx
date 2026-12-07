"use client";

import { ReactNode, createContext, useContext, useState } from "react";
import { Translator, create_translator } from "./create_translator";
import { Language } from "./languages";
import { Messages } from "./messages";
import { set_texts } from "./texts";

const Texts_Context = createContext<Translator<"page"> | null>(null);

type Texts_Provider_Props = { language: Language; messages: Pick<Messages, "page">; children: ReactNode };

export function Texts_Provider({ language, messages, children }: Texts_Provider_Props) {
  const [texts] = useState(() => {
    if (typeof window !== "undefined") set_texts(language, messages, navigator.languages);
    return create_translator<"page">(language, messages);
  });
  return <Texts_Context value={texts}>{children}</Texts_Context>;
}

/** For client components that the server renders too: everything on the page before a file is opened. */
export function useTexts() {
  const texts = useContext(Texts_Context);
  if (!texts) throw new Error("useTexts needs Texts_Provider");
  return texts;
}
