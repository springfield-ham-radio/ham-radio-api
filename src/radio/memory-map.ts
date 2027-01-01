/**
 * JSON memory-map DSL: describes how radio EEPROM bytes map to settings
 * without a radio-specific TypeScript decoder.
 *
 * Addresses are radio EEPROM addresses (not Chirp image offsets), except when
 * `pageTable` is set: every `seek` and `countFrom` is then a logical address.
 */

/** Scalar JSON values stored in decoded settings. */
export type RadioSettingScalar = string | number | boolean | null;

/** Nested settings object produced by decode / consumed by encode. */
export type RadioSettingValue = RadioSettingScalar | RadioSettingValue[] | { [key: string]: RadioSettingValue };

/** UI widget hint for schema-driven forms. */
export type RadioMemoryMapWidget = "integer" | "select" | "switch" | "text" | "number";

/**
 * Decoded tone value for UV-5R-style tone words (before RadioTone binding).
 */
export type RadioMemoryMapToneValue =
  | { mode: "none" }
  | { mode: "ctcss"; value: number }
  | { mode: "dcs"; code: number; polarity: "N" | "R" };

/**
 * Named option for a string setting.
 * `label` is the name shown in a select. `value` is the stored characters, not an enum index.
 * TH-D74 menu 501 stores Radio as `\Y` and RV as `/R`.
 */
export interface RadioMemoryMapStringChoice {
  label: string;
  value: string;
}

/** How a field's raw bits/bytes become a setting value. */
export type RadioMemoryMapValueKind =
  | {
      kind: "integer";
      min?: number;
      max?: number;
      /**
       * Multiplier applied after reading the raw integer (default 1).
       * Decoded value = raw × scale. Encode writes `Math.round(value / scale)`.
       * `min` / `max` are in decoded units. Must be > 0.
       * Quansheng UV-K5 channel frequencies store Hz / 10 in a u32 (`scale: 10` → Hz).
       */
      scale?: number;
    }
  | { kind: "boolean" }
  | { kind: "enum"; values: string[] }
  | {
      kind: "ascii";
      length: number;
      /** Fill byte for unused character slots (default 0xFF). Kenwood names use 0. */
      pad?: number;
      /**
       * Named options for a select. Omit for free text.
       * EEPROM layout is unchanged. An unknown stored string stays that string.
       */
      choices?: RadioMemoryMapStringChoice[];
    }
  | {
      kind: "digits";
      /** Number of decimal digit bytes. */
      length: number;
      /**
       * Scale applied after parsing digits as a decimal integer.
       * VFO frequency uses 10 (Hz/10 stored as 8 digits).
       * Offset uses 1000 (kHz stored as 6 digits → Hz).
       */
      scale?: number;
    }
  | {
      kind: "dtmf";
      length: number;
      /** Character set indexed by byte value; 0xFF terminates. */
      charset?: string;
      /**
       * Named options for a select. Omit for free text.
       * `value` is the stored DTMF string. EEPROM layout is unchanged.
       */
      choices?: RadioMemoryMapStringChoice[];
    }
  | {
      kind: "bbcd";
      /** Number of packed BCD bytes (Chirp bbcd). */
      length: number;
    }
  | {
      /**
       * Chirp lbcd: little-endian integer whose hex digits are the decimal
       * frequency digits (Hz / scale). UV-5R channel freqs use length 4, scale 10.
       */
      kind: "lbcd";
      length: number;
      /** Multiplier after interpreting hex-as-decimal (default 10 → Hz). */
      scale?: number;
    }
  | {
      /**
       * UV-5R-style tone word (typically ul16):
       * - 0 / 0xFFFF → none
       * - >= ctcssMin → CTCSS (raw = Hz * 10)
       * - else DCS index into `values` (1-based); reverseOffset adds R polarity
       */
      kind: "tone";
      /** Ordered DCS codes (Chirp UV5R_DTCS). */
      values: number[];
      /** Minimum raw value treated as CTCSS (Chirp uses 0x0258). */
      ctcssMin?: number;
      /** Added to DCS index for reverse polarity (Chirp uses 0x69). */
      reverseOffset?: number;
    }
  | {
      /**
       * CTCSS tone stored as an index into `values` (Hz * 10, Springfield tenths).
       * Kenwood TH-D74 `rtone` / `ctone` use Chirp TONES order.
       */
      kind: "ctcss-index";
      values: number[];
    }
  | {
      /**
       * DCS code stored as an index into `values`.
       * Kenwood TH-D74 `dtcs_code` uses Chirp DTCS_CODES order.
       */
      kind: "dcs-index";
      values: number[];
    }
  | {
      /**
       * BCD tone word on a u16 (low byte first). Only in a map that sets `pageTable`. Decode only.
       * `FF FF` or `00 00` → none; high byte `< 0x80` → CTCSS (tenths Hz, 4 BCD digits);
       * `0x80–0xBF` → DCS normal; `0xC0–0xFE` → DCS inverted (`polarity: "R"`).
       * Invalid BCD digits decode as none.
       */
      kind: "bcd-tone";
    };

