import { describe, expect, expectTypeOf, it } from "vitest";
import type {
  Radio,
  RadioDriver,
  RadioExchange,
  RadioExpect,
  RadioFrameTransformXor,
  RadioFraming,
  RadioFirmwareRule,
  RadioMemoryConfig,
  RadioProtocolExchangeStep,
  RadioProtocolStep,
  RadioWriteOptions,
} from "../../src/index.js";
import { RadioModelId } from "../../src/branded-types/radio-model-id.js";

const quanshengFraming: RadioFraming = {
  layout: [
    { id: "header", type: "const", bytes: ["0xAB", "0xCD"] },
    { id: "len", type: "length", size: 2, endianness: "little", counts: ["payload"] },
    { id: "payload", type: "payload" },
    {
      id: "crc",
      type: "checksum",
      algorithm: "crc16-xmodem",
      endianness: "little",
      covers: ["payload"],
    },
    { id: "footer", type: "const", bytes: ["0xDC", "0xBA"] },
  ],
  transforms: [
    {
      type: "xor",
      covers: ["payload", "crc"],
      key: [
        "0x16",
        "0x6C",
        "0x14",
        "0xE6",
        "0x2E",
        "0x91",
        "0x0D",
        "0x40",
        "0x21",
        "0x35",
        "0xD5",
        "0x40",
        "0x13",
        "0x03",
        "0xE9",
        "0x80",
      ],
    },
  ],
  decode: { verifyChecksum: false, resync: "header", maxFrameBytes: 256 },
};

const quanshengMemoryConfig: RadioMemoryConfig = {
  chunkSize: 128,
  addressSize: 2,
  addressEndianness: "little",
  segments: {
    channels: { startAddress: 0, endAddress: 3423 },
    attributes: { startAddress: 3424, endAddress: 3631 },
    settings: { startAddress: 3632, endAddress: 3919 },
    names: { startAddress: 3920, endAddress: 7119 },
    misc: { startAddress: 7120, endAddress: 7423 },
    calibration: { startAddress: 7424, endAddress: 8191 },
  },
  protect: [
    { startAddress: 3888, endAddress: 3903, reason: "AES key" },
    { startAddress: 7424, endAddress: 8191, reason: "calibration" },
  ],
};

const quanshengReadExpect: RadioExpect = [
  "0x1C",
  "0x05",
  "$length:u16le+4",
  "$address",
  "$length",
  "0x00",
  "$data",
];

const quanshengHelloStep: RadioProtocolStep = {
  description: "Hello and firmware version",
  send: ["0x14", "0x05", "0x04", "0x00", "$session"],
  expect: { prefix: ["0x15", "0x05"] },
  extract: {
    firmwareVersion: { offset: 4, length: 16, type: "ascii", trim: "nul" },
  },
  failWhen: [
    {
      prefix: ["0x18", "0x05"],
      message: "The radio is in firmware update mode. Turn it off and on normally, then try again.",
    },
  ],
  retry: { attempts: 5, delayMs: 200, on: ["timeout"] },
  timeout: 1000,
};

const quanshengStockRadio: Radio = {
  id: {
    model: RadioModelId("quansheng-uvk5-stock"),
    name: "Quansheng UV-K5 (stock firmware)",
    manufacturer: "Quansheng",
    family: "quansheng-uvk5",
  },
  version: "1.0.0",
  description: "Stock firmware read-only beta sketch for type-checking",
  settingsSchema: {
    model: RadioModelId("quansheng-uvk5-stock"),
    settingsSchema: {},
    channelSchema: {},
  },
  serialConfig: { baudRate: 38400, dataBits: 8, stopBits: 1, parity: "none" },
  framing: quanshengFraming,
  session: { token: { length: 4, value: "random" }, idleTimeoutMs: 6000 },
  firmware: {
    variable: "firmwareVersion",
    label: "Quansheng stock firmware 2.01.x",
    match: { prefix: "k5_2.01." },
    onMismatch: { write: "refuse", read: "warn" },
    message: "This driver is for Quansheng stock firmware 2.01.x. The radio reports {value}.",
  },
  memoryConfig: quanshengMemoryConfig,
  readMemory: [
    quanshengHelloStep,
    {
      description: "Read EEPROM",
      read: {
        segments: ["channels", "attributes", "settings", "names", "misc", "calibration"],
        send: ["0x1B", "0x05", "0x08", "0x00", "$address", "$length", "0x00", "$session"],
        expect: quanshengReadExpect,
        timeout: 1000,
      },
    },
  ],
  writeMemory: [],
};

const legacyBaofengStyle: Radio = {
  id: {
    model: RadioModelId("baofeng-uv5r"),
    name: "Baofeng UV-5R",
    manufacturer: "Baofeng",
  },
  version: "3.8.0",
  description: "Legacy untyped placeholders",
  settingsSchema: {
    model: RadioModelId("baofeng-uv5r"),
    settingsSchema: {},
    channelSchema: {},
  },
  serialConfig: { baudRate: 9600 },
  memoryConfig: {
    chunkSize: 16,
    addressSize: 2,
    addressEndianness: "big",
    segments: {
      channels: { startAddress: 0, endAddress: 100 },
    },
  },
  readMemory: [
    {
      read: {
        segments: ["channels"],
        send: ["S", "$address", "$chunkSize"],
        expect: ["X", "$address", "$length", "$data"],
      },
    },
  ],
  writeMemory: [
    {
      write: {
        segments: ["channels"],
        send: ["X", "$address", "$length", "$data"],
        expect: 0x06,
        chunkSize: 16,
        delay: 50,
        skip: [{ startAddress: 0, endAddress: 0 }],
      },
    },
  ],
};

