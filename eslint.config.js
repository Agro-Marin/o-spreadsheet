// @ts-check

import tseslint from "typescript-eslint";

const fastMode = !!process.env.ESLINT_FAST;

export default tseslint.config(
  {
    ignores: ["**/dist/**", "**/node_modules/**", "**/build/**", "**/*.js"],
  },
  {
    ...tseslint.configs.base,
    files: ["**/*.ts"],
    languageOptions: {
      // @ts-ignore
      ...tseslint.configs.base.languageOptions,
      parserOptions: {
        // @ts-ignore
        ...tseslint.configs.base.languageOptions?.parserOptions,
        projectService: fastMode ? false : { allowDefaultProject: ["global.d.ts"] },
      },
    },
    rules: {
      "no-debugger": "error",
      "prefer-const": ["error", { destructuring: "all" }],
      "no-unsafe-optional-chaining": "error",
      eqeqeq: "error",
      "@typescript-eslint/no-non-null-asserted-optional-chain": "error",
      curly: ["error", "all"],
      ...(!fastMode && { "@typescript-eslint/consistent-type-exports": "error" }),
    },
  }
);
