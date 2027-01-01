# Memory map field UI

Radio memory maps (`Radio.memoryMap`) describe EEPROM layout and how HamBench groups radio-wide settings. Field presentation lives on `RadioMemoryMapField.ui` (`RadioMemoryMapFieldUi`).

## `ui.section`

Optional radio menu group name, such as `"Display"`. UIs use it to group radio-wide settings. Menu numbers are not shown.

Kenwood drivers set this on the field `ui` object. Omit `section` when the setting has no menu group. Existing maps that leave it out stay valid.

`section` is a display name from the radio menu. It is not:

| Field | Role |
| --- | --- |
| `ui.group` | Settings group id. Matches `RadioMemoryMapGroup.id` when groups are declared. |
| `ui.subgroup` | Panel section id. Matches `RadioMemoryMapSubgroup.id` on the parent group. |
| `ui.profileId` | Profile id. Matches `RadioMemoryMapProfile.id` when profiles are declared. |
| `ui.menu` | Numbered front-panel item (`number`, optional `code` such as `SQL`). |
| `ui.section` | Menu group name used for grouping. Numbers are not shown. |
| `ui.sectionOrder` | Order of those section groups. Lower values come first. |
| `ui.order` | Display rank of one setting inside the panel. Lower values come first. |

## `ui.sectionOrder`

Optional number that orders section groups. Lower values come first. A Kenwood-style menu can use the hundreds digit (`1` for 100–199, `2` for 200–299). EEPROM layout is unchanged. Omit it when sections have no explicit order.

Example:

```json
{
  "id": "contrast",
  "type": "u8",
  "ui": {
    "group": "settings",
    "label": "Contrast",
    "widget": "integer",
    "section": "Display",
    "sectionOrder": 1
  }
}
```

There is no separate JSON Schema document for memory maps in this package. The TypeScript interfaces are the contract. `ui.section` is an optional string and `ui.sectionOrder` is an optional number, so validators and schemas that mirror `RadioMemoryMapFieldUi` should accept both and should not require them.

## String `choices`

Optional named options on a string value (`kind: "ascii"` or `kind: "dtmf"`). Each entry is a `RadioMemoryMapStringChoice`: `label` is the select text, and `value` is the stored character string. It is not an enum index.

Omit `choices` for free text. Existing maps stay valid. The EEPROM layout does not change. A stored string that is not in the list is left as that string.

TH-D74 menu 501 Icon uses this. Radio is stored as `\Y` and RV as `/R`.

```json
{
  "id": "symbol",
  "type": "u8",
  "value": {
    "kind": "ascii",
    "length": 2,
    "pad": 0,
    "choices": [
      { "label": "Radio", "value": "\\Y" },
      { "label": "RV", "value": "/R" }
    ]
  },
  "ui": {
    "group": "aprs",
    "label": "Icon",
    "widget": "select"
  }
}
```

Schemas that mirror `RadioMemoryMapValueKind` should allow `choices` on ascii and dtmf only, as an array of `{ label, value }` with at least one item when the array is present. `label` is a non-empty string. `value` is a string and may be empty.

## Display scale, unit, and step (`ui.scale`, `ui.unit`, `ui.step`)

Optional presentation hints for integer fields whose EEPROM value uses different units than the UI should show or edit.

| Field | Role |
| --- | --- |
| `ui.scale` | Stored value divided by `scale` is the value shown and edited (for example Hz stored, MHz displayed: `scale: 1000000`). |
| `ui.unit` | Suffix label next to the control (for example `MHz`). |
| `ui.step` | Step size in **display** units for stepped editors (for example `0.1` MHz). |

UIs convert between display and stored values: stored = round(display × scale) per field min/max. Omit all three when the stored integer is already in display units. EEPROM layout is unchanged.

Hz stored, MHz shown and edited:

```json
{
  "id": "splitOffset",
  "type": "u32",
  "value": { "kind": "integer", "min": 0, "max": 999999999 },
  "ui": {
    "group": "channel",
    "label": "Split offset",
    "widget": "integer",
    "scale": 1000000,
    "unit": "MHz",
    "step": 0.1
  }
}
```

