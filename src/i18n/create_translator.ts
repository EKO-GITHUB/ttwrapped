import { Fragment, ReactNode, createElement } from "react";
import { Message_Values, format_message, format_rich_message } from "./format_message";
import { LANGUAGES, Language } from "./languages";
import { Message_File, Messages, Text_Key } from "./messages";

export type Rich_Values = Record<string, string | number | ((children: ReactNode) => ReactNode)>;

export type Translator<File extends Message_File> = {
  language: Language;
  t: (key: Text_Key<File>, values?: Message_Values) => string;
  /** For messages with tags: `t_rich("page.x", { link: (children) => <a href="/">{children}</a> })`. */
  t_rich: (key: Text_Key<File>, values: Rich_Values) => ReactNode;
};

export function create_translator<File extends Message_File>(
  language: Language,
  messages: Partial<Messages>,
  locale: string = LANGUAGES[language].locale,
): Translator<File> {
  const context = { locale, is_rtl: LANGUAGES[language].direction === "rtl" };

  const find = (key: string) => {
    const [file = "", name = ""] = key.split(".");
    const message = (messages as Record<string, Record<string, string> | undefined>)[file]?.[name];
    if (message === undefined) throw new Error(`The text "${key}" isn't loaded`);
    return message;
  };

  return {
    language,
    t: (key, values = {}) => format_message(find(key), values, context),
    t_rich: (key, values) => {
      const parts = format_rich_message<ReactNode>(
        find(key),
        values as Message_Values,
        context,
        (name, children, index) => {
          const render = values[name];
          if (typeof render !== "function") throw new Error(`"${key}" needs a function for <${name}>`);
          return createElement(Fragment, { key: index }, render(createElement(Fragment, null, ...children)));
        },
      );
      return createElement(Fragment, null, ...parts);
    },
  };
}
