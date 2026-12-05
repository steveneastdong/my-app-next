import { LoginView } from "@/features/login/login-view";
import { getShellData } from "@/features/shell/core/server";

/** 登录页 /login，对应 h5 pages/mine/Login；轮播图和人机验证开关来自缓存的公共配置 */
export default async function LoginPage() {
  const shell = await getShellData();
  return <LoginView banners={shell.loginBanners} verify={shell.loginVerify} />;
}
