import { describe, expect, it } from "vitest";
import { compact, matchListRequest } from "./match-list";

describe("compact", () => {
  it("去掉 null、undefined 和空字符串，保留 0 和 false", () => {
    expect(compact({ a: null, b: undefined, c: "", d: 0, e: false, f: "x" })).toEqual({ d: 0, e: false, f: "x" });
  });
});

describe("matchListRequest", () => {
  it("去掉空的查询条件，带上赔率格式", () => {
    expect(matchListRequest({ type: 1, sportId: 1, leagueId: undefined }, 2)).toEqual({
      path: "/v1/match/getList",
      body: { type: 1, sportId: 1, oddsFormat: 2 },
    });
  });
});
