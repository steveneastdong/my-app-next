export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-zinc-200 py-8 text-sm text-zinc-500 dark:border-zinc-800">
      <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 sm:flex-row sm:justify-between">
        <p>© 2026 赛场速递 · 页面数据为演示用模拟数据</p>
        <div className="flex gap-4">
          <a href="#" className="hover:text-zinc-900 dark:hover:text-zinc-200">关于我们</a>
          <a href="#" className="hover:text-zinc-900 dark:hover:text-zinc-200">隐私政策</a>
          <a href="#" className="hover:text-zinc-900 dark:hover:text-zinc-200">联系我们</a>
        </div>
      </div>
    </footer>
  );
}