/** Warning banner shown at the top of a settings group in the UI. */
export interface RadioMemoryMapGroupWarning {
  title: string;
  description: string;
}

/**
 * Panel section inside a left-nav settings group.
 * Field `ui.subgroup` references `id`. Declaration order is display order.
 */
export interface RadioMemoryMapSubgroup {
  id: string;
  label: string;
  description?: string;
}

/**
 * One row in a settings group with {@link RadioMemoryMapGroup} `layout: "menu"`.
 * `number` aligns with `ui.menu.number` on fields in that item. Use `label` for sub-setting
 * titles or placeholder-only rows.
 */
export interface RadioMemoryMapMenuItem {
  number: number;
  label: string;
  /**
   * Placeholder when no field backs this menu number: `notDecoded` shows
   * "Not decoded yet"; `noSetting` shows `label` only (status screen or action).
   */
  placeholder?: "notDecoded" | "noSetting";
}

/** Shared fields for a left-nav settings group. */
interface RadioMemoryMapGroupBase {
  id: string;
  label: string;
  description?: string;
  /** Iconify icon name (for example `i-lucide-sliders-horizontal`). */
  icon?: string;
  warning?: RadioMemoryMapGroupWarning;
  /** Optional sections shown inside this group in the settings panel. */
  groups?: RadioMemoryMapSubgroup[];
}

/**
 * Named UI group for radio-wide settings (left navigation).
 * Field `ui.group` references `id`. Declaration order is display order.
 */
export type RadioMemoryMapGroup =
  | RadioMemoryMapGroupBase
  | (RadioMemoryMapGroupBase & {
      /**
       * Renders the group as the radio's menu: one column, one row per menu item in
       * menu-number order from fields' `ui.menu.number`; fields sharing a number form one item.
       */
      layout: "menu";
      /**
       * Item labels for sub-settings and placeholders for menu numbers with no field.
       * Allowed only when `layout` is `"menu"`.
       */
      menuItems?: RadioMemoryMapMenuItem[];
    });

/** Front-panel menu item a setting corresponds to. */
export interface RadioMemoryMapFieldMenu {
  /** Menu index shown on the radio, starting at 0. */
  number: number;
  /** Short name printed on the radio, such as SQL. */
  code?: string;
}

