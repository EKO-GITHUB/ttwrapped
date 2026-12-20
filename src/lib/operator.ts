import { z } from "zod";

export const OPERATOR = "Murad Tochiev";

// Public legal contact only. A deployment's private feedback mailbox must never appear here.
export const EMAIL = z.email().parse(process.env.CONTACT_EMAIL?.trim() ?? "contact@ttwrapped.com");

/** Belongs to a service that passes mail on by the number, so every line has to stay as it is. */
export const ADDRESS = ["c/o Autorenglück #82173", "Albert-Einstein-Straße 47", "02977 Hoyerswerda"];
