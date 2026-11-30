import { execFileSync } from "node:child_process";
import { cp, mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const scope = "@node-datachannel";
const targets = ["darwin-arm64", "darwin-x64", "win32-arm64-msvc", "win32-x64-msvc"];
const wrapper = JSON.parse(await readFile("node_modules/node-datachannel/package.json", "utf8"));
const lock = JSON.parse(await readFile("package-lock.json", "utf8"));
const temporary = await mkdtemp(join(tmpdir(), "ssn-deck-release-"));
try {
    const packages = targets.map(target => {
        const name = scope + "/" + target;
        const locked = lock.packages["node_modules/" + name];
        if (locked?.version !== wrapper.version || wrapper.optionalDependencies[name] !== wrapper.version) {
            throw new Error("Mismatched native dependency: " + name);
        }
        return name + "@" + wrapper.version;
    });
    execFileSync(process.execPath, [process.env.npm_execpath, "install", "--prefix", temporary,
        "--force", "--ignore-scripts", "--no-save", "--no-audit", "--no-fund", ...packages], { stdio: "inherit" });
    await mkdir(join("node_modules", scope), { recursive: true });
    for (const target of targets) {
        await cp(join(temporary, "node_modules", scope, target), join("node_modules", scope, target), { recursive: true });
    }
} finally {
    await rm(temporary, { recursive: true, force: true });
}
