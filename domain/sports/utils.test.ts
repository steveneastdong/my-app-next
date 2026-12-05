import { describe, expect, it } from "vitest";
import { showByMatchStatus, sportImg, sportImgLarge } from "./constants";
import type { MarketGroup, ScoreGroup } from "./types";
import { formatBeginTime, formatDay, getCurrentSc, getMks, sportName } from "./utils";

describe("getCurrentSc", () => {
  const scores = [
    { pe: 1001, tyg: 5, sc: [2, 1] },
    { pe: 1001, tyg: 6, sc: [7, 3] },
    { pe: 1002, tyg: 5, sc: [1, 0] },
  ] as ScoreGroup[];

  it("按时段取比分，可再限定比分类型", () => {
    expect(getCurrentSc(scores, 1002)).toEqual([1, 0]);
    expect(getCurrentSc(scores, "1001", 6)).toEqual([7, 3]);
  });

  it("没有数据或没有对应时段时为 null", () => {
    expect(getCurrentSc(undefined, 1001)).toBeNull();
    expect(getCurrentSc(scores, 9999)).toBeNull();
  });
});

describe("getMks", () => {
  it("取玩法的第一个盘口", () => {
    const first = { op: [1, 2] };
    expect(getMks([{ mty: 1000, mks: [first, { op: [3, 4] }] }] as unknown as MarketGroup[], 1000)).toBe(first);
  });

  it("没有盘口时给空位：独赢三个，其余两个", () => {
    expect(getMks([], 1005)).toEqual({ op: [null, null, null] });
    expect(getMks([{ mty: 1000, mks: [] }] as unknown as MarketGroup[], 1000)).toEqual({ op: [null, null] });
  });
});

describe("时间和名称", () => {
  it("开赛时间按本地时区格式化", () => {
    const ts = new Date(2026, 0, 5, 9, 7).getTime();
    expect(formatBeginTime(ts)).toBe("05-01 09:07");
    expect(formatDay(ts)).toBe("05-01");
  });

  it("运动名：斯诺克固定为 Bida，其余查语言表", () => {
    expect(sportName({ 1: "Bóng đá" }, 1)).toBe("Bóng đá");
    expect(sportName({ 16: "Snooker" }, 16)).toBe("Bida");
    expect(sportName(undefined, 1)).toBe("");
    expect(sportName({ 1: "Bóng đá" }, null)).toBe("");
  });
});

describe("公共常量", () => {
  it("运动图标：没有配置的运动返回 undefined，虚拟足球小图也用大图", () => {
    expect(sportImg(1)).toMatch(/\/SportsList\/football\.png$/);
    expect(sportImgLarge(1)).toMatch(/\/SportsList\/football-large\.png$/);
    expect(sportImg(1001)).toBe(sportImgLarge(1001));
    expect(sportImg(-1)).toBeUndefined();
  });

  it("比赛状态未知时按未开赛显示（只显示时间）", () => {
    expect(showByMatchStatus(5)).toEqual({ play: true, score: true, time: true });
    expect(showByMatchStatus(undefined)).toEqual({ play: false, score: false, time: true });
    expect(showByMatchStatus(999)).toEqual({ play: false, score: false, time: true });
  });
});
