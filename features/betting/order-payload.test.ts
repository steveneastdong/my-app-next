import { describe, expect, it } from "vitest";
import { batchLimits, mergeLiveOdds, multipleOrderTitle, multiplePayload, singleOrderTitle, singlePassPayload, slipTotals, sosLabel } from "./order-payload";
import type { BetItem, SosItem } from "@/domain/sports/bet-types";

const item = (over: Partial<BetItem> = {}): BetItem => ({
  betKey: "1-11",
  matchId: 1,
  teamInfo: { id: 1, sid: 1, ts: [{ na: "A" }, { na: "B" }], lg: { na: "L" }, bt: 0 },
  type: 1,
  mty: 1000,
  mgNm: "Cược chấp",
  marketId: 11,
  na: "A",
  nm: "-0.5",
  ss: 1,
  od: 1.9,
  bod: 0.9,
  odt: 1,
  ty: 1,
  smin: 10,
  smax: 1000,
  ...over,
});

const sos = (over: Partial<SosItem> = {}): SosItem => ({ in: 1, mi: 5, mx: 500, sn: 0, sodd: 3.61, betAmount: "", ...over });

describe("sosLabel", () => {
  it("有子单选项数时是 N 串 1，全串关用序号", () => {
    expect(sosLabel(sos({ sn: 3, in: 4 }), 1)).toBe("3x1*4");
    expect(sosLabel(sos({ sn: 0, in: 1 }), 4)).toBe("4x1*1");
  });
});

describe("mergeLiveOdds", () => {
  it("用实时结果更新赔率、状态和限额", () => {
    const [merged] = mergeLiveOdds([item()], { bms: [{ mid: 11, ss: 1, au: 1, smin: 20, smax: 800, op: { od: 2.1, bod: 1.1, odt: 2 } }] });
    expect(merged).toMatchObject({ od: 2.1, bod: 1.1, odt: 2, smin: 20, smax: 800, au: 1 });
  });

  it("盘口未开售时只更新状态和限额，赔率保持下单前的值", () => {
    const [merged] = mergeLiveOdds([item()], { bms: [{ mid: 11, ss: -1, smin: 20, smax: 800, op: { od: 2.1, bod: 1.1 } }] });
    expect(merged).toMatchObject({ ss: -1, od: 1.9, bod: 0.9, smin: 20 });
  });

  it("没有对应盘口或还没有结果时原样返回", () => {
    const a = item();
    expect(mergeLiveOdds([a], null)[0]).toBe(a);
    expect(mergeLiveOdds([a], { bms: [{ mid: 99, ss: 1, smin: 1, smax: 2 }] })[0]).toBe(a);
  });
});

describe("slipTotals", () => {
  const a = item();
  const b = item({ betKey: "2-22", marketId: 22, od: 2.5 });
  const single = (amounts: [string, string][], list = [a, b]) =>
    slipTotals({ isSelectSeries: false, sosList: [], realTimeList: list, betAmountValueList: amounts.map(([betKey, amountValue]) => ({ betKey, amountValue })) });

  it("单关：合计投注额和可赢额，只填了一项也能提交", () => {
    const t = single([["1-11", "100"], ["2-22", ""]]);
    expect(t.bet).toBe(100);
    expect(t.win).toBeCloseTo(90);
    expect(t.canSubmit).toBe(true);
  });

  it("单关：金额低于下限、盘口停售或都没填时不能提交", () => {
    expect(single([["1-11", "5"]]).canSubmit).toBe(false);
    expect(single([["1-11", "100"]], [item({ ss: 0 })]).canSubmit).toBe(false);
    expect(single([["1-11", ""]]).canSubmit).toBe(false);
  });

  it("串关：投注额按子单个数累计，可赢额扣掉本金", () => {
    const t = slipTotals({
      isSelectSeries: true,
      betAmountValueList: [],
      realTimeList: [a, b],
      sosList: [sos({ betAmount: "10" }), sos({ sn: 2, in: 3, sodd: 5.7, betAmount: "2", mi: 1 })],
    });
    expect(t.bet).toBe(16);
    expect(t.win).toBeCloseTo(10 * 2.61 + 2 * 2.7);
    expect(t.canSubmit).toBe(true);
  });

  it("串关：有组合低于下限或都没填时不能提交", () => {
    const run = (list: SosItem[]) => slipTotals({ isSelectSeries: true, betAmountValueList: [], realTimeList: [], sosList: list }).canSubmit;
    expect(run([sos({ betAmount: "2" })])).toBe(false);
    expect(run([sos()])).toBe(false);
  });
});

describe("batchLimits", () => {
  it("下限取各项最大的，上限取各项最小的", () => {
    expect(batchLimits([item({ smin: 10, smax: 1000 }), item({ smin: 20, smax: 500 })])).toEqual({ smin: 20, smax: 500 });
    expect(batchLimits([])).toEqual({ smin: 0, smax: 0 });
  });
});

describe("下单请求体", () => {
  it("单关：每个选项一笔，金额取对应的输入", () => {
    const body = singlePassPayload(
      [{ ...item({ tps: ["a", "b"] }), webSocketId: "u-1" }],
      [{ betKey: "1-11", amountValue: "50" }],
      2,
      "req",
    );
    expect(body.requestId).toBe("req");
    expect(body.singleBetList).toHaveLength(1);
    expect(body.singleBetList[0]).toMatchObject({ webSocketId: "u-1", unitStake: 50, oddsChange: 2 });
    expect(body.singleBetList[0].betOptionList[0]).toMatchObject({
      matchId: 1,
      marketId: 11,
      odds: 1.9,
      betOdds: 0.9,
      oddsFormat: 1,
      sportId: 1,
      marketTag: "a,b",
      optionName: "A -0.5",
    });
  });

  it("串关：组合各一笔，选项是全部盘口并固定欧盘", () => {
    const body = multiplePayload([{ ...sos({ sn: 2, in: 3, betAmount: "20" }), webSocketId: "u-2" }], [item({ odt: 3 }), item({ marketId: 22 })], 1);
    expect(body.betMultipleData).toEqual([{ betOdds: 3.61, webSocketId: "u-2", itemCount: 3, seriesValue: 2, unitStake: 20, oddsChange: 1 }]);
    expect(body.betOptionList.map((o) => [o.marketId, o.oddsFormat])).toEqual([[11, 1], [22, 1]]);
  });

  it("订单提示的标题", () => {
    expect(singleOrderTitle(item())).toBe("A vs B - Trực tiếp - Cược chấp @0.90");
    expect(singleOrderTitle(item({ teamInfo: { id: 1, sid: 1, nm: "Vô địch", ts: [], lg: { na: "L" }, bt: 0 }, type: 7 }))).toBe(
      "Vô địch - Đội vô địch - Cược chấp @0.90",
    );
    expect(multipleOrderTitle(sos({ sn: 2, in: 3 }), 1)).toBe("Cược xiên - 2x1*3 @3.61");
  });
});
