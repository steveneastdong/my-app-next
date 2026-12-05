import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

/**
 * 分层（下层不能引用上层）：lib ← ui ← features ← app。
 * - lib：基础设施（请求、会话、存储、通用 hook）
 * - ui：不含业务的通用界面组件（弹窗、加载、错误页），只能引用 lib
 * - features：业务模块，彼此的依赖方向见下面的 FEATURE_DEPS
 *
 * 业务模块之间（防止循环依赖回退）：shell ← betting ← sports ← sport-detail ← notes，login 只依赖 shell，
 * games 不依赖任何模块。每个模块只能引用这里列出的模块；各模块共用的代码放 lib 或 ui。
 */
const FEATURE_DEPS = {
  shell: [],
  betting: ["shell"],
  sports: ["shell", "betting"],
  "sport-detail": ["betting", "sports"],
  notes: ["shell", "betting", "sports", "sport-detail"],
  login: ["shell"],
  games: [],
};
const FEATURES = Object.keys(FEATURE_DEPS);

/** 禁止引用 @/ 下的这些目录（如 "ui"、"features/games"） */
const forbid = (dirs, message) => ({
  "no-restricted-imports": ["error", { patterns: dirs.map((dir) => ({ group: [`@/${dir}/**`, `@/${dir}`], message })) }],
});

const boundaryRules = [
  { files: ["lib/**"], rules: forbid(["features", "ui"], "lib 是最底层，不能引用 features 和 ui。") },
  { files: ["ui/**"], rules: forbid(["features"], "ui 是不含业务的通用组件，不能引用 features。") },
  ...FEATURES.map((name) => ({
    files: [`features/${name}/**`],
    rules: forbid(
      FEATURES.filter((other) => other !== name && !FEATURE_DEPS[name].includes(other)).map((other) => `features/${other}`),
      `features/${name} 不能引用这个模块（依赖方向见 eslint.config.mjs 的 FEATURE_DEPS），共用代码请放到 lib 或 ui。`,
    ),
  })),
];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // h5 迁移来的页面：图片大多来自后端或需要与设计稿像素一致，沿用原生 <img>；
    // 请求层在登录过期、维护等情况下需要整页跳转，与 h5 行为一致
    files: ["features/**", "ui/**", "lib/**"],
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
