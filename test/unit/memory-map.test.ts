import { describe, expect, it } from "vitest";
import type {
  RadioMemoryMap,
  RadioMemoryMapChannelBindings,
  RadioMemoryMapEmptyWhen,
  RadioMemoryMapField,
  RadioMemoryMapFieldUi,
  RadioMemoryMapFirstGroup,
  RadioMemoryMapPageTable,
  RadioMemoryMapProfile,
  RadioMemoryMapStruct,
  RadioMemoryMapStructUi,
  RadioMemoryMapValueKind,
} from "../../dist/index.js";

function fieldUi(ui: RadioMemoryMapFieldUi): RadioMemoryMapField {
  return {
    id: "contrast",
    type: "u8",
    ui,
  };
}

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

  it("should accept a map with pageTable", () => {
    const map: RadioMemoryMap = {
      structs: [],
      pageTable,
    };

    expect(map.pageTable?.segment).toBe("mainConfig");
    expect(map.pageTable?.pageSize).toBe(4096);
  });

  it("should allow a map without pageTable", () => {
    const map: RadioMemoryMap = { structs: [] };

    expect(map.pageTable).toBeUndefined();
  });

  it("requires pageSize on pageTable", () => {
    const missingPageSize = {
      segment: "mainConfig",
      tagOffset: 4095,
    };

    // @ts-expect-error pageTable requires pageSize
    const bad: RadioMemoryMapPageTable = missingPageSize;

    void bad;
  });
});

describe("RadioMemoryMapStruct.firstGroup and countFrom", () => {
  it("should accept firstGroup with groupSize and groupPad", () => {
    const firstGroup: RadioMemoryMapFirstGroup = { size: 84, pad: 48 };
    const struct: RadioMemoryMapStruct = {
      id: "channels",
      seek: "0x12010",
      count: 4000,
      stride: 48,
      firstGroup,
      groupSize: 85,
      groupPad: 16,
      fields: [],
    };

    expect(struct.firstGroup?.size).toBe(84);
    expect(struct.groupPad).toBe(16);
  });

  it("requires pad on firstGroup", () => {
    const missingPad = { size: 84 };

    // @ts-expect-error firstGroup requires pad
    const bad: RadioMemoryMapFirstGroup = missingPad;

    void bad;
  });

  it("should accept countFrom as number or hex seek", () => {
    const withNumber: RadioMemoryMapStruct = {
      id: "channels",
      seek: "0x12010",
      countFrom: 0x12000,
      fields: [],
    };
    const withHex: RadioMemoryMapStruct = {
      id: "channels",
      seek: "0x12010",
      countFrom: "0x12000",
      fields: [],
    };

    expect(withNumber.countFrom).toBe(0x12000);
    expect(withHex.countFrom).toBe("0x12000");
  });
});

describe("RadioMemoryMapEmptyWhen", () => {
  it("should accept a single equals byte", () => {
    const rule: RadioMemoryMapEmptyWhen = { equals: 0xff };

    expect(rule.equals).toBe(0xff);
    expect(rule.offset).toBeUndefined();
  });

  it("should accept offset with list equals", () => {
    const rule: RadioMemoryMapEmptyWhen = { offset: 19, equals: [0, 255] };

    expect(rule.offset).toBe(19);
    expect(rule.equals).toEqual([0, 255]);
  });

  it("should accept list equals without offset", () => {
    const rule: RadioMemoryMapEmptyWhen = { equals: [0, 255] };

    expect(rule.equals).toEqual([0, 255]);
  });

  it("rejects non-numeric equals entries", () => {
    const badEquals: RadioMemoryMapEmptyWhen = {
      // @ts-expect-error equals must be bytes
      equals: ["0"],
    };

    void badEquals;
  });
});

describe("RadioMemoryMapValueKind bcd-tone", () => {
  it("accepts bcd-tone on a field value", () => {
    const value: RadioMemoryMapValueKind = { kind: "bcd-tone" };

    expect(value.kind).toBe("bcd-tone");
  });
});
