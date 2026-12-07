/** Flat grounds and fills in the style of the character art. Red means "the busiest". */
export const PALETTE = {
  ink: "#232158",
  paper: "#FFFFFF",
  yellow: "#FFC93C",
  orange: "#FF8A2B",
  coral: "#FF6B5E",
  red: "#F0384B",
  pink: "#FFB3C1",
  peach: "#FFE0BD",
  cream: "#FFF3DF",
  purple: "#6B4FD8",
  lilac: "#CDBDFF",
  sky: "#A9E6F5",
  aqua: "#4FCBDB",
  teal: "#35C9AE",
  window_off: "#6F78E0",
  tile: "#E04A67",
  rose: "#F27FB0",
} as const;

/** From few to many videos a day. */
export const AMOUNT_RAMP = [PALETTE.paper, "#FFE3B8", "#FFA64D", "#F2689A", "#A45BDD", PALETTE.purple] as const;
