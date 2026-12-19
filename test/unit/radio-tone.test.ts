import { describe, expect, expectTypeOf, it } from "vitest";
import type { DcsPolarity, RadioTone } from "../../src/index.js";
import { RadioToneType } from "../../src/index.js";
import { DCS } from "../../src/radio/dcs.js";

describe("RadioTone DCS polarity (ADR 0017)", () => {
  it("accepts DCS tone without polarity", () => {
    const tone: RadioTone = { tone: DCS.D023, type: RadioToneType.DCS };
    expect(tone.tone).toBe(23);
    expect(tone.type).toBe(RadioToneType.DCS);
    expect(tone.polarity).toBeUndefined();
  });

  it("accepts DCS tone with normal polarity", () => {
    const tone: RadioTone = { tone: 23, type: RadioToneType.DCS, polarity: "N" };
    expect(tone.polarity).toBe("N");
  });

  it("accepts DCS tone with reverse polarity", () => {
    const tone: RadioTone = { tone: 23, type: RadioToneType.DCS, polarity: "R" };
    expect(tone.polarity).toBe("R");
  });

  it("exports DcsPolarity from the package entrypoint", () => {
    expectTypeOf<DcsPolarity>().toEqualTypeOf<"N" | "R">();
  });
});

const invalidPolarity: RadioTone = {
  tone: DCS.D023,
  type: RadioToneType.DCS,
  // @ts-expect-error polarity must be N or R
  polarity: "X",
};

void invalidPolarity;