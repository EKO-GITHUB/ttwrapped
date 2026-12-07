import { z } from "zod";
import { TikTok_Data_Schema } from "@/types/TikTok_Data_Schema";
import { newer_layout_owners } from "./constants";

export const MAX_FIELD_NAME_LENGTH = 96;

/** What a word that is not a known export term becomes. */
export const MASKED_WORD = "?";

/**
 * Words a format report may use to name a new field, next to the words of every field the schema already has. Reports
 * are public and anyone can forge one, so keep this to terms a data export uses: no names of people or places, and
 * nothing that reads as a message when combined. Adding a word lets reports name more fields.
 */
export const EXPORT_TERMS: readonly string[] = `
  about access account action active activity ad added address ads advertiser advertising after age agreement ai
  album alert algorithm all allow amount analytics and android anonymous answer api app appeal applied archive
  archived article as asset attachment attribute audience audio auth author auto avatar average
  background backup badge balance ban banned banner based batch before begin benefit billing bio birthday block
  blocked body bookmark boost bot bought brand break broadcast browser browsing budget bulletin bundle business
  button buyer by
  calendar call camera campaign cancelled caption capture card cart catalog category challenge change changed
  channel charge chat check checkout city clear click clicked client clip close closed cloud co code coin
  collaboration collaborator collection color comment commerce commission community company completed config
  connected connection consent contact content contest conversation conversion cookie copy copyright cost count
  country coupon cover created creation creator credit currency current custom customer
  daily dark dash data date day deactivated default delete deleted delivery description detail detected device
  diamond digital direct disabled discount discover discovery dislike disliked display dm document donation download
  downloaded draft drama duet duration
  earning earnings edit edited editor education effect email embed emoji enabled end ended engagement enter entry
  episode error estimated event exchange expired expiry explore export extension external
  family fan favorite favorited feature featured fee feed feedback field file filter first flag folder follow
  followed follower following for form format forum forward frame frequency friend from full fund
  gallery game gender general generated gif gift global goal group guardian guest guide
  hashtag header health height help hidden hide highlight history home host hour
  icon id identifier identity image impression in inbox income index inferred info information input insight
  installed interaction interest interested interval invitation invite invited invoice ip is issue item
  join joined journal
  key keyboard keyword kind
  label language last latest layout lead league learning left length lesson level library like liked limit limited
  line link linked list live local location lock log login logistics logo logout long
  mail main managed manager map market marketing marketplace masked max media medium member membership memo memory
  mention menu merchant message messages meta method metric mini minute mobile mode model moderation moderator
  modified moment monetization month monthly most movie music mute muted my
  name native nearby network new news newsletter nickname not note notes notification number
  object of off offer offline on online open opened operation operator option or order origin original other output
  own owner
  package page paid pairing parent parental participant partner passkey password pause payment payout pending people
  percent performance period permission personal personalization personalized phone photo pin pinned place plan
  platform play playback played player playlist podcast point policy poll portfolio post posted preference premium
  preview price primary privacy private product profile program progress project promote promoted promotion prompt
  provider public publish published purchase purchased push
  quality quantity query question queue quick quiz quota
  rank ranking rate rating raw reaction read reason received receiver recent recently recipient recommendation
  recommended record recorded recovery redeem redeemed reference referral refund region registered registration
  related release remind reminder removed rental replay reply report reported repository repost reposted request
  requested required reset resolution response restricted restriction result resume return revenue review reward
  role room rule
  safety sale sample saved schedule scheduled school score screen script search searched season second section
  security seen segment selected seller send sender sent series service session set setting share shared shipping
  shop shopping short show sign signal since size sku sleep slide slideshow snapshot social song sort sound source
  speed spent sponsored star start started state statement statistics stats status step sticker stitch storage store
  story streak stream strike studio style submission submitted subscribed subscriber subscription subtitle suggested
  suggestion summary support survey suspended swipe switch sync system
  tab tag target task tax team template term test text theme third thread thumbnail ticket tier time timer timestamp
  timezone tip title to toggle token tool top topic total track tracking trade transaction transcript transfer
  translation trend trending trigger trusted tv type
  unfollowed unique unit unread unsubscribed unused update updated upload uploaded url usage used user username
  valid value variant variation vendor verification verified version video view viewed viewer views violation
  visibility visible visit visited visitor voice volume vote voted voucher
  wallet warning watch watched watching web website week weekly weight wheel who widget width window wishlist with
  withdrawal word work world write
  year yearly you your
  zip zone
`
  .trim()
  .split(/\s+/);

/** TikTok labels chats "Chat History with <username>:", so nothing after "with" in a label is kept. */
const CHAT_PARTNER_PATTERN = /(?<=\bwith ).*$/i;

/** Acronyms ("TV"), words ("Favorite", "list") or one other character, so "FavoriteMoviesAndTVList" splits in five. */
const TOKEN_PATTERN = /[A-Z]+(?![a-z])|[A-Z]?[a-z]+|[\s\S]/g;

let known_words: Set<string> | null = null;

/**
 * A new field's name as a format report may publish it: words that are known export terms stay, anything else (other
 * words, digits, symbols) becomes "?". Applying it twice changes nothing, which is how the server checks a name.
 */
export function mask_field_name(name: string): string {
  if (name.length > MAX_FIELD_NAME_LENGTH) return MASKED_WORD;

  const has_colon = name.endsWith(":");
  const text = has_colon ? name.slice(0, -1).replace(CHAT_PARTNER_PATTERN, MASKED_WORD) : name;
  const tokens = text.match(TOKEN_PATTERN) ?? [];
  const masked = tokens
    .map((token) => (/^[ _-]$/.test(token) || is_known_word(token) ? token : MASKED_WORD))
    .join("")
    .replace(/[ _-]{2,}/g, MASKED_WORD)
    .replace(/\?(?:[ _-]?\?)+/g, MASKED_WORD)
    .replace(/^[ _-]+|[ _-]+$/g, "");

  if (!/[A-Za-z]/.test(masked)) return MASKED_WORD;
  return has_colon ? `${masked}:` : masked;
}

function is_known_word(token: string): boolean {
  known_words ??= collect_known_words();
  const word = token.toLowerCase();
  const forms = [word, `${word}s`, word.replace(/s$/, ""), word.replace(/ies$/, "y"), word.replace(/y$/, "ies")];
  return /^[a-z]+$/.test(word) && forms.some((form) => known_words?.has(form));
}

function collect_known_words(): Set<string> {
  const names = [...collect_schema_keys(TikTok_Data_Schema), ...Object.keys(newer_layout_owners)];
  const words = names.flatMap((name) => name.match(/[A-Z]+(?![a-z])|[A-Z]?[a-z]+/g) ?? []);
  return new Set([...EXPORT_TERMS, ...words.map((word) => word.toLowerCase())]);
}

function collect_schema_keys(schema: z.core.$ZodType): string[] {
  const def = (schema as z.core.$ZodTypes)._zod.def;
  switch (def.type) {
    case "object":
      return Object.entries(def.shape).flatMap(([key, child]) => [key, ...collect_schema_keys(child)]);
    case "array":
      return collect_schema_keys(def.element);
    case "record":
      return collect_schema_keys(def.valueType);
    case "optional":
    case "nullable":
      return collect_schema_keys(def.innerType);
    case "union":
      return def.options.flatMap(collect_schema_keys);
    default:
      return [];
  }
}
