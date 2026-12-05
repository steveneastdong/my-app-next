import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

/**
 * 分层（下层不能引用上层）：lib ← ui ← domain ← features ← app。
 * - lib：基础设施（请求、会话、存储、通用 hook）
 * - ui：不含业务的通用界面组件（弹窗、加载、错误页、数字键盘），只能引用 lib
 * - domain：多个业务模块共用的业务代码（体育的类型、赔率、投注单状态，钱包），能引用 lib 和 ui
 * - features：业务模块，彼此平级、互不引用；只有外壳 shell 可以被其他模块引用，shell 自己不引用其他模块
 *
 * 两个模块都要用的代码往下沉：含业务的放 domain，不含业务的界面组件放 ui，其余放 lib。
 */
const FEATURES = ["shell", "betting", "sports", "sport-detail", "notes", "login", "games"];
/** 所有模块都能引用的模块 */
const SHARED_FEATURE = "shell";

/** 禁止引用 @/ 下的这些目录（如 "ui"、"features/games"） */
const forbid = (dirs, message) => ({
  "no-restricted-imports": ["error", { patterns: dirs.map((dir) => ({ group: [`@/${dir}/**`, `@/${dir}`], message })) }],
});

const boundaryRules = [
  { files: ["lib/**"], rules: forbid(["features", "domain", "ui"], "lib 是最底层，不能引用 features、domain 和 ui。") },
  { files: ["ui/**"], rules: forbid(["features", "domain"], "ui 是不含业务的通用组件，不能引用 features 和 domain。") },
  { files: ["domain/**"], rules: forbid(["features"], "domain 是各模块共用的业务代码，不能引用 features。") },
  ...FEATURES.map((name) => ({
    files: [`features/${name}/**`],
    rules: forbid(
      FEATURES.filter((other) => other !== name && other !== SHARED_FEATURE).map((other) => `features/${other}`),
      name === SHARED_FEATURE
        ? "shell 是所有模块共用的外壳，不能引用其他业务模块。"
        : `features/${name} 不能引用其他业务模块（shell 除外），共用代码请放到 domain、ui 或 lib。`,
    ),
  })),
];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // h5 迁移来的页面：图片大多来自后端或需要与设计稿像素一致，沿用原生 <img>；
    // 请求层在登录过期、维护等情况下需要整页跳转，与 h5 行为一致
    files: ["features/**", "domain/**", "ui/**", "lib/**"],
    rules: {
      "@next/next/no-img-element": "off",
      "@next/next/no-location-assign-relative-destination": "off",
    },
  },
  ...boundaryRules,
  {
    files: ["scripts/**/*.cjs"],
    rules: { "@typescript-eslint/no-require-imports": "off" },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
