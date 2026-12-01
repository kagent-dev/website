#!/usr/bin/env node
/*
 * Build the index of build guides.
 *
 * Reads every guide in src/buildGuides/, validates its metadata, and writes
 * src/lib/build-guides.generated.ts: the list the /build-guides pages render,
 * plus one import() per guide file.
 *
 * A guide is either
 *   - a folder:  src/buildGuides/<name>/ with a guide.yaml (the metadata), the
 *                guide as one Markdown file, and optionally attachments.md,
 *                which is shown after the guide on the same page; or
 *   - a file:    src/buildGuides/<name>.md or .mdx, with the same metadata as
 *                YAML frontmatter on top.
 * <name> becomes the URL: /build-guides/<name>.
 *
 * Why a generated file: the site runs as a Cloudflare Worker, which has no
 * filesystem at request time, so the pages cannot read the guides folder
 * themselves. The explicit imports let the bundler include each guide.
 *
 * Drafts (`draft: true`) are left out unless --drafts is passed. `npm run dev`
 * passes it; the production builds do not.
 *
 * Usage: node scripts/generate-build-guides.mjs [--drafts]
 * scripts/sitemap.js imports readBuildGuides() to list the published guides.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import matter from "gray-matter";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const GUIDES_DIR = path.join(ROOT, "src/buildGuides");
const OUT_FILE = path.join(ROOT, "src/lib/build-guides.generated.ts");

const LEVELS = ["Beginner", "Intermediate", "Advanced"];
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MARKDOWN = /\.mdx?$/;
const METADATA_FILES = ["guide.yaml", "guide.yml"];
const DEFAULT_ATTACHMENTS = "attachments.md";
const KNOWN_KEYS = ["title", "description", "level", "duration", "tags", "author", "updated", "order", "draft", "verified", "guide", "attachments"];

/* Mirrors generateAnchorId in src/lib/utils.ts, which sets the heading ids on the page. */
function anchorId(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

/* Calls back with each line outside a fenced code block, and its 1-based number. */
function eachProseLine(text, callback) {
  let fence = null;
  text.split("\n").forEach((line, i) => {
    const fenceMatch = /^\s*(`{3,}|~{3,})/.exec(line);
    if (fenceMatch) {
      if (!fence) fence = fenceMatch[1][0];
      else if (fenceMatch[1][0] === fence) fence = null;
      return;
    }
    if (!fence) callback(line, i + 1);
  });
}

/*
 * The h2 and h3 headings, for the "On this page" list. A heading with inline
 * markup (code, a link, emphasis) gets no id on the page, so it is left out.
 */
function headings(body) {
  const found = [];
  eachProseLine(body, (line) => {
    const m = /^(##|###)\s+(.+?)\s*#*\s*$/.exec(line);
    if (!m || /[`*_[\]<>{}]/.test(m[2])) return;
    const id = anchorId(m[2]);
    if (id) found.push({ id, text: m[2], level: m[1].length });
  });
  return found;
}

/*
 * Things in a guide file that will not show on the page, though the same file
 * looks fine elsewhere. Worth a warning rather than a silent gap.
 */
