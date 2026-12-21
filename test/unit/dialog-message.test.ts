import { describe, expect, it } from "vitest";
import type { Radio, RadioDialogMessage } from "../../dist/index.js";
import {
  RADIO_DIALOG_MESSAGE_BODY_MAX_LENGTH,
  RADIO_DIALOG_MESSAGE_TITLE_MAX_LENGTH,
  validateRadioDialogMessage,
} from "../../dist/index.js";

describe("validateRadioDialogMessage", () => {
  it("should accept undefined when the field is omitted", () => {
    const result = validateRadioDialogMessage("readMessage", undefined);

    expect(result.isValid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it("should accept a minimal info message", () => {
    const result = validateRadioDialogMessage("writeMessage", {
      title: "Use the micro-USB port",
      body: "Connect a data-capable USB cable to the side connector.",
    });

    expect(result.isValid).toBe(true);
  });

  it("should accept warning severity", () => {
    const result = validateRadioDialogMessage("writeMessage", {
      title: "Cable",
      body: "Use micro-USB.",
      severity: "warning",
    });

    expect(result.isValid).toBe(true);
  });

  it("should reject non-objects", () => {
    const result = validateRadioDialogMessage("readMessage", "text");

    expect(result.isValid).toBe(false);
    expect(result.errors[0]).toContain("must be an object");
  });

  it("should reject whitespace-only title and body", () => {
    const titleResult = validateRadioDialogMessage("readMessage", { title: "  ", body: "ok" });
    const bodyResult = validateRadioDialogMessage("readMessage", { title: "ok", body: "\n\t  " });

    expect(titleResult.isValid).toBe(false);
    expect(bodyResult.isValid).toBe(false);
    expect(titleResult.errors[0]).toContain("title");
    expect(bodyResult.errors[0]).toContain("body");
  });

  it("should reject invalid severity", () => {
    const result = validateRadioDialogMessage("readMessage", {
      title: "Setup",
      body: "Steps here.",
      severity: "error",
    });

    expect(result.isValid).toBe(false);
    expect(result.errors[0]).toContain("severity");
  });

  it("should reject title and body over max length", () => {
    const longTitle = "x".repeat(RADIO_DIALOG_MESSAGE_TITLE_MAX_LENGTH + 1);
    const longBody = "y".repeat(RADIO_DIALOG_MESSAGE_BODY_MAX_LENGTH + 1);

    expect(validateRadioDialogMessage("readMessage", { title: longTitle, body: "ok" }).isValid).toBe(false);
    expect(validateRadioDialogMessage("readMessage", { title: "ok", body: longBody }).isValid).toBe(false);
  });

  it("should allow tab and newline in body but reject other control characters", () => {
    const allowed = validateRadioDialogMessage("readMessage", {
      title: "Setup",
      body: "Line one\nLine two\tindented",
    });
    const denied = validateRadioDialogMessage("readMessage", {
      title: "Setup",
      body: "bad\u0007bell",
    });

    expect(allowed.isValid).toBe(true);
    expect(denied.isValid).toBe(false);
    expect(denied.errors[0]).toContain("control characters");
  });

  it("should accept a title-only message with body omitted", () => {
    const message: RadioDialogMessage = { title: "Use the rear USB port" };
    const result = validateRadioDialogMessage("readMessage", message);

    expect(result.isValid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it("should accept a title-only message with body explicitly undefined", () => {
    const result = validateRadioDialogMessage("writeMessage", {
      title: "Use the rear USB port",
      body: undefined,
      severity: "warning",
    });

    expect(result.isValid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it("should reject an empty or whitespace-only body when present", () => {
    for (const body of ["", " ", "\n\t  "]) {
      const result = validateRadioDialogMessage("readMessage", { title: "Setup", body });

      expect(result.isValid).toBe(false);
      expect(result.errors).toEqual(["readMessage.body must not be empty"]);
    }
  });

  it("should reject a non-string body when present", () => {
    for (const body of [null, 42, {}, []]) {
      const result = validateRadioDialogMessage("readMessage", { title: "Setup", body });

      expect(result.isValid).toBe(false);
      expect(result.errors).toEqual(["readMessage.body must be a string"]);
    }
  });

  it("should still reject a missing title when body is omitted", () => {
    const result = validateRadioDialogMessage("catMessage", {});

    expect(result.isValid).toBe(false);
    expect(result.errors).toEqual(["catMessage.title must be a string"]);
  });

  describe("catMessage", () => {
    it("should accept undefined when catMessage is omitted", () => {
      const result = validateRadioDialogMessage("catMessage", undefined);

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it("should validate a catMessage set on a Radio", () => {
      const catMessage: Radio["catMessage"] = {
        title: "Connect to the CAT port",
        body: "Use the USB-B port on the rear panel, not the front data jack.",
        severity: "warning",
      };
      const radio: Pick<Radio, "catMessage"> = { catMessage };

      const result = validateRadioDialogMessage("catMessage", radio.catMessage);

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it("should accept a title-only catMessage", () => {
      const radio: Pick<Radio, "catMessage"> = { catMessage: { title: "Connect to the CAT port" } };

      expect(validateRadioDialogMessage("catMessage", radio.catMessage).isValid).toBe(true);
    });

    it("should prefix errors with the catMessage field path", () => {
      const result = validateRadioDialogMessage("catMessage", {
        title: "Setup",
        body: "  ",
        severity: "error",
      });

      expect(result.isValid).toBe(false);
      expect(result.errors).toEqual(["catMessage.body must not be empty", 'catMessage.severity must be "info" or "warning"']);
    });
  });
});
