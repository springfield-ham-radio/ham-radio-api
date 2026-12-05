import type { RadioByteToken } from "./protocol.js";

/** Width and endianness for typed send/expect placeholders (`$length:u16le+8`, and so on). */
export type RadioIntegerType = "u8" | "u16le" | "u16be" | "u24le" | "u24be" | "u32le" | "u32be";

/**
 * Named checksum algorithm. The `"sum8"` preset is shorthand for `{ sum8: {} }`: an 8-bit sum modulo 256
 * with no ones' or twos' complement (catalogue check value `0xDD` for ASCII `"123456789"`).
 */
export type RadioChecksumPreset =
  | "crc16-xmodem"
  | "crc16-ibm-3740"
  | "crc16-kermit"
  | "crc16-modbus"
  | "crc16-arc"
  | "crc8-smbus"
  | "sum8"
  | "xor8";

/** Rocksoft-style CRC parameters (see the public CRC catalogue). */
export interface RadioCrcParameters {
  width: 8 | 16 | 24 | 32;
  poly: string;
  init: string;
  refIn: boolean;
  refOut: boolean;
  xorOut: string;
  /** When set, the engine self-tests against this catalogue check value at load time. */
  check?: string;
}

/**
 * Checksum algorithm for a frame field. Use `{ sum8: { complement: "ones" | "twos" } }` for negated sums;
 * omitted `complement` matches the `"sum8"` preset (plain modulo-256 sum).
 */
export type RadioChecksumAlgorithm =
  | RadioChecksumPreset
  | { crc: RadioCrcParameters }
  | { sum8: { complement?: "ones" | "twos" } };

export type RadioFrameConstField = {
  id: string;
  type: "const";
  bytes: RadioByteToken[];
};

export type RadioFrameLengthField = {
  id: string;
  type: "length";
  size: 1 | 2 | 3 | 4;
  endianness?: "little" | "big";
  /** Field ids whose encoded sizes are summed (may include this field's own id). */
  counts: string[];
  adjust?: number;
};

export type RadioFramePayloadField = {
  id: string;
  type: "payload";
};

export type RadioFrameChecksumField = {
  id: string;
  type: "checksum";
  algorithm: RadioChecksumAlgorithm;
  endianness?: "little" | "big";
  covers: string[];
};

export type RadioFrameField =
  | RadioFrameConstField
  | RadioFrameLengthField
  | RadioFramePayloadField
  | RadioFrameChecksumField;

export interface RadioFrameTransformXor {
  type: "xor";
  covers: string[];
  key: RadioByteToken[];
  /** Where the repeating key index starts (default `"span"`). */
  keyStart?: "span" | "frame";
}

export type RadioFrameTransform = RadioFrameTransformXor;

/** Decode options for the frame reader. Encode always computes checksums. */
export interface RadioFrameDecode {
  /**
   * When true (default), reject frames whose checksum does not match.
   * Set false when radios return a placeholder checksum on replies; encode still writes the computed value.
   */
  verifyChecksum?: boolean;
  /**
   * How to recover after junk before a frame. Default `"header"` discards bytes until the layout header matches.
   */
  resync?: "header" | "none";
  /**
   * Maximum decoded frame size in bytes, counting every layout field (header, length, payload, checksum, footer).
   * Exceeding this value is an error instead of a long read.
   */
  maxFrameBytes?: number;
  /** Drop a received frame that matches the frame just sent (single-wire echo). Default false. */
  discardEcho?: boolean;
}

/**
 * Config-level link framing. Steps describe the payload only; the engine wraps sends and unwraps replies.
 */
export interface RadioFraming {
  layout: RadioFrameField[];
  transforms?: RadioFrameTransform[];
  decode?: RadioFrameDecode;
}
