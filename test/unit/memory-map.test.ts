import { describe, expect, it } from "vitest";
import type {
  RadioMemoryMapChannelBindings,
  RadioMemoryMapField,
  RadioMemoryMapFieldUi,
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
