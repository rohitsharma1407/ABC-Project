const DEFAULT_TITLE = "NEXTO - Exam Preparation & Education News";
const DEFAULT_DESCRIPTION =
  "NEXTO - Your ultimate destination for exam preparation. Master JEE, NEET, UPSC, and Government Job exams.";
const DEFAULT_SITE_NAME = "NEXTO";
const SEO_SCHEMA_ATTR = "data-seo-schema";

function ensureMeta(selector, create) {
  let element = document.head.querySelector(selector);
  if (!element) {
    element = document.createElement("meta");
    create(element);
    document.head.appendChild(element);
  }
  return element;
}

function setMetaName(name, content) {
  const element = ensureMeta(`meta[name=\"${name}\"]`, (node) => {
    node.setAttribute("name", name);
  });
  element.setAttribute("content", content);
}

function setMetaProperty(property, content) {
  const element = ensureMeta(`meta[property=\"${property}\"]`, (node) => {
    node.setAttribute("property", property);
  });
  element.setAttribute("content", content);
}

function ensureCanonical() {
  let canonical = document.head.querySelector("link[rel='canonical']");
  if (!canonical) {
    canonical = document.createElement("link");
    canonical.setAttribute("rel", "canonical");
    document.head.appendChild(canonical);
  }
  return canonical;
}

function ensureSchemaScript(key) {
  const selector = `script[type="application/ld+json"][${SEO_SCHEMA_ATTR}="${key}"]`;
  let script = document.head.querySelector(selector);
  if (!script) {
    script = document.createElement("script");
    script.setAttribute("type", "application/ld+json");
    script.setAttribute(SEO_SCHEMA_ATTR, key);
    document.head.appendChild(script);
  }
  return script;
}

function removeSchemaScript(key) {
  const selector = `script[type="application/ld+json"][${SEO_SCHEMA_ATTR}="${key}"]`;
  const script = document.head.querySelector(selector);
  if (script) {
    script.remove();
  }
}

function clearKnownSchemas() {
  ["website", "organization", "breadcrumb", "article", "webpage", "faq"].forEach(removeSchemaScript);
}

function setJsonLd(key, payload) {
  if (!payload) {
    removeSchemaScript(key);
    return;
  }

  const script = ensureSchemaScript(key);
  script.textContent = JSON.stringify(payload);
}

function setRobotsMeta({ noIndex = false, noFollow = false } = {}) {
  const directives = [];
  directives.push(noIndex ? "noindex" : "index");
  directives.push(noFollow ? "nofollow" : "follow");
  directives.push("max-snippet:-1", "max-image-preview:large", "max-video-preview:-1");
  setMetaName("robots", directives.join(", "));
}

function getAbsoluteUrl(url) {
  if (!url) {
    return window.location.href;
  }

  try {
    return new URL(url, window.location.origin).toString();
  } catch (_error) {
    return window.location.href;
  }
}

function toCanonicalUrl(url) {
  const absolute = getAbsoluteUrl(url);
  const parsed = new URL(absolute);
  parsed.hash = "";
  return parsed.toString();
}

function getDefaultSchemas({ canonicalUrl, title, description, image }) {
  const siteOrigin = window.location.origin;

  return {
    website: {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: DEFAULT_SITE_NAME,
      url: siteOrigin,
      potentialAction: {
        "@type": "SearchAction",
        target: `${siteOrigin}/?q={search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    },
    organization: {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: DEFAULT_SITE_NAME,
      url: siteOrigin,
      logo: `${siteOrigin}/img/logo.png`,
      sameAs: [],
    },
    webpage: {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: title,
      description,
      url: canonicalUrl,
      primaryImageOfPage: image,
      isPartOf: {
        "@type": "WebSite",
        name: DEFAULT_SITE_NAME,
        url: siteOrigin,
      },
    },
  };
}

export function applySeo({
  title,
  description,
  image,
  url,
  type = "website",
  noIndex = false,
  noFollow = false,
  schema,
} = {}) {
  const safeTitle = String(title || DEFAULT_TITLE).trim() || DEFAULT_TITLE;
  const safeDescription = String(description || DEFAULT_DESCRIPTION).trim() || DEFAULT_DESCRIPTION;
  const safeUrl = toCanonicalUrl(url);
  const safeImage = getAbsoluteUrl(image || `${window.location.origin}/img/logo.png`);

  document.title = safeTitle;

  setMetaName("description", safeDescription);
  setMetaName("theme-color", "#667eea");
  setMetaName("twitter:card", "summary_large_image");
  setMetaName("twitter:title", safeTitle);
  setMetaName("twitter:description", safeDescription);
  setMetaName("twitter:image", safeImage);

  setMetaProperty("og:title", safeTitle);
  setMetaProperty("og:description", safeDescription);
  setMetaProperty("og:type", type);
  setMetaProperty("og:url", safeUrl);
  setMetaProperty("og:image", safeImage);

  const canonical = ensureCanonical();
  canonical.setAttribute("href", safeUrl);

  setRobotsMeta({ noIndex, noFollow });

  const defaultSchemas = getDefaultSchemas({
    canonicalUrl: safeUrl,
    title: safeTitle,
    description: safeDescription,
    image: safeImage,
  });

  clearKnownSchemas();

  if (schema?.website !== false) {
    setJsonLd("website", schema?.website || defaultSchemas.website);
  }
  if (schema?.organization !== false) {
    setJsonLd("organization", schema?.organization || defaultSchemas.organization);
  }
  if (schema?.webpage !== false) {
    setJsonLd("webpage", schema?.webpage || defaultSchemas.webpage);
  }
  setJsonLd("article", schema?.article || null);
  setJsonLd("breadcrumb", schema?.breadcrumb || null);
  setJsonLd("faq", schema?.faq || null);
}

export function applyDefaultSeo(overrides = {}) {
  const safeTitle = String(overrides?.title || DEFAULT_TITLE).trim() || DEFAULT_TITLE;
  const safeDescription = String(overrides?.description || DEFAULT_DESCRIPTION).trim() || DEFAULT_DESCRIPTION;

  applySeo({
    title: safeTitle,
    description: safeDescription,
    image: `${window.location.origin}/img/logo.png`,
    url: `${window.location.origin}${window.location.pathname}`,
    type: "website",
    noIndex: false,
    noFollow: false,
  });
}

export function applyNoIndexSeo({ title = "Page Not Found - NEXTO", description = "The page could not be found." } = {}) {
  applySeo({
    title,
    description,
    image: `${window.location.origin}/img/logo.png`,
    url: window.location.href,
    type: "website",
    noIndex: true,
    noFollow: true,
    schema: {
      website: false,
      organization: false,
      webpage: {
        "@context": "https://schema.org",
        "@type": "WebPage",
        name: title,
        description,
        url: window.location.href,
      },
    },
  });
}
