import { formatImgPath } from "@/lib/h5/files";
import { GameCategory, type GameMenu, type GameMenuItem, type Games, type GameSupplier } from "./types";

const toSuppliers = (items: GameMenuItem[] = []): GameSupplier[] =>
  items.map((el) => ({
    gameCode: el.gameCode,
    name: el.gameName,
    logo: el.gameLogo,
    icon: el.h5Logo,
    sort: el.sort,
    status: el.status,
    gameType: el.gameType,
    platform: el.platform,
    key: `${el.gameType}/${el.platform}`,
    gameLevel: el.gameLevel,
    gameCategory: el.gameCategory,
  }));

const categoryBanner = (name: string) => formatImgPath(`/static/sports/images/game/img/category/${name}.png`);

/** 把接口返回的菜单整理成大厅分类（对应 h5 useGames）。服务端和浏览器共用 */
export function buildGames(menu: GameMenu): Games {
  return {
    [GameCategory.sports]: { label: "THỂ THAO", items: toSuppliers(menu[GameCategory.sports]) },
    [GameCategory.fishing]: { label: "BẮN CÁ", banner: categoryBanner("fishing"), items: toSuppliers(menu[GameCategory.fishing]) },
    [GameCategory.slot]: { label: "SLOT", banner: categoryBanner("slot"), items: toSuppliers(menu[GameCategory.slot]) },
    // 斗鸡并入 GAME VIỆT
    [GameCategory.viet]: {
      label: "GAME VIỆT",
      banner: categoryBanner("viet"),
      items: toSuppliers([...(menu[GameCategory.viet] ?? []), ...(menu[GameCategory.chickenFight] ?? [])]),
    },
    [GameCategory.live]: { label: "LIVE CASINO", items: toSuppliers(menu[GameCategory.live]) },
    [GameCategory.lottery]: { label: "XỔ SỐ", banner: categoryBanner("lottery"), items: toSuppliers(menu[GameCategory.lottery]) },
    [GameCategory.eSports]: { label: "ESPORTS", items: toSuppliers(menu[GameCategory.eSports]) },
  };
}

export const GAME_MENU_PARAMS = { companyAcct: "2QQ", gameDevice: "2" };
export const BANNER_PARAMS = { bannerType: 1, deviceType: 1, page: 1, size: 10 };