function contentWarnings(label, text, ext) {
  const html = [];
  const images = [];
  eachProseLine(text, (line, number) => {
    const prose = line.replace(/`[^`]*`/g, "");
    // Plain Markdown is compiled without HTML support, so a tag such as <img> or <your-namespace> vanishes.
    if (ext === "md" && /<\/?[a-zA-Z][^>]*>/.test(prose.replace(/<https?:\/\/[^>]*>/g, ""))) html.push(number);
    // Images are served from public/, so a path relative to the guide file does not resolve.
    if (/!\[[^\]]*\]\((?!https?:\/\/|\/)[^)]+\)/.test(prose)) images.push(number);
  });
  const warnings = [];
  if (html.length > 0) warnings.push(`${label}: HTML on line ${html.join(", ")} will not show on the page. Use Markdown, put the text in backticks, or rename the file to .mdx.`);
  if (images.length > 0) warnings.push(`${label}: the image on line ${images.join(", ")} uses a relative path and will not load. Put it under public/images/build-guides/ and link to it as /images/build-guides/...`);
  return warnings;
}

function isDate(value) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
}

/* Checks a guide's metadata and returns it in the shape the pages use. */
function readMetadata(data, where, problems, warnings) {
  const fail = (message) => problems.push(`${where}: ${message}`);

  for (const key of ["title", "description"]) {
    if (typeof data[key] !== "string" || !data[key].trim()) fail(`needs a "${key}"`);
  }
  if (data.level !== undefined && !LEVELS.includes(data.level)) fail(`"level" must be one of ${LEVELS.join(", ")}`);
  for (const key of ["duration", "author"]) {
    if (data[key] !== undefined && typeof data[key] !== "string") fail(`"${key}" must be text`);
  }
  if (data.tags !== undefined && !(Array.isArray(data.tags) && data.tags.every((t) => typeof t === "string"))) {
    fail(`"tags" must be a list of words`);
  }
  // YAML reads a bare 2026-12-01 as a date; accept that and the quoted form.
  const updated = data.updated instanceof Date ? data.updated.toISOString().slice(0, 10) : data.updated;
  if (updated !== undefined && !isDate(updated)) fail(`"updated" must be a date like 2026-12-01`);
  if (data.order !== undefined && typeof data.order !== "number") fail(`"order" must be a number`);
  for (const key of ["draft", "verified"]) {
    if (data[key] !== undefined && typeof data[key] !== "boolean") fail(`"${key}" must be true or false`);
  }

  const unknown = Object.keys(data).filter((key) => !KNOWN_KEYS.includes(key));
  if (unknown.length > 0) warnings.push(`${where}: ${unknown.map((k) => `"${k}"`).join(", ")} is not a field the site uses`);

  return {
    title: String(data.title ?? "").trim(),
    description: String(data.description ?? "").trim(),
    level: data.level ?? null,
    duration: data.duration ?? null,
    tags: data.tags ?? [],
    author: data.author ?? null,
    updated: updated ?? null,
    order: data.order ?? null,
    draft: data.draft === true,
    verified: data.verified === true,
  };
}

function extOf(file) {
  return path.extname(file).slice(1);
}

function isGuideFile(name) {
  return MARKDOWN.test(name) && !/^(readme\.|_)/i.test(name);
}

/* A guide written as one file, with its metadata as frontmatter. */
function readFileGuide(file, problems, warnings) {
  const where = `src/buildGuides/${file}`;
  const raw = fs.readFileSync(path.join(GUIDES_DIR, file), "utf8");
  let parsed;
  try {
    parsed = matter(raw);
  } catch (error) {
    problems.push(`${where}: the frontmatter is not valid YAML: ${error.message}`);
    return null;
  }
  warnings.push(...contentWarnings(where, raw, extOf(file)));
  return {
    slug: file.replace(MARKDOWN, ""),
    ...readMetadata(parsed.data, where, problems, warnings),
    hasAttachments: false,
    headings: headings(parsed.content),
    files: { guide: file },
  };
}

/* A guide written as a folder: guide.yaml, the guide, and optionally its attachments. */
function readFolderGuide(dir, problems, warnings) {
  const where = `src/buildGuides/${dir}`;
  const names = fs.readdirSync(path.join(GUIDES_DIR, dir));

  const metadataFile = METADATA_FILES.find((name) => names.includes(name));
  if (!metadataFile) {
    problems.push(`${where}: needs a guide.yaml with at least a title and a description`);
    return null;
  }
  let data;
  try {
    // gray-matter parses YAML between --- fences, so hand it the file that way.
    data = matter(`---\n${fs.readFileSync(path.join(GUIDES_DIR, dir, metadataFile), "utf8")}\n---\n`).data;
  } catch (error) {
    problems.push(`${where}/${metadataFile}: not valid YAML: ${error.message}`);
    return null;
  }
  const metadata = readMetadata(data, `${where}/${metadataFile}`, problems, warnings);

  const markdown = names.filter(isGuideFile).sort();
  const named = (key) => {
    if (data[key] === undefined) return undefined;
    if (typeof data[key] !== "string" || !markdown.includes(data[key])) {
      problems.push(`${where}/${metadataFile}: "${key}" must name a Markdown file in this folder (found: ${markdown.join(", ") || "none"})`);
      return null;
    }
    return data[key];
  };

  let attachments = named("attachments");
  if (attachments === undefined) attachments = markdown.includes(DEFAULT_ATTACHMENTS) ? DEFAULT_ATTACHMENTS : null;

  let guide = named("guide");
  if (guide === undefined) {
    const candidates = markdown.filter((name) => name !== attachments);
    if (candidates.length === 1) guide = candidates[0];
    else {
      problems.push(
        candidates.length === 0
          ? `${where}: has no Markdown file for the guide`
          : `${where}: has more than one Markdown file (${candidates.join(", ")}); say which is the guide with "guide: <file>" in ${metadataFile}`,
      );
      guide = null;
    }
  }
  if (!guide) return null;
  if (guide === attachments) {
    problems.push(`${where}/${metadataFile}: "guide" and "attachments" name the same file`);
    return null;
  }

  const read = (name) => fs.readFileSync(path.join(GUIDES_DIR, dir, name), "utf8");
  const found = [];
  for (const name of [guide, attachments].filter(Boolean)) {
    const raw = read(name);
    warnings.push(...contentWarnings(`${where}/${name}`, raw, extOf(name)));
    for (const heading of headings(raw)) {
      if (!found.some((h) => h.id === heading.id)) found.push(heading);
    }
  }

  return {
    slug: dir,
    ...metadata,
    hasAttachments: Boolean(attachments),
    headings: found,
    files: { guide: `${dir}/${guide}`, ...(attachments ? { attachments: `${dir}/${attachments}` } : {}) },
  };
}

/*
 * Every guide in src/buildGuides, drafts included, in the order the index page
 * shows them: guides with an `order` first, then newest first, then by title.
 */
export function readBuildGuides() {
  const problems = [];
  const warnings = [];
  const guides = [];

  const entries = fs.existsSync(GUIDES_DIR) ? fs.readdirSync(GUIDES_DIR, { withFileTypes: true }) : [];
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    if (/^[._]/.test(entry.name)) continue;
    const guide = entry.isDirectory()
      ? readFolderGuide(entry.name, problems, warnings)
      : entry.isFile() && isGuideFile(entry.name)
        ? readFileGuide(entry.name, problems, warnings)
        : null;
    if (!guide) continue;

    if (!SLUG.test(guide.slug)) {
      problems.push(`src/buildGuides/${entry.name}: the name becomes the URL, so use lowercase letters, numbers and hyphens (got "${guide.slug}")`);
    }
    const twin = guides.find((g) => g.slug === guide.slug);
    if (twin) problems.push(`src/buildGuides/${entry.name}: same name as ${twin.files.guide}; a guide's name must be unique`);
    guides.push(guide);
  }

  guides.sort(
    (a, b) =>
      (a.order ?? Infinity) - (b.order ?? Infinity) ||
      (b.updated ?? "").localeCompare(a.updated ?? "") ||
      a.title.localeCompare(b.title),
  );
  return { guides, problems, warnings };
}

function main() {
  const includeDrafts = process.argv.includes("--drafts");
  const { guides: all, problems, warnings } = readBuildGuides();

  if (problems.length > 0) {
    console.error(`Build guides: ${problems.length} problem(s)\n` + problems.map((p) => `  - ${p}`).join("\n"));
    process.exit(1);
  }

  const guides = all.filter((g) => includeDrafts || !g.draft);
  const importOf = (file) => `() => import(${JSON.stringify(`@/buildGuides/${file}`)})`;
  const loaders = guides.map((g) => {
    const parts = [`guide: ${importOf(g.files.guide)}`];
    if (g.files.attachments) parts.push(`attachments: ${importOf(g.files.attachments)}`);
    return `  ${JSON.stringify(g.slug)}: { ${parts.join(", ")} },`;
  });
  // The file paths are only needed for the imports above.
  const list = guides.map((guide) => {
    const forPage = { ...guide };
    delete forPage.files;
    return forPage;
  });

  const out = `// GENERATED by scripts/generate-build-guides.mjs from src/buildGuides/. Do not edit.
// It is rewritten by \`npm run dev\` and by every build, and is not committed.
import type { BuildGuide, BuildGuideLoaders } from "./build-guides";

export const guides: BuildGuide[] = ${JSON.stringify(list, null, 2)};

export const loaders: Record<string, BuildGuideLoaders> = {
${loaders.join("\n")}
};
`;
  fs.writeFileSync(OUT_FILE, out);

  for (const warning of warnings) console.warn(`Build guides: warning: ${warning}`);

  const drafts = all.filter((g) => g.draft).length;
  const draftNote = drafts === 0 ? "" : includeDrafts ? `, ${drafts} of them drafts` : ` (${drafts} draft(s) left out)`;
  console.log(`Build guides: ${guides.length} guide(s)${draftNote} -> ${path.relative(ROOT, OUT_FILE)}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
