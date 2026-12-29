import type { RadioIntegerType } from "./framing.js";
import type { RadioMemorySegment } from "./memory-segment.js";

/**
 * A byte in a send or expect array.
 *
 * - number 0–255: literal byte
 * - hex string such as `"0x50"`: literal byte
 * - single-character string such as `"S"`: ASCII opcode
 * - `"$data"`: current chunk payload
 * - placeholders: `"$address"`, `"$block"`, `"$chunkSize"`, `"$length"`, `"$session"`
 * - typed placeholders: `"$length:u16le+8"`, `"$address:u24le"` (optional `:type` and signed `+n` / `-n` offset)
 * - extracted session values: `"$var.<name>"` with optional type suffix
 *
 * Untyped `$chunkSize` and `$address` keep legacy widths (1 byte and `memoryConfig.addressSize`).
 * Untyped `$length` is one byte unless a typed `$length` appears in the same `expect`.
 *
 * In `expect`, a typed `$length` (for example `$length:u16le+4`) is read from the reply and sets how many
 * bytes `$data` covers; it is not compared to the planned chunk length. A later untyped `$length` token must agree.
 *
 * On a top-level unframed exchange whose `expect` is literal bytes, one untyped `$length`, then `$data` as the
 * last token, the driver reads that length from the reply and receives that many bytes for `$data`. Chunked
 * `read` and `write` steps keep their existing `$length` behaviour.
 */
export type RadioByteToken = number | string;

/**
 * Receive any content of a fixed length, such as a radio identifier.
 */
export interface RadioExpectBytes {
  bytes: number;
}

/**
 * Read until a delimiter byte. Used for Kenwood live CAT lines ending in CR.
 */
export interface RadioExpectUntil {
  until: RadioByteToken;
}

/**
 * Match the start of a decoded payload whose total length is not fixed (for example a hello version field).
 * Requires config-level `RadioFraming`; use only on framed steps.
 */
export interface RadioExpectPrefix {
  prefix: RadioByteToken[];
}

/**
 * Expected serial reply for an exchange.
 *
 * - token: exact 1-byte match (ACK)
 * - token array: exact multi-byte match, or a framed reply with `$` placeholders
 * - `{ bytes: N }`: any N bytes
 * - `{ until: token }`: variable-length reply ending at the delimiter (the delimiter is not included)
 * - `{ prefix: tokens }`: payload must start with the given tokens (framed links only)
 */
export type RadioExpect =
  | RadioByteToken
  | RadioByteToken[]
  | RadioExpectBytes
  | RadioExpectUntil
  | RadioExpectPrefix;

/**
 * Slice of a decoded exchange payload stored for the rest of the session (`$var.<name>`).
 * When `length` is omitted, bytes from `offset` through the end of the decoded payload are stored.
 */
export interface RadioExtract {
  offset: number;
  length?: number;
  type: "ascii" | "bytes" | "hex" | RadioIntegerType;
  trim?: "nul";
}

/**
 * Re-send policy for an exchange or chunked read/write step.
 * `attempts` is the total number of tries (not retries-after-first); the driver makes a single attempt when `retry` is omitted.
 */
export interface RadioRetry {
  attempts: number;
  delayMs?: number;
  on?: ("timeout" | "mismatch")[];
}

export interface RadioFailWhen {
  prefix: RadioByteToken[];
  message: string;
}

/** Per-chunk read-back after an accepted write (when enabled by `RadioWriteOptions.verify`). */
export interface RadioWriteVerify {
  send: RadioByteToken[];
  expect: RadioExpect;
  timeout?: number;
}

export type RadioFirmwareMatch =
  | { exact: string[] }
  | { prefix: string | string[] }
  | {
      regex: string;
      /**
       * When set, the `regex` must define a named `version` capture group compared against this semver range.
       */
      semver?: string;
    };

/**
 * Firmware gate checked before the first memory step. Requires a matching exchange `extract` earlier in the same phase.
 * Default mismatch behaviour when `onMismatch` is omitted: read warns, write refuses.
 */
export interface RadioFirmwareRule {
  variable: string;
  label: string;
  match: RadioFirmwareMatch;
  onMismatch?: {
    write?: "refuse";
    read?: "refuse" | "warn" | "allow";
  };
  message?: string;
}

/**
 * Session token emitted as `$session` for every send in a read or write run.
 */
export interface RadioSession {
  token: {
    length: number;
    value: "random" | RadioByteToken[];
  };
  /** Programming-mode idle limit; used for retry budgeting (not a hard engine timeout). */
  idleTimeoutMs?: number;
}

/**
 * Packer that converts live CAT replies into a logical memory-map record.
 * `kenwood-th-f6` parses `MR`/`MNA` CSV into the 32-byte TH-F6 channel image.
 */
export type RadioCatPack = "kenwood-th-f6";

