/** Pink, aqua and white come from the logo. No orange, and no beige. */
export const PALETTE = {
  ink: "#232158",
  paper: "#FFFFFF",
  yellow: "#FFE03A",
  lime: "#B8EC5A",
  pink: "#FF74B4",
  blush: "#FFC4DD",
  red: "#F5274E",
  blue: "#3A5BE8",
  lilac: "#CFC4FF",
  sky: "#A9E6F5",
  aqua: "#45CFE0",
  teal: "#2FCBA6",
  mint: "#DDF7E6",
  frost: "#EDF1FF",
  window_off: "#6F78E0",
  tile: "#E0407F",
} as const;

/** From few to many videos a day. */
export const AMOUNT_RAMP = [PALETTE.paper, "#C6F0F5", "#7FDBE8", "#4FB4EA", "#4886EC", PALETTE.blue] as const;
