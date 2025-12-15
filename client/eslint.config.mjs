import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";

const eslintConfig = defineConfig([
  ...nextVitals,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
  {
    files: ["**/*.js", "**/*.jsx"],
    rules: {
      // Disable PropTypes requirement for entire project - not needed in modern React/Next.js
      // TypeScript is a better alternative, and many modern projects skip PropTypes
      "react/prop-types": "off",
    },
  },
]);

export default eslintConfig;
