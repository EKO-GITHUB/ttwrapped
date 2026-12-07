import assert from "node:assert/strict";
import { afterEach, describe, test } from "node:test";
import { LANGUAGE_CODES, type Language } from "@/i18n/languages";
import { to_day } from "@/lib/dashboard/calendar_day";
import { create_day_matcher, format_day_query } from "@/lib/dashboard/day_search";
import { format_date, format_weekday_date } from "@/lib/format";
import { use_language } from "../use_language";

const september_12 = to_day(new Date(2026, 8, 12, 20, 30));

afterEach(() => use_language("en"));

describe("create_day_matcher", () => {
  for (const query of [
    "Sep 12, 2026",
    "sep 12",
    "12 september",
    "12. September 2026",
    "the 12th of September",
    "Saturday",
    "sat sep",
    "2026-09-12",
    "2026-09",
    "9/2026",
    "2026",
    "September 2026",
  ]) {
    test(`"${query}" finds Saturday, September 12, 2026`, () => {
      assert.equal(create_day_matcher(query)?.(september_12), true);
    });
  }

  for (const query of ["Sep 1", "Sep 2", "Oct 12", "sunday", "2025", "2026-09-11", "2026-10", "Sep 12, 2025"]) {
    test(`"${query}" doesn't`, () => {
      assert.equal(create_day_matcher(query)?.(september_12), false);
    });
  }

  test("is null for what can't be a date", () => {
    for (const query of [
      "",
      "  ",
      "s",
      "moss garden",
      "https://www.tiktokv.com/share/video/7704943713442148700/",
      "7704943713442148700",
    ]) {
      assert.equal(create_day_matcher(query), null, query);
    }
  });
});

const TYPED: Record<Language, string[]> = {
  en: ["sep 12", "SATURDAY"],
  zh: ["9月12日", "2026年9月12日", "2026年9月", "9月12号", "九月", "星期六", "周六", "2026/9/12", "9/12", "９月１２日"],
  hi: ["12 सितंबर", "12 सित", "सित॰ 2026", "शनिवार", "शनि", "12/9", "12/09/2026", "१२ सितंबर २०२६"],
  es: ["12 sept", "12 sep", "12 de septiembre", "12 de septiembre de 2026", "sábado", "sabado", "12/9", "12-09-2026"],
  ar: ["12 سبتمبر", "السبت", "12/9", "12/09/2026", "١٢ سبتمبر ٢٠٢٦", "12‏/09‏/2026"],
  fr: ["12 sept.", "12 septembre", "samedi", "sam. 12 sept. 2026", "12/09", "12/09/2026"],
  bn: ["12 সেপ্টেম্বর", "12 সেপ", "শনিবার", "12/9", "১২ সেপ্টেম্বর ২০২৬"],
  pt: ["12 set", "12 de set. de 2026", "12 de setembro", "sábado", "sabado", "12/09", "12/09/2026"],
  id: ["12 Sep", "12 september 2026", "Sabtu", "12/9"],
  ur: ["12 ستمبر", "12 ستمبر، 2026", "ہفتہ", "12/9", "۱۲ ستمبر ۲۰۲۶"],
  ru: ["12 сент", "12 сент.", "12 сентября 2026 г.", "12 сентября 2026 года", "сентябрь", "суббота", "сб", "12.09"],
  de: ["12.09.2026", "12.9.", "12.9.26", "12. 9. 2026", "12. September", "12. Sept. 2026", "09.2026", "Samstag", "Sa"],
  ja: ["9月12日", "2026年9月12日", "2026年9月12日(土)", "9月", "2026/09/12", "2026/9", "9/12", "土曜日", "土曜"],
  mr: ["12 सप्टेंबर", "12 सप्टें", "शनिवार", "12/9", "१२ सप्टेंबर"],
  vi: ["12 tháng 9", "12 thang 09", "12 thg 9, 2026", "ngày 12 tháng 9 năm 2026", "thứ bảy", "Thứ 7", "12/9"],
  te: ["12 సెప్టెంబర్", "12 సెప్టెం", "శనివారం", "12/9", "12-09-26", "౧౨ సెప్టెంబర్"],
  sw: ["12 Septemba", "12 sep", "Jumamosi", "12/9"],
  ha: ["12 Satumba", "12 sat", "Asabar", "12/9"],
  tr: ["12 Eylül", "12 eylul", "12 EYLÜL 2026 CUMARTESİ", "Cmt", "12.09.2026", "12/9"],
  fil: ["Set 12", "Setyembre 12, 2026", "Sabado", "9/12"],
  ms: ["12 Sep", "12 September 2026", "Sabtu", "12/9"],
  cs: ["12. 9. 2026", "12.9.", "12. září", "12 zari 2026", "září 2026", "sobota", "so"],
  da: ["12. sep.", "12. september 2026", "lørdag", "lør", "12.9.2026", "12/9"],
  hr: ["12. ruj 2026.", "12. rujna 2026.", "rujan", "subota", "sub", "12.9.", "12. 09. 2026."],
  it: ["12 set", "12 settembre 2026", "sabato", "sab", "12/9", "12/09/2026"],
  hu: ["2026. szept. 12.", "2026. szeptember 12.", "szept 12", "szombat", "2026. 09. 12.", "2026.09.12"],
  nl: ["12 sep", "12 september 2026", "zaterdag", "za", "12-9-2026", "12/9"],
  no: ["12. sep.", "12. september 2026", "lørdag", "12.09.2026", "12.9."],
  pl: ["12 wrz", "12 września 2026", "12 wrzesnia", "wrzesień 2026", "sobota", "12.09.2026"],
  ro: ["12 sept.", "12 septembrie 2026", "sâmbătă", "sambata", "12.09.2026"],
  sk: ["12. 9. 2026", "12. septembra 2026", "september 2026", "sobota", "12.9."],
  fi: ["12.9.2026", "12. syyskuuta 2026", "syyskuu", "lauantai", "la", "12.9."],
  sv: ["12 sep.", "12 september 2026", "lördag", "lordag", "2026-09-12", "12/9"],
  el: ["12 Σεπ 2026", "12 Σεπτεμβρίου 2026", "Σεπτέμβριος", "σεπτεμβριος 2026", "Σάββατο", "ΣΑΒΒΑΤΟ", "12/9/2026"],
  bg: ["12.09.2026 г.", "12 септември 2026 г.", "септември", "събота", "сб", "12.9."],
  uk: ["12 вер.", "12 вересня 2026 р.", "вересень", "субота", "сб", "12.09.2026"],
  he: ["12 בספט׳ 2026", "12 בספטמבר 2026", "12 ספטמבר", "ספטמבר 2026", "שבת", "12.9.2026", "12/9"],
  th: ["12 ก.ย. 2026", "12 กันยายน 2026", "กันยายน", "เสาร์", "วันเสาร์", "12/9", "๑๒ กันยายน"],
  ko: ["2026. 9. 12.", "2026년 9월 12일", "9월 12일", "9월", "2026년 9월", "토요일", "2026.9.12", "9/12"],
  "zh-hant": ["9月12日", "2026年9月12日", "9月12號", "星期六", "週六", "2026/9/12", "9/12"],
};

