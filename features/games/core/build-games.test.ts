import { describe, expect, it } from "vitest";
import { ApiError } from "@/lib/api-error";
import { buildGames, CATEGORY_ORDER } from "./build-games";
import { entryErrorMessage, gameListHref, hasSubList, isMaintenance, isSelfSports, supplierAction, toBanners, toGamePage, toPinned } from "./shared";
import { GameCategory, type GameItem, type GameMenuItem, type GameSupplier } from "./types";

const menuItem = (patch: Partial<GameMenuItem>): GameMenuItem => ({
  gameLogo: "/logo.png",
  h5Logo: "/h5.png",
  gameName: "PG SLOT",
  gameCode: "PG",
  platform: "PG",
  sort: 1,
  gameType: "1",
  gameCategory: "1",
  gameLevel: "2",
  status: 1,
  ...patch,
});

describe("buildGames", () => {
  it("按配置的分类输出，厂商字段整理成 GameSupplier", () => {
    const games = buildGames({ [GameCategory.slot]: [menuItem({})] });
    expect(Object.keys(games).sort()).toEqual([...CATEGORY_ORDER].sort());
    expect(games[GameCategory.slot]?.items).toEqual([
      {
        key: "1/PG",
        gameCode: "PG",
        name: "PG SLOT",
        logo: "/logo.png",
        icon: "/h5.png",
        status: 1,
        gameType: "1",
        platform: "PG",
        gameLevel: "2",
        gameCategory: "1",
      },
    ]);
  });

  it("斗鸡并入 GAME VIỆT，排在原分类厂商之后", () => {
    const games = buildGames({
      [GameCategory.chickenFight]: [menuItem({ platform: "SV388", gameType: GameCategory.chickenFight })],
      [GameCategory.viet]: [menuItem({ platform: "VIET", gameType: GameCategory.viet })],
    });
    expect(games[GameCategory.viet]?.items.map((el) => el.platform)).toEqual(["VIET", "SV388"]);
    expect(games[GameCategory.chickenFight]).toBeUndefined();
  });

  it("菜单为空时每个分类都是空列表，有头图的分类带上头图地址", () => {
    const games = buildGames({});
    for (const id of CATEGORY_ORDER) expect(games[id]?.items).toEqual([]);
    expect(games[GameCategory.slot]?.banner).toMatch(/category\/slot\.png$/);
    expect(games[GameCategory.sports]?.banner).toBeUndefined();
  });
});

describe("toGamePage", () => {
  const item = { gameCode: "a" } as GameItem;
  const page = (currPageNum: number, totalPage: number, list: GameItem[] = [item]) => ({
    list,
    currPageNum,
    totalPage,
    pageSize: 16,
    totalRecord: 0,
  });

  it("不是最后一页时还有更多", () => expect(toGamePage(page(1, 3))).toEqual({ list: [item], noMore: false }));
  it("最后一页没有更多", () => expect(toGamePage(page(3, 3)).noMore).toBe(true));
  it("空列表没有更多", () => expect(toGamePage(page(1, 3, [])).noMore).toBe(true));
  it("接口没有数据时按空页处理", () => expect(toGamePage(null)).toEqual({ list: [], noMore: true }));
});

describe("厂商规则", () => {
  it("2Q 是自营体育", () => {
    expect(isSelfSports({ gameCode: "2Q" })).toBe(true);
    expect(isSelfSports({ gameCode: "PG" })).toBe(false);
  });
  it("gameLevel 大于 1 才有二级列表", () => {
    expect(hasSubList({ gameLevel: "2" })).toBe(true);
    expect(hasSubList({ gameLevel: "1" })).toBe(false);
  });
  it("列表地址与 h5 一致", () => expect(gameListHref(GameCategory.slot, "1/PG")).toBe("/games?category=1&supplier=1%2FPG"));
});

describe("toBanners", () => {
  it("按 bannerSort 排序，只保留用到的字段", () => {
    const list = [
      { id: "b", bannerSort: 2, bannerUrl: "/b", link: "/x", extra: 1 },
      { id: "a", bannerSort: 1, bannerUrl: "/a" },
    ];
    expect(toBanners({ list, currPageNum: 1, totalPage: 1, pageSize: 10, totalRecord: 2 })).toEqual([
      { id: "a", bannerSort: 1, bannerUrl: "/a", link: undefined },
      { id: "b", bannerSort: 2, bannerUrl: "/b", link: "/x" },
    ]);
  });
});

describe("supplierAction", () => {
  const supplier = (patch: Partial<GameSupplier>): GameSupplier => ({
    ...buildGames({ [GameCategory.slot]: [menuItem({})] })[GameCategory.slot]!.items[0],
    ...patch,
  });

  it("维护中的不能点，优先于其他规则", () => {
    expect(isMaintenance(supplier({ status: 0 }))).toBe(true);
    expect(supplierAction(GameCategory.sports, supplier({ status: 0, gameCode: "2Q" }))).toEqual({ type: "maintenance" });
  });
  it("自营体育去体育首页", () => {
    expect(supplierAction(GameCategory.sports, supplier({ gameCode: "2Q", gameLevel: "2" }))).toEqual({ type: "link", href: "/sports" });
  });
  it("有二级列表的去厂商列表", () => {
    expect(supplierAction(GameCategory.slot, supplier({}))).toEqual({ type: "link", href: "/games?category=1&supplier=1%2FPG" });
  });
  it("没有二级列表的直接进入游戏", () => {
    expect(supplierAction(GameCategory.slot, supplier({ gameLevel: "1" }))).toEqual({ type: "enter" });
  });
});

describe("entryErrorMessage", () => {
  it("后端给了文案（账号冻结、系统繁忙等）就显示后端文案", () => {
    expect(entryErrorMessage(new ApiError("blocked", { code: 75, userMessage: "Tài khoản bị khóa" }))).toBe("Tài khoản bị khóa");
    expect(entryErrorMessage(new ApiError("busy", { code: 500, userMessage: "Hệ thống bận" }))).toBe("Hệ thống bận");
  });

  it("没有文案的失败（断网、HTTP 错误、IP 原因的登录失效）用兜底文案", () => {
    expect(entryErrorMessage(new ApiError("network", { cause: new TypeError("Failed to fetch") }))).toBe("error unknown");
    expect(entryErrorMessage(new ApiError("http", { status: 503 }))).toBe("error unknown");
    expect(entryErrorMessage(new ApiError("session-ip", { code: 100000 }))).toBe("error unknown");
    expect(entryErrorMessage(new ApiError("blocked", { code: 75 }))).toBe("error unknown");
    expect(entryErrorMessage(null)).toBe("error unknown");
  });
});

describe("toPinned", () => {
  it("只保留前 2 个", () => {
    const list = ["A", "B", "C"].map((gameCode) => ({ gameCode }));
    expect(toPinned(list)).toEqual([{ gameCode: "A" }, { gameCode: "B" }]);
  });

  it("接口没有数据时是空数组", () => {
    expect(toPinned(null)).toEqual([]);
  });
});
