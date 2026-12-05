import { describe, expect, it } from "vitest";
import { createSportsStore } from "./store";
import type { Statistics } from "@/domain/sports/types";

const stats = (ssl: { sid: number; c: number }[], ty = 1) => ({ sl: [{ ty, ssl }] }) as Statistics;

describe("setStatistics", () => {
  it("当前运动仍有赛事时只更新统计，查询条件不变", () => {
    const store = createSportsStore({ query: { ...createSportsStore({}).getState().query, type: 1, sportId: 3, leagueIds: [9] } });
    const before = store.getState().query;
    store.getState().setStatistics(stats([{ sid: 3, c: 2 }]));
    expect(store.getState().query).toBe(before);
    expect(store.getState().statistics?.sl[0].ssl[0].sid).toBe(3);
  });

  it("当前运动没有赛事了：切到排序最靠前的有赛事的运动，并清空日期和联赛", () => {
    const store = createSportsStore({ query: { ...createSportsStore({}).getState().query, type: 1, sportId: 3, leagueIds: [9], beginTime: 1 } });
    store.getState().setStatistics(stats([{ sid: 3, c: 0 }, { sid: 1, c: 4 }]));
    const q = store.getState().query;
    expect(q.sportId).toBe(1);
    expect(q.leagueIds).toEqual([]);
    expect(q.beginTime).toBeNull();
  });

  it("选的是合并项（sportId 为空）时不处理", () => {
    const store = createSportsStore({ query: { ...createSportsStore({}).getState().query, sportId: null, sportIds: [1001] } });
    const before = store.getState().query;
    store.getState().setStatistics(stats([{ sid: 1, c: 4 }]));
    expect(store.getState().query).toBe(before);
  });
});
