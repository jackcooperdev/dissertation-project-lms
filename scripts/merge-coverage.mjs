
import fs from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const outDir = path.join(root, "coverage");
const outFile = path.join(outDir, "lcov.info");
const manifestFile = path.join(outDir, "merged-files.txt");

const scanRoots = [
    path.join(root, "frontend"),
    path.join(root, "gateway"),
    path.join(root, "services")
];

async function walk(dir) {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    const files = [];

    for (const entry of entries) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            if (entry.name === "node_modules" || entry.name === ".git" || entry.name === "dist") {
                continue;
            }
            files.push(...(await walk(full)));
        } else {
            files.push(full);
        }
    }

    return files;
}

function isLcovFile(filePath) {
    if (!filePath.endsWith("lcov.info")) return false;
    if (!filePath.includes(`${path.sep}coverage${path.sep}`)) return false;
    if (filePath === outFile) return false;
    return true;
}

async function main() {
    const found = [];

    for (const scanRoot of scanRoots) {
        try {
            const allFiles = await walk(scanRoot);
            for (const file of allFiles) {
                if (isLcovFile(file)) {
                    console.log(file);
                    found.push(file);
                }
            }
        } catch {
            // skip missing roots
        }
    }

    const uniqueFiles = [...new Set(found)].sort();

    if (uniqueFiles.length === 0) {
        throw new Error("No lcov.info files found. Run package coverage first.");
    }

    const chunks = [];
    for (const file of uniqueFiles) {
        const raw = await fs.readFile(file, "utf8");
        const normalized = raw.trim();
        if (normalized.length > 0) chunks.push(normalized);
    }

    await fs.mkdir(outDir, { recursive: true });
    await fs.writeFile(outFile, `${chunks.join("\n\n")}\n`, "utf8");
    await fs.writeFile(
        manifestFile,
        uniqueFiles.map((f) => path.relative(root, f)).join("\n") + "\n",
        "utf8"
    );

    console.log(`Merged ${uniqueFiles.length} LCOV files into: ${path.relative(root, outFile)}`);
    console.log(`Source list: ${path.relative(root, manifestFile)}`);
}

main().catch((err) => {
    console.error("[coverage merge] failed:", err.message);
    process.exit(1);
});
