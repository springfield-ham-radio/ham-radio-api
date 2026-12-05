/**
 * Optional fourth argument to {@link RadioDriver.writeRadio}.
 * When `verify` is `false`, the driver skips per-chunk read-back even if the write step defines `verify`.
 */
export interface RadioWriteOptions {
  verify?: boolean;
}

export type RadioFirmwareGateAction = "pass" | "allow" | "warn" | "refuse";

/** Result of the last {@link RadioDriver.readRadio} or {@link RadioDriver.writeRadio} session. */
export interface RadioSessionInfo {
  operation: "readMemory" | "writeMemory";
  /** False when the session ended in cancellation or an error before normal completion. */
  completed: boolean;
  /** Values from exchange `extract` steps, keyed by name. */
  extracts: Record<string, string | number | number[]>;
  firmware?: {
    variable: string;
    value?: string;
    label: string;
    matched: boolean;
    action: RadioFirmwareGateAction;
  };
  verify?: {
    enabled: boolean;
    chunksVerified: number;
  };
}