A stored value of `145520000` Hz is shown as `145.52` MHz. Entering `145.5` MHz encodes `145500000` Hz.

Schemas that mirror `RadioMemoryMapFieldUi` should accept optional numeric `scale` and `step` and optional string `unit`. They should not require them.

## Integer `scale` (`value.kind: "integer"`)

Optional multiplier on the `integer` value kind (same role as on `lbcd` and `digits`). After the raw little-endian integer is read, the decoded setting is `raw × scale` (default `scale` 1). On encode, the stored word is `Math.round(setting / scale)`. `min` and `max` are in decoded (scaled) units. `value.scale` multiplies on decode; `ui.scale` on the same field divides for display only (see display scale above).

Use this when a whole-byte integer stores coarser units than the portable model expects. Quansheng UV-K5 stock channel RX/TX frequencies are u32 words in 10 Hz steps; `scale: 10` yields Hz for `channelBindings` and `RadioChannel`.

```json
{
  "id": "rxFreq",
  "type": "u32",
  "value": { "kind": "integer", "scale": 10, "min": 0 }
}
```

A stored little-endian word `60 92 DF 00` is raw `14652000`; with `scale: 10` the decoded frequency is `146520000` Hz (146.520 MHz).

Schemas that mirror `RadioMemoryMapValueKind` should allow optional `scale` > 0 on `integer` (as on `lbcd` and `digits`). Omit `scale` when the stored integer is already in final units.

## Split tone bindings (`channelBindings.splitTones`)

When each tone side stores a **mode** (off, CTCSS, DCS, reverse DCS, …) and a **code index** in separate fields—as on Quansheng UV-K5 stock—set optional `splitTones` on `channelBindings`. Kenwood-style boolean `tone_mode` / `ctcss_mode` flags are unchanged; they use string field ids on `receiveTone` / `transmitTone` as today.

Maps that use `splitTones` still set `receiveTone` and `transmitTone` (often to the code fields) because both are required. ham-radio-utils releases without split tone support reject `splitTones` and integer `scale` in schema validation, and their codec would decode those tones as none. Raise `minApiVersion` for maps that use either field.

| Field | Role |
| --- | --- |
| `receive` / `transmit` | `{ mode, code }` field ids per side |
| `ctcss` | CTCSS list in Hz × 10 (same format as `ctcss-index`: tenths-of-Hz values in an ordered list of codes) |
| `dcs` | DCS code list (same format as `dcs-index`: an ordered list of codes) |
| `noneMode` | EEPROM mode meaning no tone (default `0`) |
| `ctcssMode` | EEPROM mode meaning CTCSS (default `1`) |
| `dcsMode` | EEPROM mode meaning DCS (default `2`) |
| `reverseDcsMode` | EEPROM mode meaning reverse DCS (default `3`) |

The `mode` field must decode to a number (`integer` kind or no `value`). The `code` field is a 0-based index into `ctcss` or `dcs`, not 1-based like the `tone` kind. An unrecognized mode decodes as no tone. Reverse DCS decodes to `{ mode: "dcs", polarity: "R" }` before `RadioTone` binding.

Example (UV-K5-style channel record):

```json
"channelBindings": {
  "records": "channels",
  "receiveFrequency": "rxFreq",
  "transmitFrequency": "txFreq",
  "receiveTone": "rxToneCode",
  "transmitTone": "txToneCode",
  "splitTones": {
    "receive": { "mode": "rxToneType", "code": "rxToneCode" },
    "transmit": { "mode": "txToneType", "code": "txToneCode" },
    "ctcss": [670, 693, 719],
    "dcs": [23, 25, 26]
  }
}
```

Maps without `splitTones` stay valid and behave as before. Schemas that mirror `RadioMemoryMapChannelBindings` should accept optional `splitTones` with required `receive`, `transmit`, `ctcss`, and `dcs`.

## Memory-map profiles (`profiles`, `ui.profileId`)

