import type { Metadata } from "next";
import { DetailList } from "@/features/notes/bulletin/detail-list";
import { RequireLogin } from "@/features/notes/shared/require-login";

export const metadata: Metadata = { title: "Vé Cược - 2Q" };

/** 全部赛事公告 /detailList，对应 h5 notes/component/eventNotify/detailList（需要登录） */
export default function DetailListPage() {
  return (
    <RequireLogin>
      <DetailList />
    </RequireLogin>
  );
}