const kenwoodStyle: Radio = {
  id: {
    model: RadioModelId("kenwood-th-d74"),
    name: "Kenwood TH-D74",
    manufacturer: "Kenwood",
  },
  version: "3.8.0",
  description: "Clone baud switch, CAT until delimiter, onError cleanup",
  settingsSchema: {
    model: RadioModelId("kenwood-th-d74"),
    settingsSchema: {},
    channelSchema: {},
  },
  serialConfig: { baudRate: 9600 },
  memoryConfig: {
    chunkSize: 64,
    addressSize: 3,
    addressEndianness: "big",
    segments: {
      channels: { startAddress: 0, endAddress: 999 },
    },
  },
  readMemory: [
    { send: ["\r"], expect: { until: "\r" }, delay: 100 },
    { setBaudRate: 57600 },
    {
      read: {
        segments: ["channels"],
        send: ["R"],
        expect: ["$data"],
        ack: { send: ["\x06"], expect: 0x06, timeout: 50 },
        delay: 50,
      },
    },
    {
      catRead: {
        segment: "channels",
        count: 16,
        recordSize: 32,
        pack: "kenwood-th-f6",
        timeout: 2000,
      },
    },
  ],
  writeMemory: [
    {
      write: {
        segments: ["channels"],
        send: ["W", "$address", "$length", "$data"],
        expect: 0x06,
      },
    },
  ],
  onError: {
    readMemory: [{ setBaudRate: 57600 }, { send: ["E"] }],
    writeMemory: [{ setBaudRate: 57600 }, { send: ["E"] }],
  },
};

function assertFirmwareRule(rule: RadioFirmwareRule) {
  return rule;
}

describe("protocol framing types", () => {
  it("types Quansheng, Baofeng and Kenwood-shaped configs as Radio", () => {
    expectTypeOf(quanshengStockRadio).toMatchTypeOf<Radio>();
    expectTypeOf(legacyBaofengStyle).toMatchTypeOf<Radio>();
    expectTypeOf(kenwoodStyle).toMatchTypeOf<Radio>();
  });

  it("accepts a Quansheng stock config with framing, extract and firmware gate", () => {
    expect(quanshengStockRadio.framing?.layout).toHaveLength(5);
    expect(quanshengStockRadio.writeMemory).toHaveLength(0);
    expect(quanshengStockRadio.firmware?.match).toEqual({ prefix: "k5_2.01." });
    expect(quanshengStockRadio.memoryConfig.segments.settings).toEqual({
      startAddress: 3632,
      endAddress: 3919,
    });
  });

  it("accepts legacy configs without framing or firmware", () => {
    expect(legacyBaofengStyle.framing).toBeUndefined();
    expect(legacyBaofengStyle.readMemory[0]).toMatchObject({
      read: { expect: ["X", "$address", "$length", "$data"] },
    });
  });

  it("accepts Kenwood-style onError, setBaudRate and until expects", () => {
    expect(kenwoodStyle.onError?.readMemory).toHaveLength(2);
    expect(kenwoodStyle.readMemory[0]).toMatchObject({ expect: { until: "\r" } });
    expect(kenwoodStyle.readMemory[1]).toMatchObject({ setBaudRate: 57600 });
    expect(kenwoodStyle.readMemory[2]).toMatchObject({ read: { ack: { expect: 0x06 } } });
  });

  it("allows optional writeRadio options and getLastSessionInfo on RadioDriver", () => {
    const options: RadioWriteOptions = { verify: false };
    expect(options.verify).toBe(false);

    const driver: RadioDriver = {
      readRadio: async () => ({ radioModel: RadioModelId("test"), contents: new Uint8Array(0) }),
      writeRadio: async (_path, _memory, _progress, writeOptions?) => {
        expect(writeOptions?.verify).toBe(true);
      },
      getLastSessionInfo: () => ({
        operation: "readMemory",
        completed: true,
        extracts: { firmwareVersion: "k5_2.01.23" },
        firmware: {
          variable: "firmwareVersion",
          value: "k5_2.01.23",
          label: "Stock",
          matched: true,
          action: "pass",
        },
      }),
    };

    void driver.writeRadio(
      "port",
      { radioModel: RadioModelId("test"), contents: new Uint8Array(0) },
      { isCanceled: false, setValue: () => {} },
      { verify: true },
    );
    expect(driver.getLastSessionInfo?.()?.firmware?.action).toBe("pass");
  });
});

// Compile-time locks (checked by `tsc -p tsconfig.test.json`).
assertFirmwareRule({
  variable: "firmwareVersion",
  label: "Stock",
  match: { prefix: "k5_" },
  onMismatch: { write: "refuse", read: "warn" },
});

assertFirmwareRule({
  variable: "firmwareVersion",
  label: "Stock",
  match: { prefix: "k5_" },
  // @ts-expect-error write onMismatch must be refuse
  onMismatch: { write: "warn" },
});

const exchangeWithExtract: RadioExchange = {
  send: ["0x00"],
  extract: { firmwareVersion: { offset: 0, type: "ascii" } },
};

expectTypeOf(exchangeWithExtract.extract).not.toBeNever();

const badCapture: RadioExchange = {
  // @ts-expect-error step field is extract, not capture
  capture: { firmwareVersion: { offset: 0, type: "ascii" } },
};

void badCapture;

const badStage: RadioFrameTransformXor = {
  type: "xor",
  covers: ["payload"],
  key: ["0x00"],
  // @ts-expect-error transform stage is not in the api until a radio needs it
  stage: "beforeChecksum",
};

void badStage;

const badAckExtract: RadioProtocolExchangeStep = {
  send: ["\x06"],
  expect: 0x06,
  // @ts-expect-error ack exchanges do not support extract
  extract: { x: { offset: 0, type: "bytes" } },
};

void badAckExtract;