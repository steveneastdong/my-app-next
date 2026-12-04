import DOMPurify from "dompurify";

let hooked = false;

/**
 * 过滤后台下发的富文本（公告等），只在浏览器里使用：去掉 script、事件属性、javascript: 链接等可执行内容，
 * 保留排版用的标签和内联样式。新窗口打开的链接补上 rel，防止被打开的页面反向操作本页。
 * 服务端没有 DOM，返回空字符串（调用方都是登录后才显示的弹窗，不参与服务端渲染）。
 */
export function sanitizeHtml(html: string | null | undefined): string {
  if (!html || typeof window === "undefined") return "";
  if (!hooked) {
    hooked = true;
    DOMPurify.addHook("afterSanitizeAttributes", (node) => {
      if (node.tagName === "A" && node.getAttribute("target") === "_blank") node.setAttribute("rel", "noopener noreferrer");
    });
  }
  return DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true },
    ADD_ATTR: ["target"],
    FORBID_TAGS: ["style", "form", "input", "button", "textarea", "select"],
  });
}
