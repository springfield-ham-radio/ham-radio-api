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

Optional multiplier on the `integer` value kind (same role as on `lbcd` and `digits`). After the raw little-endian integer is read, the decoded setting is `raw × scale` (default `scale` 1). On encode, the EEPROM word is `round(setting ÷ scale)` clamped to field min/max.

Use this when a whole-byte integer stores coarser units than the portable model expects. Quansheng UV-K5 stock channel RX/TX frequencies are u32 words in 10 Hz steps; `scale: 10` yields Hz for `channelBindings` and `RadioChannel`.

```json
{
  "id": "rxFreq",
  "type": "u32",
  "value": { "kind": "integer", "scale": 10, "min": 0 }
}
```

A stored little-endian word `60 92 DF 00` is raw `14652000`; with `scale: 10` the decoded frequency is `146520000` Hz (146.520 MHz).

Schemas that mirror `RadioMemoryMapValueKind` should allow optional positive numeric `scale` on `integer` only. Omit `scale` when the stored integer is already in final units.

## Split tone bindings (`channelBindings`)

When each tone side stores a **mode** (off, CTCSS, DCS, reverse DCS, …) and a **code index** in separate fields—as on Quansheng UV-K5 stock—bind tones with `{ "mode": "<fieldId>", "code": "<fieldId>" }` instead of a single field id. Kenwood-style boolean `tone_mode` / `ctcss_mode` flags are unchanged; they use string field ids on `receiveTone` / `transmitTone` as today.

Declare lookup tables once on `channelBindings.toneTables`:

| Field | Role |
| --- | --- |
| `ctcss` | CTCSS list in Hz × 10 (same order as `ctcss-index` `values`) |
| `dcs` | DCS code list (same order as `dcs-index` `values`) |
| `noneMode` | EEPROM mode meaning no tone (default `0`) |
| `ctcssMode` | EEPROM mode meaning CTCSS (default `1`) |
| `dcsMode` | EEPROM mode meaning DCS (default `2`) |
| `reverseDcsMode` | EEPROM mode meaning reverse DCS (default `3`) |

Example (UV-K5-style channel record):

```json
"channelBindings": {
  "records": "channels",
  "receiveFrequency": "rxFreq",
  "transmitFrequency": "txFreq",
  "receiveTone": { "mode": "rxToneType", "code": "rxToneCode" },
  "transmitTone": { "mode": "txToneType", "code": "txToneCode" },
  "toneTables": {
    "ctcss": [670, 693, 719],
    "dcs": [23, 25, 26]
  }
}
```

Maps that bind `receiveTone` / `transmitTone` to a single field id (`tone`, `ctcss-index`, …) stay valid and behave as before. Schemas that mirror `RadioMemoryMapChannelBindings` should accept `receiveTone` and `transmitTone` as either a non-empty string or a `{ mode, code }` object, and optional `toneTables` with required `ctcss` and `dcs` arrays when either tone side uses the split form.

## Versioning

Adding `ui.section`, `ui.sectionOrder`, string `choices`, `ui.scale` / `ui.unit` / `ui.step`, `integer.scale`, and split tone bindings are compatible type changes. A `feat` commit releases a minor version. You do not need to raise `minApiVersion` for maps that omit the fields.

ADR 0015 (integer scale and split tone bindings) will be recorded in **ham-radio-docs** when the utils decoder lands; this package has no `docs/adr` tree.
