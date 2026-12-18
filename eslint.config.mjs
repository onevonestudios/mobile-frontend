import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["{app,components}/**/*.tsx"],
    ignores: ["components/ui/dialog.tsx", "components/ui/mobile-dialog.tsx"],
    rules: {
      "no-restricted-imports": ["error", {
        paths: [{
          name: "@radix-ui/react-dialog",
          message: "Use Dialog and MobileDialogContent from components/ui. See DESIGN.md.",
        }],
        patterns: [{
          group: ["**/ui/dialog", "./dialog"],
          importNames: ["DialogContent", "DialogOverlay", "DialogPortal"],
          message: "Use MobileDialogContent for the shared mobile shell. See DESIGN.md.",
        }],
      }],
    },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
]);

export default eslintConfig;
