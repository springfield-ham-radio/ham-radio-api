import { describe, expect, it } from "vitest";
import type {
  RadioMemoryMap,
  RadioMemoryMapChannelBindings,
  RadioMemoryMapCountFrom,
  RadioMemoryMapEmptyWhen,
  RadioMemoryMapField,
  RadioMemoryMapFieldUi,
  RadioMemoryMapFirstGroup,
  RadioMemoryMapGroup,
  RadioMemoryMapPageTable,
  RadioMemoryMapProfile,
  RadioMemoryMapStruct,
  RadioMemoryMapStructUi,
  RadioMemoryMapValueKind,
  RadioMemoryMapZoneBindings,
} from "../../dist/index.js";

function fieldUi(ui: RadioMemoryMapFieldUi): RadioMemoryMapField {
  return {
    id: "contrast",
    type: "u8",
    ui,
  };
}

describe("RadioMemoryMapGroup menu layout", () => {
  it("should accept layout menu with menuItems for plain, notDecoded, and noSetting", () => {
    const group: RadioMemoryMapGroup = {
      id: "settings",
      label: "Settings",
      layout: "menu",
      menuItems: [
        { number: 0, label: "Squelch" },
        { number: 1, label: "Step", placeholder: "notDecoded" },
        { number: 2, label: "Reset", placeholder: "noSetting" },
      ],
    };

    expect(group.layout).toBe("menu");
    expect(group.menuItems).toHaveLength(3);
    expect(group.menuItems?.[0]?.label).toBe("Squelch");
    expect(group.menuItems?.[1]?.placeholder).toBe("notDecoded");
    expect(group.menuItems?.[2]?.placeholder).toBe("noSetting");
  });

  it("rejects invalid layout and placeholder values", () => {
    const badLayout: RadioMemoryMapGroup = {
      id: "settings",
      label: "Settings",
      // @ts-expect-error layout must be menu when set
      layout: "grid",
    };

    void badLayout;

    const badMenu: RadioMemoryMapGroup = {
      id: "settings",
      label: "Settings",
      layout: "menu",
      menuItems: [
        {
          number: 3,
          label: "Info",
          // @ts-expect-error placeholder must be notDecoded or noSetting
          placeholder: "x",
        },
      ],
    };

    void badMenu;
  });
});

describe("RadioMemoryMapFieldUi.section", () => {
  it("should accept a radio menu group name on ui", () => {
    const field = fieldUi({
      group: "settings",
      label: "Contrast",
      widget: "integer",
      section: "Display",
    });

    expect(field.ui?.section).toBe("Display");
  });

  it("should allow ui without a menu group name", () => {
    const field = fieldUi({
      group: "settings",
      label: "Squelch",
      widget: "integer",
      menu: { number: 0, code: "SQL" },
    });

    expect(field.ui?.section).toBeUndefined();
    expect(field.ui?.menu?.number).toBe(0);
  });

  it("should keep section off the field itself", () => {
    const field = fieldUi({
      group: "settings",
      label: "Beep",
      widget: "switch",
      section: "Display",
    });

    expect(field).not.toHaveProperty("section");
    expect(field.ui).toHaveProperty("section", "Display");
  });
});

describe("RadioMemoryMapFieldUi.sectionOrder", () => {
  it("should accept a section group order on ui", () => {
    const field = fieldUi({
      group: "settings",
      label: "Contrast",
      widget: "integer",
      section: "Display",
      sectionOrder: 1,
    });

    expect(field.ui?.sectionOrder).toBe(1);
  });

  it("should allow ui without a section group order", () => {
    const field = fieldUi({
      group: "settings",
      label: "Contrast",
      widget: "integer",
      section: "Display",
    });

    expect(field.ui?.sectionOrder).toBeUndefined();
  });

  it("should keep section order off the field itself", () => {
    const field = fieldUi({
      group: "settings",
      label: "Beep",
      widget: "switch",
      section: "Display",
      sectionOrder: 2,
      order: 10,
    });

    expect(field).not.toHaveProperty("sectionOrder");
    expect(field.ui).toHaveProperty("sectionOrder", 2);
    expect(field.ui?.order).toBe(10);
  });
});