/** UI metadata for a non-reserved field. */
export interface RadioMemoryMapFieldUi {
  /** Settings group id. Matches {@link RadioMemoryMapGroup.id} when groups are declared. */
  group: string;
  /** Optional panel section id. Matches {@link RadioMemoryMapSubgroup.id} on the parent group. */
  subgroup?: string;
  label: string;
  widget: RadioMemoryMapWidget;
  description?: string;
  /** Front-panel menu reference. Omitted when the setting is not a numbered menu item. */
  menu?: RadioMemoryMapFieldMenu;
  /**
   * Radio menu group name (e.g. "Display") that UIs use to group radio-wide settings.
   * Menu numbers are not shown.
   */
  section?: string;
  /**
   * Order of section groups. Lower values come first (e.g. the radio menu's hundreds digit).
   * EEPROM layout is unchanged.
   */
  sectionOrder?: number;
  /** Defaults to true. Set false for firmware / read-only messages. */
  writable?: boolean;
  /** Optional display rank in the settings panel. Lower values come first. EEPROM layout is unchanged. */
  order?: number;
  /**
   * Divisor from stored units to display units: displayed value = stored value / scale.
   * For a frequency stored in Hz but shown in MHz, use `1000000`. EEPROM layout is unchanged.
   */
  scale?: number;
  /** Suffix label shown next to the value (for example `MHz`). */
  unit?: string;
  /**
   * Increment in display units for stepped editors (for example `0.1` when showing MHz).
   * Ignored when omitted; UIs may fall back to a default for the widget type.
   */
  step?: number;
  /**
   * Optional profile id. Matches {@link RadioMemoryMapProfile.id} when profiles are declared.
   * EEPROM layout is unchanged.
   */
  profileId?: string;
}

/**
 * One field in a sequential struct.
 * Bitfields pack into the current byte MSB-first (Chirp-style).
 */
export interface RadioMemoryMapField {
  id: string;
  /**
   * Storage type:
   * - u8 / u16 / u32: whole bytes (u16/u32 are little-endian, Chirp ul16/ul32)
   * - bits: bitfield of `width` bits within the current byte (MSB-first)
   * - char: ASCII byte (length via value.kind ascii)
   */
  type: "u8" | "u16" | "u32" | "bits" | "char";
  /** Bit width when type is bits. */
  width?: number;
  /**
   * Element count (integer ≥ 1) for a u8/u16/u32 field with `value.kind: "integer"`.
   * Takes width × count bytes and decodes to `number[]`. Decode only; only in a map that sets `pageTable`.
   */
  count?: number;
  /** When true, skip decode/encode for this padding field. */
  reserved?: boolean;
  value?: RadioMemoryMapValueKind;
  ui?: RadioMemoryMapFieldUi;
}

/**
 * When the byte at `offset` of a repeated struct instance equals `equals`,
 * the slot is treated as empty (Chirp: RX freq first byte 0xFF).
 */
export interface RadioMemoryMapEmptyWhen {
  /** Byte offset within the record (default 0). Only in a map that sets `pageTable`. */
  offset?: number;
  /** One byte, or a list of bytes. A list is only allowed in a map that sets `pageTable`. */
  equals: number | number[];
}

/** Display metadata for a struct in the Driver tab Settings rail. EEPROM layout is unchanged. */
export interface RadioMemoryMapStructUi {
  /** Human-readable struct name, e.g. "Radio settings". Falls back to the struct id when absent. */
  label?: string;
  /**
   * Settings rail group id: "radio", "dtmf", "repeater", "pm", "aprs", "sky" or "other".
   * When absent, the UI groups by struct id prefix.
   */
  group?: string;
}

/** Records and padding bytes in the first group, before regular `groupSize` / `groupPad` groups. */
export interface RadioMemoryMapFirstGroup {
  size: number;
  pad: number;
}

/**
 * Paged image: the page whose tag byte (at `tagOffset`) is `t` decodes at logical address `t * pageSize`.
 * Decode only; encode returns the image unchanged.
 */
export interface RadioMemoryMapPageTable {
  /** `memoryConfig.segments` name. */
  segment: string;
  pageSize: number;
  tagOffset: number;
}

/** Address of a used-slot count; default read is little-endian u16. Only in a map that sets `pageTable`. */
export type RadioMemoryMapCountFrom =
  | number
  | string
  | { seek: number | string; type?: "u8" | "u16" };

/**
 * A named struct at a radio EEPROM seek address.
 * Fields are laid out sequentially from `seek`.
 */
