import { describe, expect, it } from "vitest";
import { formatFloat, OddsType, optionName, secToTime, winAmount } from "./odds";

describe("winAmount", () => {
  it("欧盘、港盘：金额 ×（欧盘赔率 − 1）", () => {
    expect(winAmount(OddsType.Euro, 100, 1.9)).toBeCloseTo(90);
    expect(winAmount(OddsType.HongKong, "50", 2.5)).toBeCloseTo(75);
    expect(winAmount(undefined, 100, 1.9)).toBeCloseTo(90);
  });

  it("马来盘：港盘赔率小于 1 时按赔率算，否则可赢等于投注额", () => {
    expect(winAmount(OddsType.Malay, 100, 1.9)).toBeCloseTo(90);
    expect(winAmount(OddsType.Malay, 100, 2.5)).toBe(100);
  });

  it("印尼盘：港盘赔率小于 1 时可赢等于投注额，否则按赔率算", () => {
    expect(winAmount(OddsType.Indo, 100, 1.9)).toBe(100);
    expect(winAmount(OddsType.Indo, 100, 2.5)).toBeCloseTo(150);
  });

  it("没填金额时为 0", () => {
    expect(winAmount(OddsType.Euro, "", 1.9)).toBe(0);
    expect(winAmount(OddsType.Euro, undefined, 1.9)).toBe(0);
  });
});

describe("optionName", () => {
  it("大小球或选项名已含全称时只用选项名，否则拼上队名", () => {
    expect(optionName({ mgNm: "Tài Xỉu", nm: "Tài 2.5", na: "Tài" })).toBe("Tài 2.5");
    expect(optionName({ mgNm: "Cược chấp", nm: "Arsenal -0.5", na: "Arsenal" })).toBe("Arsenal -0.5");
    expect(optionName({ mgNm: "Cược chấp", nm: "-0.5", na: "Arsenal" })).toBe("Arsenal -0.5");
  });
});

describe("secToTime / formatFloat", () => {
  it("秒数转 分:秒", () => {
    expect(secToTime(125)).toBe("2:05");
    expect(secToTime(0)).toBe("0:00");
    expect(secToTime(-1)).toBe("");
    expect(secToTime(NaN)).toBe("");
  });

  it("金额保留两位，不是数字时为空", () => {
    expect(formatFloat(1.236)).toBe("1.24");
    expect(formatFloat("12")).toBe("12.00");
    expect(formatFloat("abc")).toBe("");
    expect(formatFloat(null)).toBe("");
  });
});
