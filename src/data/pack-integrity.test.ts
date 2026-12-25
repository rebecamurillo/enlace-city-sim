import { createHash } from "node:crypto";
import {
  cpSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

interface ManifestFileEntry {
  path: string;
  bytes: number;
  sha256: string;
}

interface Manifest {
  schema_version: number;
  files: ManifestFileEntry[];
}

function walk(dir: string, base = dir): string[] {
  const entries: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      entries.push(...walk(full, base));
    } else {
      entries.push(relative(base, full).split("\\").join("/"));
    }
  }
  return entries;
}

function checkPack(dir: string): string[] {
  const problems: string[] = [];
  const manifest: Manifest = JSON.parse(
    readFileSync(join(dir, "manifest.json"), "utf8"),
  );

  if (manifest.schema_version !== 1) {
    problems.push(
      `manifest.json: schema_version is ${manifest.schema_version}, expected 1`,
    );
  }

  const listedPaths = new Set<string>();
  for (const entry of manifest.files) {
    listedPaths.add(entry.path);
    const filePath = join(dir, entry.path);
    let stat: ReturnType<typeof statSync>;
    try {
      stat = statSync(filePath);
    } catch {
      problems.push(`${entry.path}: missing`);
      continue;
    }
    if (stat.size !== entry.bytes) {
      problems.push(
        `${entry.path}: bytes mismatch (expected ${entry.bytes}, found ${stat.size})`,
      );
    }
    const buf = readFileSync(filePath);
    const sha256 = createHash("sha256").update(buf).digest("hex");
    if (sha256 !== entry.sha256) {
      problems.push(
        `${entry.path}: sha256 mismatch (expected ${entry.sha256}, found ${sha256})`,
      );
    }
  }

  for (const path of walk(dir)) {
    if (path === "manifest.json") continue;
    if (!listedPaths.has(path)) {
      problems.push(`${path}: not listed in manifest.json files[]`);
    }
  }

  return problems;
}

const packDir = join(process.cwd(), "public/data");

describe("the vendored pack checks itself", () => {
  it("every manifest file matches its bytes and sha256", () => {
    const problems = checkPack(packDir);
    const manifest: Manifest = JSON.parse(
      readFileSync(join(packDir, "manifest.json"), "utf8"),
    );
    expect(manifest.schema_version).toBe(1);
    const byteOrHashProblems = problems.filter(
      (p) =>
        p.includes("bytes mismatch") ||
        p.includes("sha256 mismatch") ||
        p.includes("missing"),
    );
    expect(byteOrHashProblems).toEqual([]);
  });

  it("no unlisted file under public/data", () => {
    const problems = checkPack(packDir);
    const unlistedProblems = problems.filter((p) =>
      p.includes("not listed in manifest.json files[]"),
    );
    expect(unlistedProblems).toEqual([]);
  });

  it("the check fails on a changed or an unlisted file", () => {
    const tmp = mkdtempSync(join(tmpdir(), "pack-integrity-"));
    try {
      cpSync(packDir, tmp, { recursive: true });

      const changedPath = join(tmp, "world.json");
      const buf = readFileSync(changedPath);
      buf[0] ^= 1;
      writeFileSync(changedPath, buf);
      const changedProblems = checkPack(tmp);
      expect(changedProblems.some((p) => p.startsWith("world.json:"))).toBe(
        true,
      );
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }

    const tmp2 = mkdtempSync(join(tmpdir(), "pack-integrity-"));
    try {
      cpSync(packDir, tmp2, { recursive: true });
      writeFileSync(join(tmp2, "extra.json"), "{}");
      const extraProblems = checkPack(tmp2);
      expect(extraProblems.some((p) => p.startsWith("extra.json:"))).toBe(true);
    } finally {
      rmSync(tmp2, { recursive: true, force: true });
    }
  });
});
