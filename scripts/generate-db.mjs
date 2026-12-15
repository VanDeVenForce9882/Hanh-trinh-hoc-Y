import fs from "fs";
import path from "path";

const AREAS_DIR = path.join("content", "02_Areas");
const INDEX_FILE = path.join("content", "index.md");

function getAllMarkdownFiles(dir) {
  let results = [];
  if (!fs.existsSync(dir)) return results;
  for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, item.name);
    if (item.isDirectory()) {
      results = results.concat(getAllMarkdownFiles(fullPath));
    } else if (item.isFile() && item.name.endsWith(".md")) {
      results.push(fullPath);
    }
  }
  return results;
}

function parseFrontmatter(content) {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const data = {};
  if (!match) return data;
  for (const line of match[1].split(/\r?\n/)) {
    const idx = line.indexOf(":");
    if (idx > -1) {
      const key = line.slice(0, idx).trim();
      const val = line.slice(idx + 1).trim().replace(/^["']|["']$/g, "");
      data[key] = val;
    }
  }
  return data;
}

const files = getAllMarkdownFiles(AREAS_DIR);
const records = files
  .map((filePath) => {
    const raw = fs.readFileSync(filePath, "utf8");
    const fm = parseFrontmatter(raw);
    const name = path.basename(filePath, ".md");
    const relLink = filePath.replace(/^content[\\/]/, "").replace(/\.md$/, "").replace(/\\/g, "/");
    return {
      name,
      link: `[[${relLink}|${name}]]`,
      monHoc: fm["Môn học"] || "Chưa phân loại",
      heCoQuan: fm["Hệ cơ quan"] || "Đại cương",
      tangKienThuc: fm["Tầng kiến thức"] || "-",
      dangBai: fm["Dạng bài"] || "-",
      publish: fm["publish"] !== "false",
    };
  })
  .filter((r) => r.publish);

// Sắp xếp theo Môn học giảm dần (khớp với sort DESC trong .base)
records.sort((a, b) => b.monHoc.localeCompare(a.monHoc, "vi") || a.name.localeCompare(b.name, "vi"));

// 1. Bảng chế độ xem tổng hợp
let mdOutput = `---
title: Hành trình học Y
publish: true
---

# Database Y Khoa

> **Tổng số bài học:** ${records.length} bài thuộc ${new Set(records.map((r) => r.monHoc)).size} môn học.

## 1. Tất cả bài học (Theo Môn học)

| Bài học | Môn học | Hệ cơ quan | Tầng kiến thức | Dạng bài |
| :--- | :--- | :--- | :--- | :--- |
`;

for (const r of records) {
  mdOutput += `| ${r.link} | ${r.monHoc} | ${r.heCoQuan} | ${r.tangKienThuc} | ${r.dangBai} |\n`;
}

// 2. Bảng gom nhóm theo Hệ cơ quan (khớp với view "Theo hệ cơ quan" trong .base)
mdOutput += `\n## 2. Phân loại theo Hệ cơ quan\n`;

const byOrgan = {};
for (const r of records) {
  if (!byOrgan[r.heCoQuan]) byOrgan[r.heCoQuan] = [];
  byOrgan[r.heCoQuan].push(r);
}

const sortedOrgans = Object.keys(byOrgan).sort((a, b) => a.localeCompare(b, "vi"));
for (const organ of sortedOrgans) {
  mdOutput += `\n### ${organ} (${byOrgan[organ].length})\n\n`;
  mdOutput += `| Bài học | Môn học | Tầng kiến thức | Dạng bài |\n| :--- | :--- | :--- | :--- |\n`;
  for (const r of byOrgan[organ]) {
    mdOutput += `| ${r.link} | ${r.monHoc} | ${r.tangKienThuc} | ${r.dangBai} |\n`;
  }
}

fs.writeFileSync(INDEX_FILE, mdOutput, "utf8");
console.log(`Đã cập nhật Database Y Khoa cho ${records.length} bài học!`);