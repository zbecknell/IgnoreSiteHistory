import { build } from "vite";
import {
  readFileSync,
  writeFileSync,
  readdirSync,
  copyFileSync,
} from "node:fs";
import { zipSync } from "fflate";
for (const name of ["background", "ui"]) {
  await build({
    configFile: false,
    build: {
      emptyOutDir: name === "background",
      target: "firefox140",
      lib: {
        entry: "src/" + name + ".ts",
        name,
        formats: ["iife"],
        fileName: () => name + ".js",
      },
    },
  });
}
for (const pkg of ["tldts", "tldts-core"])
  copyFileSync("node_modules/" + pkg + "/LICENSE", "dist/" + pkg + ".txt");
const files = Object.fromEntries(
  readdirSync("dist").map((f) => [f, readFileSync("dist/" + f)]),
);
writeFileSync("IgnoreSiteHistory.zip", zipSync(files));

const sources = [
  "LICENSE",
  "README.md",
  "MAINTAINING.md",
  "PRIVACY.md",
  "package.json",
  "package-lock.json",
  "tsconfig.json",
  "build.mjs",
  ...["src", "public", "tests"].flatMap((dir) =>
    readdirSync(dir).map((file) => dir + "/" + file),
  ),
];
const archive = Object.fromEntries(
  sources.map((path) => [path, readFileSync(path)]),
);
archive["BUILD.txt"] = Buffer.from(
  "Windows, Node.js 24.13.0, npm 11.6.2. Run npm ci then npm run build from this directory. Compare dist/ with the unpacked extension. Vite bundles TypeScript and tldts. No credentials are required.",
);
writeFileSync("IgnoreSiteHistory-source.zip", zipSync(archive));