describe("RadioMemoryMapFieldUi.display scale", () => {
  it("should accept scale, unit, and step on ui", () => {
    const field = fieldUi({
      group: "channel",
      label: "Split offset",
      widget: "integer",
      scale: 1_000_000,
      unit: "MHz",
      step: 0.1,
    });

    expect(field.ui?.scale).toBe(1_000_000);
    expect(field.ui?.unit).toBe("MHz");
    expect(field.ui?.step).toBe(0.1);
  });

  it("should allow ui without display scaling", () => {
    const field = fieldUi({
      group: "settings",
      label: "Squelch",
      widget: "integer",
    });

    expect(field.ui?.scale).toBeUndefined();
    expect(field.ui?.unit).toBeUndefined();
    expect(field.ui?.step).toBeUndefined();
  });

  it("should keep scale, unit, and step off the field itself", () => {
    const field = fieldUi({
      group: "channel",
      label: "RX frequency",
      widget: "integer",
      scale: 1_000_000,
      unit: "MHz",
      step: 0.01,
    });

    expect(field).not.toHaveProperty("scale");
    expect(field).not.toHaveProperty("unit");
    expect(field).not.toHaveProperty("step");
    expect(field.ui).toHaveProperty("scale", 1_000_000);
    expect(field.ui).toHaveProperty("unit", "MHz");
    expect(field.ui).toHaveProperty("step", 0.01);
  });
});

describe("RadioMemoryMapValueKind integer scale", () => {
  it("accepts numeric scale on integer fields", () => {
    const value: RadioMemoryMapValueKind = {
      kind: "integer",
      min: 0,
      scale: 10,
    };

    expect(value.kind).toBe("integer");
  });

  it("rejects non-numeric scale", () => {
    const badScale: RadioMemoryMapValueKind = {
      kind: "integer",
      min: 0,
      // @ts-expect-error scale must be numeric
      scale: "10",
    };

    void badScale;
  });
});

describe("RadioMemoryMapChannelBindings split tones", () => {
  it("accepts splitTones with string receiveTone and transmitTone", () => {
    const bindings: RadioMemoryMapChannelBindings = {
      records: "channels",
      receiveFrequency: "rxFreq",
      transmitFrequency: "txFreq",
      receiveTone: "rxToneCode",
      transmitTone: "txToneCode",
      splitTones: {
        receive: { mode: "rxToneType", code: "rxToneCode" },
        transmit: { mode: "txToneType", code: "txToneCode" },
        ctcss: [670, 693, 719],
        dcs: [23, 25, 26],
      },
    };

    expect(bindings.splitTones?.ctcss).toHaveLength(3);
    expect(bindings.receiveTone).toBe("rxToneCode");
  });

  it("requires dcs on splitTones", () => {
    const splitMissingDcs = {
      receive: { mode: "rxToneType", code: "rxToneCode" },
      transmit: { mode: "txToneType", code: "txToneCode" },
      ctcss: [670],
    };

    const badSplit: RadioMemoryMapChannelBindings = {
      records: "channels",
      receiveFrequency: "rxFreq",
      transmitFrequency: "txFreq",
      receiveTone: "rxToneCode",
      transmitTone: "txToneCode",
      // @ts-expect-error splitTones requires dcs
      splitTones: splitMissingDcs,
    };

    void badSplit;
  });
});

describe("RadioMemoryMapChannelBindings", () => {
  const baseBindings: RadioMemoryMapChannelBindings = {
    records: "channels",
    receiveFrequency: "rxFreq",
    transmitFrequency: "txFreq",
    receiveTone: "rxTone",
    transmitTone: "txTone",
  };

  it("should accept bindings without specials", () => {
    expect(baseBindings.specials).toBeUndefined();
    expect(baseBindings.records).toBe("channels");
  });

  it("should accept TH-D74-style special channel labels after regular slots", () => {
    const bindings: RadioMemoryMapChannelBindings = {
      ...baseBindings,
      extras: "channelFlags",
      specials: {
        start: 1000,
        labels: [
          "L0",
          "L1",
          "L2",
          "U47",
          "U48",
          "U49",
          "Pri",
        ],
      },
    };

    const { start, labels } = bindings.specials!;

    expect(start).toBe(1000);
    expect(labels).toHaveLength(7);
    expect(labels[0]).toBe("L0");
    expect(labels.at(-1)).toBe("Pri");
    expect(start + labels.length - 1).toBe(1006);
  });
});