/**
 * Live CAT memory loop: one logical record per channel index, not clone blocks.
 */
export interface RadioCatMemoryConfig {
  segment: string;
  count: number;
  recordSize: number;
  pack: RadioCatPack;
  indexWidth?: number;
  emptyByte?: number;
  timeout?: number;
  interCommandDelayMs?: number;
}

/**
 * Serial exchange without session `extract`, `retry` or `failWhen` (per-chunk ack sub-exchanges and `RadioOnError` cleanup).
 */
export interface RadioProtocolExchangeStep {
  description?: string;
  send?: RadioByteToken[];
  expect?: RadioExpect;
  timeout?: number;
  /**
   * Milliseconds to wait after send (Kenwood CAT wake CR before ID).
   */
  delay?: number;
  /**
   * Switch the serial baud rate before send/expect. TH-D74 clone mode
   * enters programming at 9600 then transfers at 57600.
   */
  setBaudRate?: number;
  /** When false, send and receive raw bytes (default uses config `framing` when present). */
  framed?: boolean;
}

/**
 * One serial exchange: send bytes and/or wait for a reply, and/or change baud.
 * At least one of `send`, `expect`, or `setBaudRate` must be present.
 * `extract`, `retry` and `failWhen` are limited to top-level exchange steps, not `read.ack` or `onError` cleanup.
 */
export interface RadioExchange extends RadioProtocolExchangeStep {
  /** Exchange-only: copy slices of the decoded payload into `var.<name>`. */
  extract?: Record<string, RadioExtract>;
  retry?: RadioRetry;
  failWhen?: RadioFailWhen[];
}

/**
 * Chunked memory read: repeat an exchange across named segments.
 * `$data` in `expect` is stored into the memory buffer.
 * Optional `ack` is a second exchange after each chunk (for example an ACK).
 * Optional `delay` is milliseconds to wait after each accepted chunk (Kenwood
 * TM-D710A clone at 57600 needs this so the next `R` does not outrun the radio).
 * Optional `ready` is a byte prefixed to the next chunk when `ack.expect` times out.
 * UV-5R firmware that replies `06` to the host ACK stays on the plain frame.
 * Firmware that stays silent prefixes the next `X` block with `06`. A short
 * `ack.timeout` (50ms) turns that silence into a timeout before the radio
 * answers `FE`.
 */
export interface RadioReadStep {
  description?: string;
  read: {
    segments: string[];
    send: RadioByteToken[];
    expect: RadioExpect;
    ack?: RadioProtocolExchangeStep;
    timeout?: number;
    delay?: number;
    ready?: RadioByteToken;
    framed?: boolean;
    retry?: RadioRetry;
  };
}

/**
 * Chunked memory write: repeat an exchange across named segments.
 * `$data` in `send` emits the current chunk from the memory buffer.
 *
 * Optional `chunkSize` overrides `memoryConfig.chunkSize` (UV-5R clone writes 16-byte blocks).
 * Optional `delay` is milliseconds to wait after each accepted block (UV-5R clone waits 50ms).
 * Optional `skip` lists inclusive radio-address ranges that must not be uploaded.
 * Optional `alignment` requires chunk start and length to be multiples of that value.
 * Optional `verify` re-reads each chunk when the caller enables verify (see `RadioWriteOptions`).
 */
export interface RadioWriteStep {
  description?: string;
  write: {
    segments: string[];
    send: RadioByteToken[];
    expect: RadioExpect;
    timeout?: number;
    chunkSize?: number;
    delay?: number;
    skip?: RadioMemorySegment[];
    framed?: boolean;
    retry?: RadioRetry;
    verify?: RadioWriteVerify;
    alignment?: number;
  };
}

/**
 * Read memories with live CAT commands (Kenwood TH-F6 `MR`/`MNA`).
 */
export interface RadioCatReadStep {
  description?: string;
  catRead: RadioCatMemoryConfig;
}

/**
 * Write memories with live CAT commands (Kenwood TH-F6 `MW`/`MNA`).
 */
export interface RadioCatWriteStep {
  description?: string;
  catWrite: RadioCatMemoryConfig;
}

export type RadioProtocolStep = RadioExchange | RadioReadStep | RadioWriteStep | RadioCatReadStep | RadioCatWriteStep;

/**
 * Optional cleanup exchanges keyed by memory operation. The driver runs the matching list
 * best-effort after a protocol step fails or the user cancels; it is not run on success and is
 * skipped when the serial port is already closed.
 *
 * @example Kenwood TH-D74 clone exit at the post-switch baud:
 * ```json
 * [{ "setBaudRate": 57600 }, { "send": ["E"] }]
 * ```
 */
export interface RadioOnError {
  readMemory?: RadioProtocolExchangeStep[];
  writeMemory?: RadioProtocolExchangeStep[];
}
