import { redirect } from "next/navigation";

/**
 * h5 的根路径会跳到 /sports（体育首页）。体育模块还没迁移，暂时先跳到已完成的游戏大厅。
 */
export default function Home() {
  redirect("/games");
}
