import type { RadioMemorySegment } from "./memory-segment.js";

/** EEPROM ranges that must never be written; overlapping write plans are refused. */
export interface RadioProtectedRange extends RadioMemorySegment {
  reason?: string;
}

export interface RadioMemoryConfig {
  chunkSize: number;
  addressSize: number;
  addressEndianness: "big" | "little";
  segments: {
    [segmentName: string]: RadioMemorySegment;
  };
  protect?: RadioProtectedRange[];
}