describe("RadioMemoryMapFieldUi.profileId", () => {
  it("should accept a profile id on ui", () => {
    const field = fieldUi({
      group: "settings",
      label: "PM recall",
      widget: "integer",
      profileId: "pm",
    });

    expect(field.ui?.profileId).toBe("pm");
  });

  it("should allow ui without a profile id", () => {
    const field = fieldUi({
      group: "settings",
      label: "Squelch",
      widget: "integer",
    });

    expect(field.ui?.profileId).toBeUndefined();
  });

  it("should keep profileId off the field itself", () => {
    const field = fieldUi({
      group: "settings",
      label: "PM name",
      widget: "text",
      profileId: "pm",
    });

    expect(field).not.toHaveProperty("profileId");
    expect(field.ui).toHaveProperty("profileId", "pm");
  });
});

describe("RadioMemoryMap.profiles", () => {
  const pmProfile: RadioMemoryMapProfile = {
    id: "pm",
    label: "Programmable Memory",
    structs: ["pm", "pmNames"],
    slots: ["PM0 (OFF)", "PM1", "PM2"],
    activeField: "block1.pmrecall",
    nameSource: {
      struct: "pmNames",
      field: "pmname",
      startIndex: 1,
    },
  };

  it("should accept a map without profiles", () => {
    const map: RadioMemoryMap = {
      structs: [],
    };

    expect(map.profiles).toBeUndefined();
  });

  it("should accept programmable-memory profiles with slot labels and nameSource", () => {
    const map: RadioMemoryMap = {
      structs: [],
      profiles: [pmProfile],
    };

    expect(map.profiles).toHaveLength(1);
    expect(map.profiles?.[0]?.id).toBe("pm");
    expect(map.profiles?.[0]?.slots[0]).toBe("PM0 (OFF)");
    expect(map.profiles?.[0]?.activeField).toBe("block1.pmrecall");
    expect(map.profiles?.[0]?.nameSource?.startIndex).toBe(1);
  });

  it("should allow a profile without activeField or nameSource", () => {
    const profile: RadioMemoryMapProfile = {
      id: "pm",
      label: "Programmable Memory",
      structs: ["pm"],
      slots: ["PM0 (OFF)", "PM1"],
    };

    expect(profile.activeField).toBeUndefined();
    expect(profile.nameSource).toBeUndefined();
  });

  it("requires slots on a profile", () => {
    const profileMissingSlots = {
      id: "pm",
      label: "Programmable Memory",
      structs: ["pm"],
    };

    // @ts-expect-error profile requires slots
    const badProfile: RadioMemoryMapProfile = {
      ...profileMissingSlots,
    };

    void badProfile;
  });
});

describe("RadioMemoryMapStruct.ui", () => {
  it("should accept a struct with display label and group", () => {
    const ui: RadioMemoryMapStructUi = { label: "Radio settings", group: "radio" };
    const struct: RadioMemoryMapStruct = {
      id: "settings",
      seek: "0x0E20",
      fields: [],
      ui,
    };

    expect(struct.ui?.label).toBe("Radio settings");
    expect(struct.ui?.group).toBe("radio");
  });

  it("should allow a struct without ui", () => {
    const struct: RadioMemoryMapStruct = {
      id: "settings",
      seek: "0x0E20",
      fields: [],
    };

    expect(struct.ui).toBeUndefined();
  });

  it("should keep display metadata on ui", () => {
    const struct: RadioMemoryMapStruct = {
      id: "settings",
      seek: "0x0E20",
      fields: [],
      ui: { label: "Radio settings", group: "radio" },
    };

    expect(struct).not.toHaveProperty("label");
    expect(struct).not.toHaveProperty("group");
    expect(struct.ui).toHaveProperty("label", "Radio settings");
    expect(struct.ui).toHaveProperty("group", "radio");
  });
});

describe("RadioMemoryMap.pageTable", () => {
  const pageTable: RadioMemoryMapPageTable = {
    segment: "mainConfig",
    pageSize: 4096,
    tagOffset: 4095,
  };

  it("should accept paged-only fields in a map that sets pageTable", () => {
    const tone: RadioMemoryMapValueKind = { kind: "bcd-tone" };
    const map: RadioMemoryMap = {
      pageTable,
      structs: [
        {
          id: "channels",
          seek: "0x12010",
          count: 4000,
          stride: 48,
          firstGroup: { size: 84, pad: 48 },
          groupSize: 85,
          groupPad: 16,
          countFrom: "0x12000",
          emptyWhen: { offset: 19, equals: [0, 255] },
          fields: [{ id: "rxTone", type: "u16", value: tone }],
        },
      ],
    };

    const [channels] = map.structs;
    expect(map.pageTable?.tagOffset).toBe(4095);
    expect(channels?.firstGroup).toEqual({ size: 84, pad: 48 });
    expect(channels?.emptyWhen?.equals).toEqual([0, 255]);
    expect(channels?.fields[0]?.value?.kind).toBe("bcd-tone");
  });

  it("requires pageSize on pageTable", () => {
    // @ts-expect-error pageTable requires pageSize
    const bad: RadioMemoryMapPageTable = { segment: "mainConfig", tagOffset: 4095 };

    void bad;
  });

  it("requires numeric firstGroup size and pad", () => {
    // @ts-expect-error firstGroup requires pad
    const missingPad: RadioMemoryMapFirstGroup = { size: 84 };
    // @ts-expect-error firstGroup size must be numeric
    const hexSize: RadioMemoryMapFirstGroup = { size: "0x54", pad: 48 };

    void missingPad;
    void hexSize;
  });
});

