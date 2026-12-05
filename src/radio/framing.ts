import type { RadioByteToken } from "./protocol.js";

/** Width and endianness for typed send/expect placeholders (`$length:u16le+8`, and so on). */
export type RadioIntegerType = "u8" | "u16le" | "u16be" | "u24le" | "u24be" | "u32le" | "u32be";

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
  /** Default `"afterChecksum"` (cleartext checksum, then XOR). */
  stage?: "afterChecksum" | "beforeChecksum";
}

export type RadioFrameTransform = RadioFrameTransformXor;

export interface RadioFrameDecode {
  verifyChecksum?: boolean;
  resync?: "header" | "none";
  maxFrameBytes?: number;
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