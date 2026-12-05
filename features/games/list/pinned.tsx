"use client";

import { useQuery } from "@tanstack/react-query";
import pinnedButton from "@/assets/h5/game/img/pinned-button.png";
import pinnedFirst from "@/assets/h5/game/img/pinned-first.png";
import pinnedSecond from "@/assets/h5/game/img/pinned-second.png";
import serial1 from "@/assets/h5/game/img/serial-1.png";
import serial2 from "@/assets/h5/game/img/serial-2.png";
import { fileUrl } from "@/lib/files";
import { getHotGames } from "../core/api";
import { useGameQuery } from "./list-query";
import type { GameItem } from "../core/types";
import { useGameEntry } from "../play/use-game-entry";

const bg = (image: { src: string }) => ({ backgroundImage: `url(${image.src})` });

/** 第一名和其余名次各自的名称底图、名次图标 */
const FIRST = { name: bg(serial1), rank: bg(pinnedFirst) };
const OTHERS = { name: bg(serial2), rank: bg(pinnedSecond) };
const BUTTON_IMAGE = bg(pinnedButton);

const BUTTON_TEXT_SHADOW =
  "[text-shadow:--spacing(2.0795845985412598)_0_--spacing(6.238753795623779)_rgba(0,0,0,0.35),0_--spacing(2.0795845985412598)_--spacing(2.0795845985412598)_rgba(0,0,0,0.22),0_--spacing(2.0795845985412598)_--spacing(4.1591691970825195)_rgba(0,0,0,0.24),0_--spacing(2.0795845985412598)_--spacing(4.1591691970825195)_rgba(0,0,0,0.2)]";

/**
 * 列表页顶部的“今日热门”前两名，对应 h5 pages/game/List/components/Pinned。
 * initialList 来自服务端；为 null（服务端取数失败）时在浏览器里再请求。
 */
export function Pinned({ initialList }: { initialList: GameItem[] | null }) {
  const { gameType } = useGameQuery();
  const { enterGame } = useGameEntry();
  const { data } = useQuery({
    queryKey: ["games", "hot", gameType],
    queryFn: ({ signal }) => getHotGames(gameType, signal),
    enabled: initialList === null,
    staleTime: Infinity,
  });
  const list = initialList ?? data ?? [];

  return (
    <div className="relative mx-28 mt-18 before:absolute before:top-17 before:right-17 before:-bottom-17 before:left-22 before:radius-12 before:bg-[rgba(255,255,255,0.65)] before:shadow-[0_--spacing(5)_--spacing(35)_0_rgba(0,92,230,0.2)] before:content-['']">
      <div className="relative z-1 min-h-200 radius-12 bg-white pb-40 shadow-[0_--spacing(5)_--spacing(35)_0_rgba(0,92,230,0.2)]">
        <div className="relative mx-35 h-54 overflow-hidden">
          <div className="absolute inset-x-0 top-[-200%] bottom-0 flex items-end justify-center radius-64 bg-primary font-[family-name:Roboto] fs-28 leading-54 font-black text-white">GAME HOT HÔM NAY</div>
        </div>

        {list.map((el, i) => {
          const images = i === 0 ? FIRST : OTHERS;
          return (
            <div key={el.gameCode ?? i} className="relative mx-54 mt-21 flex h-156 items-stretch before:absolute before:top-11 before:-right-5 before:-bottom-6 before:left-5 before:radius-18 before:bg-[linear-gradient(to_top,#2697ff_6.82%,#8ddef9_92.96%)] before:shadow-[--spacing(1)_--spacing(1)_--spacing(1)_rgba(255,255,255,0.5),0_--spacing(5)_--spacing(10)_0_rgba(0,102,255,0.25)] before:content-['']">
              <div className="relative z-1 flex flex-1 overflow-hidden radius-17 border-[length:--spacing(2)] border-[rgba(255,255,255,0.75)] bg-[rgba(255,255,255,0.15)] p-14 shadow-[0_--spacing(5)_--spacing(10)_0_rgba(0,102,255,0.25)] backdrop-blur-[--spacing(5)]">
                <img className="size-126 radius-25 bg-cover bg-center bg-no-repeat" src={fileUrl(el.imgUrl)} alt="" />
                <div className="ml-10 w-10 flex-1">
                  <div className="h-40 truncate bg-contain bg-[position:0_0] bg-no-repeat pt-6 pb-5 pl-10 fs-28 leading-40 font-black text-white" style={images.name}>{el.vnName}</div>
                  <button type="button" className={`-mt-7 -ml-14 block h-92 w-236 cursor-pointer bg-contain bg-center bg-no-repeat text-center font-[family-name:Montserrat] fs-15 leading-92 font-extrabold text-[#cff9ff] ${BUTTON_TEXT_SHADOW}`} style={BUTTON_IMAGE} onClick={() => void enterGame({ item: el }, { alert: false })}>
                    CHƠI NGAY
                  </button>
                </div>
                <div className="mr-16 h-124 w-100 bg-contain bg-right bg-no-repeat" style={images.rank} />
              </div>
              <div className="absolute top-0 left-14 z-2 h-2 w-[70%] bg-[linear-gradient(to_right,rgba(121,184,236,0)_0%,rgba(121,184,236,0.5)_50%,rgba(121,184,236,0)_100%)]" />
              <div className="absolute right-14 bottom-0 z-2 h-2 w-[75%] bg-[linear-gradient(to_right,rgba(38,151,255,0)_0%,rgba(38,151,255,0.8)_50%,rgba(38,151,255,0)_100%)]" />
            </div>
          );
        })}
      </div>
    </div>
  );
}
