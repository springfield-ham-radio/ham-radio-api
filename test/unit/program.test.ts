import { describe, expect, it } from "vitest";
import type { RadioProgram, RadioSettingValue, RadioZone } from "../../dist/index.js";

describe("RadioProgram.zones", () => {
  it("should accept optional zones on RadioProgram", () => {
    const zone: RadioZone = {
      zoneNumber: 0,
      name: "Alpha",
      channels: [0, 2, 5],
    };
    const withZones: RadioProgram = {
      settings: {},
      channels: [],
      zones: [zone],
    };
    const withoutZones: RadioProgram = {
      settings: {},
      channels: [],
    };

    expect(withZones.zones?.[0]?.channels).toEqual([0, 2, 5]);
    expect(withoutZones.zones).toBeUndefined();
  });

  it("rejects invalid zone shape", () => {
    const badZone: RadioZone = {
      zoneNumber: 0,
      // @ts-expect-error zone name must be a string
      name: 1,
      // @ts-expect-error zone channels must be numbers
      channels: ["0"],
    };

    void badZone;
  });
});

describe("RadioSettingValue integer arrays", () => {
  it("should allow number[] as RadioSettingValue in settings", () => {
    const members: RadioSettingValue = [1, 2, 3];
    const settings: RadioProgram["settings"] = { members };

    expect(settings.members).toEqual([1, 2, 3]);
  });
});