Optional `profiles` on `RadioMemoryMap` names slot banks such as Kenwood programmable memories. Each `RadioMemoryMapProfile` has `id`, `label`, `structs` (struct ids scoped to that profile), and `slots` (display labels per 0-based index, for example `["PM0 (OFF)", "PM1", ...]`). Optional `activeField` is a field path whose decoded value is the 0-based index of the radio's active slot (for example `"block1.pmrecall"`). Optional `nameSource` points at a parallel name table: `struct`, `field`, and `startIndex` (for example `pmNames[0]` with `startIndex: 1` labels slot 1 = `PM1`).

Fields that belong to a profile set optional `ui.profileId` to that profile's `id`. Omit `profiles` and `ui.profileId` when the map has no slot banks. Existing maps stay valid. EEPROM layout is unchanged.

```json
{
  "profiles": [
    {
      "id": "pm",
      "label": "Programmable Memory",
      "structs": ["pm", "pmNames"],
      "slots": ["PM0 (OFF)", "PM1", "PM2"],
      "activeField": "block1.pmrecall",
      "nameSource": {
        "struct": "pmNames",
        "field": "pmname",
        "startIndex": 1
      }
    }
  ]
}
```

Schemas that mirror `RadioMemoryMap` should accept optional `profiles` as an array of objects with required `id`, `label`, `structs`, and `slots`, plus optional `activeField` and `nameSource`. Schemas that mirror `RadioMemoryMapFieldUi` should accept optional string `profileId` and should not require it.

## Settings group menu layout (`layout`, `menuItems`)

Optional `layout: "menu"` on `RadioMemoryMapGroup` renders the group like the radio's front-panel menu: one column, one row per menu number in ascending order. Rows come from fields' `ui.menu.number`; fields that share a number are one item.

Optional `menuItems` is only valid with `layout: "menu"`. Each `RadioMemoryMapMenuItem` has `number`, `label`, and optional `placeholder` for rows without a backing field. `notDecoded` shows "Not decoded yet"; `noSetting` shows the label only (status or action). Omit `menuItems` when every row is driven by fields alone.

```json
{
  "groups": [
    {
      "id": "settings",
      "label": "Settings",
      "layout": "menu",
      "menuItems": [
        { "number": 0, "label": "Squelch" },
        { "number": 1, "label": "Step", "placeholder": "notDecoded" },
        { "number": 2, "label": "Reset", "placeholder": "noSetting" }
      ]
    }
  ]
}
```

Schemas that mirror `RadioMemoryMapGroup` should accept optional `layout` with value `"menu"` only, and optional `menuItems` as an array of `{ number, label, placeholder? }` where `placeholder` is `notDecoded` or `noSetting`.

## Paged maps (`pageTable`)

Optional `pageTable` on `RadioMemoryMap` decodes a paged image. The page whose tag byte (at `tagOffset`) is `t` is placed at logical address `t × pageSize`, and every `seek` and `countFrom` is a logical address. A missing tag reads as `0xFF` fill. Two pages with the same tag inside a range a struct uses is a decode error. Encode returns the image unchanged. All fields in this section are decode only for now.

`firstGroup`, `countFrom`, `emptyWhen.offset`, list `equals` and `bcd-tone` are allowed only in a map that sets `pageTable`. Schemas reject them otherwise, and the codec throws. `firstGroup` requires `groupSize`. Maps that use any of them, or `pageTable`, need `minApiVersion` 18.14.0.

```json
{
  "pageTable": { "segment": "mainConfig", "pageSize": 4096, "tagOffset": 4095 },
  "structs": [
    {
      "id": "channels",
      "seek": "0x12010",
      "count": 4000,
      "stride": 48,
      "firstGroup": { "size": 84, "pad": 48 },
      "groupSize": 85,
      "groupPad": 16,
      "countFrom": "0x12000",
      "emptyWhen": { "offset": 19, "equals": [0, 255] },
      "fields": []
    }
  ]
}
```

