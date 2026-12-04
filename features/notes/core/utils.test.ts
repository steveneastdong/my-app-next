import { describe, expect, it } from "vitest";
import type { CashOutPrice, OrderList } from "./types";
import {
  advanceSettlement,
  calculate,
  calculateStake,
  getOriginalInputAmount,
  getRealBetAmount,
  rebate,
  returnCalculate,
  returnCrossWinAmount,
  serverCrossWinAmount,
  singleWinAmount,
} from "./utils";

/** oddsType：1 欧盘、2 港盘、3 马来盘、4 印尼盘 */
const order = (over: Partial<OrderList> = {}, oddsValue = 2.5): OrderList =>
  ({
    betAmount: 100,
    cashOutAmount: 0,
    cashOutPayoutAmount: 0,
    oddsType: 1,
    odds: 3.61,
    maxWinAmount: 261,
    orderInfo: [{ oddsValue }],
    ...over,
  }) as OrderList;

const price = (amt: number) => ({ amt }) as CashOutPrice;

describe("提前结算金额", () => {
  it("返还额向下取两位", () => {
    expect(calculate(100, 1.955)).toBe(195.5);
    expect(calculate(10, 0.3333)).toBe(3.33);
    expect(calculate(1, 1.999)).toBe(1.99);
  });

  it("剩余可提前结算的投注额要扣掉已结算的部分", () => {
    expect(calculateStake(100, order())).toBe(100);
    expect(calculateStake(100, order({ cashOutAmount: 30, cashOutPayoutAmount: 20 }))).toBe(70);
  });

  it("马来盘 / 印尼盘负赔率：输入金额和实际投注额按赔率绝对值换算", () => {
    const malay = order({ oddsType: 3, betAmount: 50 }, -0.5);
    expect(getRealBetAmount(malay, 100)).toBe(50);
    expect(getOriginalInputAmount(malay)).toBe(100);
    expect(getRealBetAmount(order(), "100")).toBe(100);
    expect(getOriginalInputAmount(order(), 40)).toBe(40);
  });

  it("全额提前结算的返还：剩余投注额 × 单位返还", () => {
    expect(advanceSettlement(order(), price(0.95))).toBe("95.00");
    expect(advanceSettlement(order({ cashOutAmount: 30 }), price(0.95))).toBe("66.50");
  });

  it("部分提前结算按输入金额算；负赔率只在全额时换算", () => {
    const malay = order({ oddsType: 3 }, -0.5);
    expect(advanceSettlement(order(), price(0.95), 40)).toBe("38.00");
    expect(advanceSettlement(malay, price(0.95))).toBe("190.00");
    expect(advanceSettlement(malay, price(0.95), 40)).toBe("38.00");
  });

  it("返还 = 金额 × 单位返还，没有报价时为 0", () => {
    expect(rebate(10, 0.95)).toBe("9.50");
    expect(rebate("10", undefined)).toBe("0.00");
  });
});

describe("可赢额和返还", () => {
  it("单关可赢额：欧盘减去本金，其余盘口直接乘赔率", () => {
    expect(singleWinAmount(order())).toBe(150);
    expect(singleWinAmount(order({ oddsType: 2 }, 0.9))).toBe(90);
    expect(singleWinAmount(order({ cashOutAmount: 40 }))).toBe(90);
    expect(singleWinAmount(order({ oddsType: 3 }, -0.5))).toBe(200);
  });

  it("单关返还额", () => {
    expect(returnCalculate(100, order())).toBe(250);
    expect(returnCalculate(100, order({ oddsType: 2 }, 0.9))).toBe(190);
    expect(returnCalculate(100, order({ oddsType: 3 }, -0.5))).toBe(150);
  });

  it("串关可赢额和返还", () => {
    expect(serverCrossWinAmount(order())).toBe("261.00");
    expect(returnCrossWinAmount(order())).toBe(361);
  });
});
