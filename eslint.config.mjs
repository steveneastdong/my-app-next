import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

/**
 * 模块依赖方向（防止循环依赖回退）：lib ← shell ← betting ← sports ← sport-detail ← notes，
 * login、games 只依赖 shell。每个模块只能引用排在它前面的模块；各模块共用的代码放 lib。
 */
const FEATURE_DEPS = {
  shell: [],
  betting: ["shell"],
  sports: ["shell", "betting"],
  "sport-detail": ["shell", "betting", "sports"],
  notes: ["shell", "betting", "sports", "sport-detail"],
  login: ["shell"],
  games: ["shell"],
};
const FEATURES = Object.keys(FEATURE_DEPS);

const forbid = (names, message) => ({
  "no-restricted-imports": ["error", { patterns: names.map((name) => ({ group: [`@/features/${name}/**`, `@/features/${name}`], message })) }],
});

const boundaryRules = [
  { files: ["lib/**"], rules: forbid(FEATURES, "lib 是公共层，不能引用 features。") },
  ...FEATURES.map((name) => ({
    files: [`features/${name}/**`],
    rules: forbid(
      FEATURES.filter((other) => other !== name && !FEATURE_DEPS[name].includes(other)),
      `features/${name} 不能引用这个模块（依赖方向见 eslint.config.mjs 的 FEATURE_DEPS），共用代码请放到 lib。`,
    ),
  })),
];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // h5 迁移来的页面：图片大多来自后端或需要与设计稿像素一致，沿用原生 <img>；
    // 请求层在登录过期、维护等情况下需要整页跳转，与 h5 行为一致
    files: ["features/**", "lib/**"],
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
