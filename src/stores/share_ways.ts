export type Share_App = "whatsapp" | "messenger" | "facebook" | "instagram" | "snapchat" | "telegram" | "x" | "discord";
export type Share_Way = Share_App | "link" | "sms" | "email";

export const APP_NAMES: Record<Share_App, string> = {
  whatsapp: "WhatsApp",
  messenger: "Messenger",
  facebook: "Facebook",
  instagram: "Instagram",
  snapchat: "Snapchat",
  telegram: "Telegram",
  x: "X",
  discord: "Discord",
};

const OUTSIDE_WAYS = new Map<string, Share_Way>([
  ["copy", "link"],
  ["copy_link", "link"],
  ["whatsapp", "whatsapp"],
  ["whatsapp_status", "whatsapp"],
  ["sms", "sms"],
  ["imessage", "sms"],
  ["messenger", "messenger"],
  ["facebook", "facebook"],
  ["instagram", "instagram"],
  ["instagram_direct", "instagram"],
  ["instagram_story", "instagram"],
  ["snapchat", "snapchat"],
  ["telegram", "telegram"],
  ["twitter", "x"],
  ["discord", "discord"],
  ["email", "email"],
]);

/** How something left TikTok. Null for TikTok's own chats ("chat_head") and for ways that aren't known. */
export function find_outside_way(method: string): Share_Way | null {
  return OUTSIDE_WAYS.get(method.trim().toLowerCase()) ?? null;
}

export function is_app(way: Share_Way): way is Share_App {
  return way in APP_NAMES;
}
