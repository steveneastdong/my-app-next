import { formatImgPath } from "@/lib/h5/files";
import { GameCategory, type GameMenu, type GameMenuItem, type Games, type GameSupplier } from "./types";

/**
 * 大厅分类配置，顺序即展示顺序（对应 h5 useGames）。
 * merge：并入该分类的其他菜单分类；banner：二级列表页头图的文件名
 */
const CATEGORIES: { id: GameCategory; label: string; banner?: string; merge?: GameCategory[] }[] = [
  { id: GameCategory.sports, label: "THỂ THAO" },
  { id: GameCategory.fishing, label: "BẮN CÁ", banner: "fishing" },
  { id: GameCategory.slot, label: "SLOT", banner: "slot" },
  // 斗鸡并入 GAME VIỆT
  { id: GameCategory.viet, label: "GAME VIỆT", banner: "viet", merge: [GameCategory.chickenFight] },
  { id: GameCategory.live, label: "LIVE CASINO" },
  { id: GameCategory.lottery, label: "XỔ SỐ", banner: "lottery" },
  { id: GameCategory.eSports, label: "ESPORTS" },
];

/** 大厅里各分类的展示顺序 */
export const CATEGORY_ORDER = CATEGORIES.map((el) => el.id);

const toSupplier = (el: GameMenuItem): GameSupplier => ({
  key: `${el.gameType}/${el.platform}`,
  gameCode: el.gameCode,
  name: el.gameName,
  logo: el.gameLogo,
  icon: el.h5Logo,
  sort: el.sort,
  status: el.status,
  gameType: el.gameType,
  platform: el.platform,
  gameLevel: el.gameLevel,
  gameCategory: el.gameCategory,
});

/** 把接口返回的菜单整理成大厅分类。服务端和浏览器共用 */
export function buildGames(menu: GameMenu): Games {
  return Object.fromEntries(
    CATEGORIES.map(({ id, label, banner, merge = [] }) => [
      id,
      {
        label,
        banner: banner && formatImgPath(`/static/sports/images/game/img/category/${banner}.png`),
        items: [id, ...merge].flatMap((c) => menu[c] ?? []).map(toSupplier),
      },
    ]),
  );
}
