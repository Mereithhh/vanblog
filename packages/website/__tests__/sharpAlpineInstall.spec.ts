import { readFileSync } from "fs";
import path from "path";
import { createRequire } from "module";
import { describe, expect, it } from "vitest";

const repoRoot = path.resolve(__dirname, "../../..");
const websitePkg = JSON.parse(
  readFileSync(path.join(__dirname, "../package.json"), "utf8"),
) as { dependencies: { sharp: string } };

describe("Alpine / sharp install (#413)", () => {
  it("uses sharp 0.33.x with prebuilt musl platform binaries", () => {
    expect(websitePkg.dependencies.sharp).toMatch(/^0\.33\./);
  });

  it("lockfile resolves sharp 0.33.x instead of legacy 0.31.3", () => {
    const lock = readFileSync(path.join(repoRoot, "pnpm-lock.yaml"), "utf8");
    expect(lock).toMatch(/sharp@0\.33\./);
    expect(lock).not.toContain("sharp@0.31.3:");
  });

  it("installed sharp ships musl optional prebuilds (no libvips semver crash on musl git tags)", () => {
    const requireFromWebsite = createRequire(
      path.join(__dirname, "../package.json"),
    );
    const sharpPkg = JSON.parse(
      readFileSync(requireFromWebsite.resolve("sharp/package.json"), "utf8"),
    ) as { version: string; optionalDependencies?: Record<string, string> };
    expect(sharpPkg.version).toMatch(/^0\.33\./);
    expect(sharpPkg.optionalDependencies?.["@img/sharp-linuxmusl-x64"]).toBeTruthy();
    expect(sharpPkg.optionalDependencies?.["@img/sharp-linuxmusl-arm64"]).toBeTruthy();
  });
});
