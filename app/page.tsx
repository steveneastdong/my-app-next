import { redirect } from "next/navigation";

/** 与 h5 一致：根路径跳到体育首页 */
export default function Home() {
  redirect("/sports");
}