export interface RadioMemoryMapStruct {
  id: string;
  /** Start address (number or hex string such as "0x0E20"). Logical when `pageTable` is set. */
  seek: number | string;
  fields: RadioMemoryMapField[];
  /**
   * Repeat this struct `count` times with `stride` bytes between entries.
   * Used for channel tables and PTT-ID code tables.
   */
  count?: number;
  stride?: number;
  /**
   * Address of a used-slot count. Bare address or `{ seek }` without `type` reads little-endian u16;
   * `{ seek, type: "u8" }` reads one byte. Slots at or past the count decode as empty;
   * a count above struct `count` is clamped. Only in a map that sets `pageTable`.
   */
  countFrom?: RadioMemoryMapCountFrom;
  /**
   * When set with `groupPad`, instances are packed into groups of `groupSize`
   * records followed by `groupPad` padding bytes (Kenwood TH-D74: 6 × 40 + 16).
   */
  groupSize?: number;
  /** Padding bytes after each group of `groupSize` records. */
  groupPad?: number;
  /** Different first group. Requires `groupSize`. Only in a map that sets `pageTable`. */
  firstGroup?: RadioMemoryMapFirstGroup;
  /** Occupancy rule for repeated structs (e.g. empty channel slots). */
  emptyWhen?: RadioMemoryMapEmptyWhen;
  /**
   * When encoding, fill missing/null instances with 0xFF for `stride` bytes
   * (Chirp-like channel clear). Defaults to false.
   */
  clearEmpty?: boolean;
  /** Optional display metadata (Driver tab Settings rail). */
  ui?: RadioMemoryMapStructUi;
}

/**
 * Per-side tone type and code index when EEPROM stores them in separate fields
 * (Quansheng UV-K5 stock: types 0–3 for off, CTCSS, DCS, reverse DCS).
 */
export interface RadioMemoryMapSplitToneSideBinding {
  /**
   * Field id within the channel record holding the tone type.
   * The field must decode to a number (`integer` kind or no `value`).
   */
  mode: string;
  /**
   * Field id within the channel record holding the code index.
   * 0-based index into `ctcss` or `dcs` on {@link RadioMemoryMapSplitTones}; not 1-based like the `tone` kind.
   */
  code: string;
}

/**
 * Per-side tone type + code index (Quansheng UV-K5 stock). When set, decoders read tones
 * from these fields instead of `receiveTone` / `transmitTone`.
 *
 * A mode value that does not match `noneMode`, `ctcssMode`, `dcsMode`, or `reverseDcsMode` decodes as no tone.
 * `reverseDcsMode` decodes to `{ mode: "dcs", polarity: "R" }` before binding to `RadioTone`.
 */
export interface RadioMemoryMapSplitTones {
  receive: RadioMemoryMapSplitToneSideBinding;
  transmit: RadioMemoryMapSplitToneSideBinding;
  /** CTCSS in Hz × 10, indexed from 0 by the code field. */
  ctcss: number[];
  /** DCS codes, indexed from 0 by the code field. */
  dcs: number[];
  /** Stored mode meaning no tone (default 0). */
  noneMode?: number;
  /** Stored mode meaning CTCSS (default 1). */
  ctcssMode?: number;
  /** Stored mode meaning DCS (default 2). */
  dcsMode?: number;
  /** Stored mode meaning reverse / inverted DCS (default 3). */
  reverseDcsMode?: number;
}

/** Labels for special channel slots after the regular channel array. */
export interface RadioMemoryMapChannelBindingsSpecials {
  /** First special index; also the count of regular channels (0 … start − 1). */
  start: number;
  /** `labels[i]` is the label for channel index `start + i`. */
  labels: string[];
}

/**
 * Maps decoded struct fields onto portable RadioChannel fields.
 * Remaining record fields become RadioProgrammedChannel.settings.
 */
