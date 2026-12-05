import type { RadioMemory } from "./memory.js";
import type { RadioProgressIndicator } from "./progress-indicator.js";
import type { RadioSessionInfo, RadioWriteOptions } from "./session-info.js";

export type { RadioSessionInfo, RadioWriteOptions } from "./session-info.js";

export interface RadioDriver {
  readRadio(serialPortPath: string, progressIndicator: RadioProgressIndicator): Promise<RadioMemory>;
  writeRadio(
    serialPortPath: string,
    memory: RadioMemory,
    progressIndicator: RadioProgressIndicator,
    options?: RadioWriteOptions,
  ): Promise<void>;
  /** Optional: last session extracts and firmware gate outcome (concrete driver in ham-radio-driver). */
  getLastSessionInfo?(): RadioSessionInfo | undefined;
}
