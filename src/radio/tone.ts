import type { CTCSS } from "./ctcss.js";
import type { DCS } from "./dcs.js";

export enum RadioToneType {
  CTCSS = 0,
  DCS = 1,
}

/** DCS transmit/receive polarity (ADR 0017). */
export type DcsPolarity = "N" | "R";

export interface RadioTone {
  tone: CTCSS | DCS;
  type: RadioToneType;
  /**
   * DCS polarity only (ADR 0017): omitted or `'N'` is normal; `'R'` is inverted (reverse).
   * Ignored for CTCSS and when tone is off.
   */
  polarity?: DcsPolarity;
}