describe("RadioMemoryMapEmptyWhen", () => {
  it("should keep a single equals byte valid", () => {
    const rule: RadioMemoryMapEmptyWhen = { equals: 0xff };

    expect(rule.equals).toBe(0xff);
  });

  it("rejects non-numeric equals entries", () => {
    const badEquals: RadioMemoryMapEmptyWhen = {
      // @ts-expect-error equals must be bytes
      equals: ["0"],
    };

    void badEquals;
  });
});

describe("RadioMemoryMap zones and scalar arrays", () => {
  const pageTable: RadioMemoryMapPageTable = {
    segment: "mainConfig",
    pageSize: 4096,
    tagOffset: 4095,
  };

  const zoneBindings: RadioMemoryMapZoneBindings = {
    records: "zones",
    nameField: "name",
    membersField: "members",
    memberCountField: "memberCount",
    memberIndexBase: 1,
  };

  it("should accept u8 countFrom, field.count and zoneBindings with pageTable", () => {
    const map: RadioMemoryMap = {
      pageTable,
      structs: [
        {
          id: "zones",
          seek: "0x5C010",
          count: 250,
          stride: 145,
          firstGroup: { size: 28, pad: 20 },
          groupSize: 28,
          groupPad: 36,
          countFrom: { seek: "0x5C000", type: "u8" },
          emptyWhen: { offset: 0, equals: [0, 255] },
          fields: [
            { id: "name", type: "u8", value: { kind: "ascii", length: 11 } },
            { id: "_pad", type: "u8", reserved: true, value: { kind: "ascii", length: 5 } },
            { id: "memberCount", type: "u8", value: { kind: "integer" } },
            { id: "members", type: "u16", count: 64, value: { kind: "integer" } },
          ],
        },
      ],
      zoneBindings,
      channelBindings: {
        records: "channels",
        receiveFrequency: "rx",
        transmitFrequency: "tx",
        receiveTone: "rtx",
        transmitTone: "ttx",
        displayNumberOffset: 1,
      },
    };

    const [zones] = map.structs;
    expect(zones?.countFrom).toEqual({ seek: "0x5C000", type: "u8" });
    expect(zones?.fields[3]?.count).toBe(64);
    expect(map.zoneBindings?.memberIndexBase).toBe(1);
    expect(map.channelBindings?.displayNumberOffset).toBe(1);
  });

  it("should keep bare countFrom as number or string", () => {
    const fromAddress: RadioMemoryMapCountFrom = "0x12000";
    const fromNumber: RadioMemoryMapCountFrom = 0x12000;

    expect(fromAddress).toBe("0x12000");
    expect(fromNumber).toBe(0x12000);
  });

  it("rejects invalid countFrom type and zoneBindings memberIndexBase", () => {
    const badCountFrom: RadioMemoryMapCountFrom = {
      seek: "0x5C000",
      // @ts-expect-error countFrom type must be u8 or u16
      type: "u32",
    };
    const badBase: RadioMemoryMapZoneBindings = {
      records: "zones",
      membersField: "members",
      memberCountField: "memberCount",
      // @ts-expect-error memberIndexBase must be 0 or 1
      memberIndexBase: 2,
    };

    void badCountFrom;
    void badBase;
  });

  it("requires zoneBindings member fields", () => {
    // @ts-expect-error zoneBindings requires membersField
    const missingMembers: RadioMemoryMapZoneBindings = {
      records: "zones",
      memberCountField: "memberCount",
    };

    void missingMembers;
  });

  it("requires numeric field count", () => {
    const field: RadioMemoryMapField = {
      id: "members",
      type: "u16",
      // @ts-expect-error field count must be numeric
      count: "64",
      value: { kind: "integer" },
    };

    void field;
  });
});
