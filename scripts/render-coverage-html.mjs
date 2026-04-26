
import fs from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const lcovPath = path.join(root, "coverage", "lcov.info");
const outDir = path.join(root, "coverage", "global-report");
const outFile = path.join(outDir, "index.html");

function pct(hit, found) {
    if (!found) return "100.00";
    return ((hit / found) * 100).toFixed(2);
}

function parseLcov(content) {
    const files = [];
    let current = null;

    for (const line of content.split("\n")) {
        if (line.startsWith("SF:")) {
            if (current) files.push(current);
            current = {
                file: line.slice(3),
                linesFound: 0,
                linesHit: 0,
                functionsFound: 0,
                functionsHit: 0,
                branchesFound: 0,
                branchesHit: 0
            };
        } else if (!current) {
            continue;
        } else if (line.startsWith("LF:")) {
            current.linesFound = Number(line.slice(3));
        } else if (line.startsWith("LH:")) {
            current.linesHit = Number(line.slice(3));
        } else if (line.startsWith("FNF:")) {
            current.functionsFound = Number(line.slice(4));
        } else if (line.startsWith("FNH:")) {
            current.functionsHit = Number(line.slice(4));
        } else if (line.startsWith("BRF:")) {
            current.branchesFound = Number(line.slice(4));
        } else if (line.startsWith("BRH:")) {
            current.branchesHit = Number(line.slice(4));
        } else if (line === "end_of_record") {
            files.push(current);
            current = null;
        }
    }

    if (current) files.push(current);
    return files;
}

function esc(s) {
    return s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

async function main() {
    const raw = await fs.readFile(lcovPath, "utf8");
    const files = parseLcov(raw);

    if (!files.length) {
        throw new Error(`No records parsed from ${path.relative(root, lcovPath)}`);
    }

    const totals = files.reduce(
        (acc, f) => {
            acc.linesFound += f.linesFound;
            acc.linesHit += f.linesHit;
            acc.functionsFound += f.functionsFound;
            acc.functionsHit += f.functionsHit;
            acc.branchesFound += f.branchesFound;
            acc.branchesHit += f.branchesHit;
            return acc;
        },
        {
            linesFound: 0,
            linesHit: 0,
            functionsFound: 0,
            functionsHit: 0,
            branchesFound: 0,
            branchesHit: 0
        }
    );

    const rows = files
        .sort((a, b) => a.file.localeCompare(b.file))
        .map(
            (f) => `
<tr>
  <td>${esc(f.file)}</td>
  <td>${pct(f.linesHit, f.linesFound)}%</td>
  <td>${f.linesHit}/${f.linesFound}</td>
  <td>${pct(f.functionsHit, f.functionsFound)}%</td>
  <td>${f.functionsHit}/${f.functionsFound}</td>
  <td>${pct(f.branchesHit, f.branchesFound)}%</td>
  <td>${f.branchesHit}/${f.branchesFound}</td>
</tr>`
        )
        .join("");

    const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Global Coverage Report</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif; margin: 24px; }
    table { border-collapse: collapse; width: 100%; font-size: 14px; }
    th, td { border: 1px solid #ddd; padding: 8px; }
    th { background: #f5f5f5; text-align: left; }
    .summary { margin-bottom: 16px; }
    code { background: #f3f3f3; padding: 2px 6px; border-radius: 4px; }
  </style>
</head>
<body>
  <h1>Global Coverage Report</h1>
  <p class="summary">
    <strong>Lines:</strong> ${pct(totals.linesHit, totals.linesFound)}% (${totals.linesHit}/${totals.linesFound}) |
    <strong>Functions:</strong> ${pct(totals.functionsHit, totals.functionsFound)}% (${totals.functionsHit}/${totals.functionsFound}) |
    <strong>Branches:</strong> ${pct(totals.branchesHit, totals.branchesFound)}% (${totals.branchesHit}/${totals.branchesFound})
  </p>
  <p>Source: <code>coverage/lcov.info</code></p>
  <table>
    <thead>
      <tr>
        <th>File</th>
        <th>Line %</th>
        <th>Lines</th>
        <th>Func %</th>
        <th>Functions</th>
        <th>Branch %</th>
        <th>Branches</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>
</body>
</html>`;

    await fs.mkdir(outDir, { recursive: true });
    await fs.writeFile(outFile, html, "utf8");
    console.log(`Wrote ${path.relative(root, outFile)}`);
}

main().catch((err) => {
    console.error("[coverage html] failed:", err.message);
    process.exit(1);
});