| Field | Role |
| --- | --- |
| `pageTable.segment` | `memoryConfig.segments` name holding the image. |
| `pageTable.pageSize` / `tagOffset` | Page size and position of the tag byte in each page. Numbers. |
| `firstGroup` | `size` records then `pad` bytes in the first group, before regular `groupSize` / `groupPad` groups. Numbers. |
| `countFrom` | Address of a used-slot count: bare address or `{ seek }` reads little-endian u16; `{ seek, type: "u8" }` reads one byte. Slots at or past it decode as empty. A count above struct `count` is clamped. |
| `emptyWhen.offset` | Byte within the record that `equals` tests (default 0). |
| `emptyWhen.equals` | One byte, or a list. Existing maps with one byte stay valid without `pageTable`. |

### `kind: "bcd-tone"`

Two bytes, low byte first, on a `u16` field. Output is `RadioMemoryMapToneValue`.

| Bytes | Result |
| --- | --- |
| `FF FF` or `00 00` | none |
| high byte `< 0x80` | CTCSS in tenths of a Hz, 4 BCD digits (`00 10` = 1000) |
| high byte `0x80–0xBF` | DCS normal (`23 80` = D023N) |
| high byte `0xC0–0xFE` | DCS inverted, polarity `R` (`54 C7` = D754R) |

Invalid BCD digits decode as none.

## Zones and scalar arrays (`zoneBindings`, `field.count`, typed `countFrom`)

Optional `field.count` on a `u8`, `u16`, or `u32` field with `value.kind: "integer"` takes `width × count` bytes and decodes to `number[]`. `countFrom` also accepts `{ seek, type?: "u8" | "u16" }` (default u16). Optional `zoneBindings` projects decoded zone records into `RadioProgram.zones` (omitted without `zoneBindings`); the bound struct is left out of `RadioProgram.settings`. All three are decode only and allowed only in a map that sets `pageTable`. Maps that use any of them need `minApiVersion` 18.15.0.

```json
{
  "pageTable": { "segment": "mainConfig", "pageSize": 4096, "tagOffset": 4095 },
  "structs": [
    {
      "id": "zones",
      "seek": "0x5C010",
      "count": 250,
      "stride": 145,
      "firstGroup": { "size": 28, "pad": 20 },
      "groupSize": 28,
      "groupPad": 36,
      "countFrom": { "seek": "0x5C000", "type": "u8" },
      "emptyWhen": { "offset": 0, "equals": [0, 255] },
      "fields": [
        { "id": "name", "type": "u8", "value": { "kind": "ascii", "length": 11 } },
        { "id": "_pad", "type": "u8", "reserved": true, "value": { "kind": "ascii", "length": 5 } },
        { "id": "memberCount", "type": "u8", "value": { "kind": "integer" } },
        { "id": "members", "type": "u16", "count": 64, "value": { "kind": "integer" } }
      ]
    }
  ],
  "zoneBindings": {
    "records": "zones",
    "nameField": "name",
    "membersField": "members",
    "memberCountField": "memberCount",
    "memberIndexBase": 1
  }
}
```

| Field | Role |
| --- | --- |
| `zoneBindings.records` | Struct id of zone records. |
| `zoneBindings.nameField` | Name field id (default `"name"`). |
| `zoneBindings.membersField` | Integer-array field id. |
| `zoneBindings.memberCountField` | Integer count field id. |
| `zoneBindings.memberIndexBase` | Stored channel-number base, `0` or `1` (default 0). |

## `channelBindings.displayNumberOffset`

Optional integer ≥ 0 (default 0) added to memory slot numbers shown in the UI. `RadioProgrammedChannel.channelNumber` and `RadioZone.channels` stay 0-based. Maps that set it need `minApiVersion` 18.15.0.

## Versioning

Adding `ui.section`, `ui.sectionOrder`, string `choices`, `ui.scale` / `ui.unit` / `ui.step`, `integer.scale`, `splitTones`, `profiles`, `ui.profileId`, settings group `layout` / `menuItems`, the paged-map fields above, `field.count`, `zoneBindings`, and `displayNumberOffset` are compatible type changes. A `feat` commit releases a minor version. You do not need to raise `minApiVersion` for maps that omit the fields.
