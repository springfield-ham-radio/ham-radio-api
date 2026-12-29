import type { RadioProgrammedChannel } from "./programmed-channel.js";
import type { RadioSettings } from "./settings.js";

/** Read-only zone decoded from `RadioMemoryMap.zoneBindings`. */
export interface RadioZone {
  /** 0-based zone index, like `channelNumber`. */
  zoneNumber: number;
  /** Decoded name (fallback "Zone N" when blank). */
  name: string;
  /** Ordered 0-based internal `channelNumber` values. */
  channels: number[];
}

export interface RadioProgram {
  settings: RadioSettings;
  channels: RadioProgrammedChannel[];
  /** Omitted when the map has no `zoneBindings`. */
  zones?: RadioZone[];
}
