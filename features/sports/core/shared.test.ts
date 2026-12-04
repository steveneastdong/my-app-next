import { describe, expect, it } from "vitest";
import { HOT_MTY_HANDICAP, hotSportOptions, MTY_HANDICAP, sportOptions } from "./constants";
import { compact, pickSportId } from "./shared";
import type { Statistics } from "@/lib/sports/types";

const stats = (ssl: { sid: number; c: number }[], ty = 1) => ({ sl: [{ ty, ssl }] }) as Statistics;

describe("pickSportId", () => {
  it("当前运动在该分类下有赛事就保留", () => {
    expect(pickSportId(stats([{ sid: 3, c: 2 }, { sid: 1, c: 5 }]), 1, 3)).toBe(3);
  });
  it("当前运动没有赛事时，换成排序最靠前的有赛事的运动", () => {
    // SPORTS_ORDER 里 1（足球）排在 3（篮球）前面
    expect(pickSportId(stats([{ sid: 3, c: 2 }, { sid: 1, c: 5 }, { sid: 2, c: 0 }]), 1, 2)).toBe(1);
  });
  it("赛事数为 0 的运动不算", () => {
    expect(pickSportId(stats([{ sid: 1, c: 0 }, { sid: 3, c: 1 }]), 1, 1)).toBe(3);
  });
  it("都没有赛事或没有统计时保持原值", () => {
    expect(pickSportId(stats([{ sid: 1, c: 0 }]), 1, 5)).toBe(5);
    expect(pickSportId(null, 1, 5)).toBe(5);
    expect(pickSportId(stats([{ sid: 1, c: 3 }], 3), 1, 5)).toBe(5);
  });
});

describe("compact", () => {
  it("去掉 null、undefined 和空字符串，保留 0 和 false", () => {
    expect(compact({ a: null, b: undefined, c: "", d: 0, e: false, f: "x" })).toEqual({ d: 0, e: false, f: "x" });
  });
});

describe("热门赛事白名单", () => {
  const excluded = [92, 20, 78, 17];
  const sidOf = (code: number) => Math.floor(code / 1000);

  it("非走地运动的时段去掉 F1、飞镖、台球、五人足球", () => {
    const options = hotSportOptions(3);
    expect(options.some((c) => excluded.includes(sidOf(c)))).toBe(false);
    expect(options).toEqual(sportOptions(3).filter((c) => !excluded.includes(sidOf(c))));
  });
  it("走地运动与列表一致", () => {
    expect(hotSportOptions(1, 1010)).toEqual(sportOptions(1, 1010));
    expect(hotSportOptions(1)).toEqual([1001, 177001, 2001]);
  });
  it("让球玩法去掉同样几个运动", () => {
    expect(HOT_MTY_HANDICAP).toEqual(MTY_HANDICAP.filter((c) => !excluded.includes(sidOf(c))));
    expect(HOT_MTY_HANDICAP).toContain(1000);
    expect(HOT_MTY_HANDICAP).not.toContain(92001);
  });
});