export interface RadioMemoryMapChannelBindings {
  /** Struct id of the channel record array. */
  records: string;
  /** Optional parallel name table struct id. */
  names?: string;
  /** Field id within the names struct (default "name"). */
  nameField?: string;
  receiveFrequency: string;
  transmitFrequency: string;
  receiveTone: string;
  transmitTone: string;
  /**
   * Optional per-side tone mode + code index binding. Decoders without split tone support do not read it; `receiveTone` / `transmitTone` stay required.
   */
  splitTones?: RadioMemoryMapSplitTones;
  /**
   * Optional parallel struct whose fields merge into each channel's settings
   * (Kenwood TH-D74 flags: used, lockout, group). Occupancy `emptyWhen` on
   * this struct, when present, also skips the channel.
   */
  extras?: string;
  /**
   * Optional special channels stored after the regular channel records in the
   * same array (e.g. Kenwood TH-D74 scan edges and Pri at indices 1000–1100).
   * When absent, every record is a regular channel and behavior is unchanged.
   */
  specials?: RadioMemoryMapChannelBindingsSpecials;
  /** Integer ≥ 0 added to displayed slot numbers (default 0). Display only; `channelNumber` stays 0-based. */
  displayNumberOffset?: number;
}

/** Projects decoded zone records into `RadioProgram.zones`. Decode only; only in a map that sets `pageTable`. */
export interface RadioMemoryMapZoneBindings {
  /** Struct id of the zone record array (e.g. `"zones"`). */
  records: string;
  /** Field id for the zone name (default `"name"`). */
  nameField?: string;
  /** Field id of the u16 integer array (e.g. `"members"`). */
  membersField: string;
  /** Field id of the member count integer (e.g. `"memberCount"`). */
  memberCountField: string;
  /** Stored channel-number base before subtracting to 0-based (default 0). */
  memberIndexBase?: 0 | 1;
}

/**
 * Optional source of per-slot display names from a parallel name struct.
 * `pmNames[0]` with `startIndex: 1` labels slot 1 (`PM1`).
 */
export interface RadioMemoryMapProfileNameSource {
  /** Struct id of the name table, e.g. `"pmNames"`. */
  struct: string;
  /** Field id within the name struct, e.g. `"pmname"`. */
  field: string;
  /** First slot index that this name table labels, e.g. `1`. */
  startIndex: number;
}

/**
 * Named memory-map profile that scopes structs and slot labels
 * (for example Kenwood programmable memories).
 */
export interface RadioMemoryMapProfile {
  /** Profile id, e.g. `"pm"`. */
  id: string;
  /** Display label, e.g. `"Programmable Memory"`. */
  label: string;
  /** Struct ids scoped to this profile. */
  structs: string[];
  /** Display labels per 0-based index, e.g. `["PM0 (OFF)", "PM1", ...]`. */
  slots: string[];
  /** Field path holding the 0-based index of the radio's active slot, e.g. `"block1.pmrecall"`. */
  activeField?: string;
  /** Optional parallel name table for slot labels. */
  nameSource?: RadioMemoryMapProfileNameSource;
}

/**
 * Complete memory-map definition for a radio model's settings and channels.
 */
export interface RadioMemoryMap {
  /** Optional map version for tooling. */
  version?: string;
  description?: string;
  /**
   * Paged image. Required by `firstGroup`, `countFrom`, `emptyWhen.offset`, list `equals`, `bcd-tone`,
   * `field.count` and `zoneBindings`.
   */
  pageTable?: RadioMemoryMapPageTable;
  /**
   * Named settings groups for schema-driven forms.
   * Top-level groups are the Settings left nav. Nested `groups` are panel sections.
   * Fields with `ui.group` matching a group `id` are shown together; unused groups are omitted.
   */
  groups?: RadioMemoryMapGroup[];
  structs: RadioMemoryMapStruct[];
  /** Optional projection from channel structs into RadioProgram.channels. */
  channelBindings?: RadioMemoryMapChannelBindings;
  /** Optional projection from zone structs into RadioProgram.zones. Decode only; requires `pageTable`. */
  zoneBindings?: RadioMemoryMapZoneBindings;
  /**
   * Optional named profiles that scope structs and slot labels.
   * Fields with `ui.profileId` matching a profile `id` belong to that profile.
   */
  profiles?: RadioMemoryMapProfile[];
}