describe("dates in the language of the page", () => {
  const days = Array.from({ length: 3 * 366 }, (_, index) => to_day(new Date(2024, 11, 1 + index)));
  const find_days = (query: string) => days.filter(create_day_matcher(query) ?? (() => false));

  for (const language of LANGUAGE_CODES) {
    test(`${language}: finds exactly the day a date is written for`, () => {
      use_language(language);
      for (const day of days.filter((_, index) => index % 5 === 0)) {
        const date = new Date(day * 86_400_000 + 12 * 3_600_000);
        for (const text of [format_date(date), format_date(date, "long"), format_weekday_date(date)]) {
          assert.deepEqual(find_days(text), [day], text);
        }
        assert.equal(format_day_query(day), format_date(date));
      }
    });

    test(`${language}: reads what people type`, () => {
      use_language(language);
      for (const query of [...TYPED[language], "2026-09-12", "sep 12", "saturday"]) {
        assert.equal(create_day_matcher(query)?.(september_12), true, query);
        assert.notEqual(create_day_matcher(query)?.(to_day(new Date(2026, 7, 11))), true, query);
      }
    });
  }

  test("a word that is a month and a weekday is the month beside a number", () => {
    use_language("es");
    assert.equal(find_days("12 mar 2026").length, 1);
    assert.equal(create_day_matcher("mar")?.(to_day(new Date(2026, 4, 12))), true);
    assert.equal(create_day_matcher("mar 12 mayo")?.(to_day(new Date(2026, 4, 12))), true);
  });

  test("a name in full doesn't find the days whose names begin with it", () => {
    const week = Array.from({ length: 7 }, (_, weekday) => to_day(new Date(2026, 8, 13 + weekday)));
    const find = (language: Language, query: string) => {
      use_language(language);
      const is_match = create_day_matcher(query);
      return week.flatMap((day, weekday) => (is_match?.(day) ? [weekday] : []));
    };
    assert.deepEqual(find("tr", "Pazar"), [0]);
    assert.deepEqual(find("tr", "Paz"), [0]);
    assert.deepEqual(find("tr", "Pazart"), [1]);
    assert.deepEqual(find("tr", "Cuma"), [5]);
    assert.deepEqual(find("vi", "Thứ Ba"), [2]);
    assert.deepEqual(find("vi", "Thứ Bảy"), [6]);
  });

  test("May is a date where it has a single letter", () => {
    for (const [language, query] of [
      ["bn", "মে"],
      ["mr", "मे"],
      ["te", "మే"],
    ] as const) {
      use_language(language);
      const is_match = create_day_matcher(query);
      assert.equal(is_match?.(to_day(new Date(2026, 4, 12))), true, language);
      assert.equal(is_match?.(to_day(new Date(2026, 5, 12))), false, language);
    }
  });

  test("a weekday of one letter only counts with more of a date", () => {
    use_language("ja");
    assert.equal(create_day_matcher("土"), null);
    assert.equal(create_day_matcher("9月 土")?.(september_12), true);
  });
});
