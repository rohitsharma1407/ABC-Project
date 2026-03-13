import { writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const siteUrl = String(process.env.FRONTEND_SITE_URL || "http://localhost:5173").replace(/\/+$/, "");
const apiBase = String(process.env.BACKEND_API_URL || "http://localhost:5000/api").replace(/\/+$/, "");

function xmlEscape(value = "") {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function toAbsolutePath(path = "/") {
  const safePath = String(path || "/").startsWith("/") ? path : `/${path}`;
  return `${siteUrl}${safePath}`;
}

function toIsoDate(value) {
  if (!value) {
    return null;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date.toISOString();
}

async function fetchPublishedItems(endpoint, field) {
  const url = `${apiBase}${endpoint}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${endpoint}: ${response.status}`);
  }

  const result = await response.json();
  if (!result?.success || !Array.isArray(result.data)) {
    return [];
  }

  return result.data
    .filter((item) => String(item?.status || "").toLowerCase() === "published")
    .map((item) => {
      const slug = String(item?.[field] || "").trim();
      return {
        slug,
        lastmod: toIsoDate(item?.updatedAt || item?.publishedAt || item?.createdAt),
      };
    })
    .filter((item) => Boolean(item.slug));
}

function buildUrlNode({ loc, changefreq = "daily", priority = "0.7", lastmod }) {
  const lastmodNode = lastmod ? `\n    <lastmod>${xmlEscape(lastmod)}</lastmod>` : "";

  return `  <url>\n    <loc>${xmlEscape(loc)}</loc>${lastmodNode}\n    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>\n  </url>`;
}

async function generateRobots() {
  const robots = `User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/\n\nSitemap: ${siteUrl}/sitemap.xml\n`;
  const outputPath = resolve(process.cwd(), "public", "robots.txt");
  await writeFile(outputPath, robots, "utf8");
  console.log(`Robots generated at ${outputPath}`);
}

async function generateSitemap() {
  const [newsSlugs, pageSlugs] = await Promise.all([
    fetchPublishedItems("/news?status=published&limit=1000", "slug"),
    fetchPublishedItems("/pages?status=published&limit=1000", "slug"),
  ]);

  const staticUrls = [
    { loc: toAbsolutePath("/"), changefreq: "daily", priority: "1.0", lastmod: new Date().toISOString() },
  ];

  const postUrls = newsSlugs.map((item) => ({
    loc: toAbsolutePath(`/news/${item.slug}`),
    changefreq: "daily",
    priority: "0.9",
    lastmod: item.lastmod,
  }));

  const pageUrls = pageSlugs.map((item) => ({
    loc: toAbsolutePath(`/${item.slug}`),
    changefreq: "weekly",
    priority: "0.8",
    lastmod: item.lastmod,
  }));

  const allUrls = [...staticUrls, ...postUrls, ...pageUrls];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${allUrls
    .map(buildUrlNode)
    .join("\n")}\n</urlset>\n`;

  const outputPath = resolve(process.cwd(), "public", "sitemap.xml");
  await writeFile(outputPath, xml, "utf8");
  await generateRobots();

  console.log(`Sitemap generated at ${outputPath}`);
  console.log(`Total URLs: ${allUrls.length}`);
}

generateSitemap().catch((error) => {
  console.error("Failed to generate sitemap:", error.message || error);
  process.exit(1);
});
