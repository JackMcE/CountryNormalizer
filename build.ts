import { $ } from "bun";

await Bun.build({
  entrypoints: ["./index.ts"],
  outdir: "./dist",
  // Nothing in the package is specific to Node, and "browser" keeps it that way.
  target: "browser",
  format: "esm",
  minify: true,
});

await $`tsc --project tsconfig.build.json`;
