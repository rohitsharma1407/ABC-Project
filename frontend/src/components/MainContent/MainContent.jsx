import { useEffect, useMemo, useState } from "react";
import "./MainContent.css";
import AdSlot from "../common/AdSlot";
import { API_BASE_URL } from "../../config/api";

const REFRESH_INTERVAL_MS = 60000;

function stripHtml(value = "") {
  return value.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function formatRelativeTime(value) {
  if (!value) {
    return "Just now";
  }

  const now = Date.now();
  const then = new Date(value).getTime();
  if (Number.isNaN(then)) {
    return "Just now";
  }

  const diffMs = Math.max(0, now - then);
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  if (diffHours < 1) {
    return "Just now";
  }
  if (diffHours < 24) {
    return `${diffHours}h ago`;
  }

  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}

function estimateReadMinutes(post) {
  const text = [post?.title, post?.excerpt, stripHtml(post?.content || "")]
    .filter(Boolean)
    .join(" ");
  const words = text.split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.round(words / 180));
  return `${minutes} min update`;
}

function buildQuickHighlights(post) {
  const source = stripHtml(post?.excerpt || post?.content || "");
  const sentences = source
    .split(/(?<=[.!?])\s+/)
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 3);

  if (sentences.length > 0) {
    return sentences;
  }

  const compact = source.split(/\s+/).filter(Boolean).slice(0, 26).join(" ");
  return compact ? [compact] : ["Quick official update available now."];
}

function formatLandingUrgency(item) {
  const config = item?.landingConfig;
  if (!config) {
    return "Latest update live";
  }

  const targetDate = config.primaryDate ? new Date(config.primaryDate) : null;
  const targetTime = targetDate?.getTime();
  const now = Date.now();

  if (config.statusType === "expected" && targetTime && !Number.isNaN(targetTime)) {
    const diffMs = targetTime - now;
    const diffDays = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
    return diffDays <= 1
      ? `${config.categoryName || "Update"} expected within 24 hours`
      : `${config.categoryName || "Update"} expected in ${diffDays} days`;
  }

  if (config.statusType === "released") {
    return config.statusLabel || `${config.categoryName || "Update"} released`;
  }

  return config.statusNote || config.statusLabel || "Latest update live";
}

function formatLandingDate(value) {
  if (!value) {
    return "";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getLandingExamKey(slug = "") {
  const first = String(slug || "").split("-").filter(Boolean)[0] || "";
  return first.toUpperCase();
}

function trackLandingHubClick(slug) {
  const safeSlug = String(slug || "").trim();
  if (!safeSlug) {
    return;
  }

  fetch(`${API_BASE_URL}/pages/view/${safeSlug}/hub-click`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    keepalive: true,
  }).catch(() => {
    // Ignore click analytics failures.
  });
}

function MainContent({ searchQuery, onOpenPost, onOpenPage }) {
  const [posts, setPosts] = useState([]);
  const [landingPages, setLandingPages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  function handleShare(post, platform, e) {
    e.preventDefault();
    e.stopPropagation();

    const url = `${window.location.origin}/news/${post.slug}`;
    const title = post.title || "Check this out!";

    let shareUrl = "";

    switch (platform) {
      case "whatsapp":
        shareUrl = `https://wa.me/?text=${encodeURIComponent(title + " - " + url)}`;
        break;
      case "twitter":
        shareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}`;
        break;
      case "facebook":
        shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
        break;
      default:
        return;
    }

    if (shareUrl) {
      window.open(shareUrl, "_blank", "width=600,height=400");
    }
  }

  async function handleNativeShare(post, e) {
    e.preventDefault();
    e.stopPropagation();

    const shareUrl = `${window.location.origin}/news/${post.slug}`;
    const shareTitle = post.title || "NEXTO quick update";
    const shareText = post.excerpt || "Read this 1-minute update";

    try {
      if (navigator.share) {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: shareUrl,
        });
        return;
      }

      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      }
    } catch (_error) {
      // Ignore cancelled share/copy errors.
    }
  }

  useEffect(() => {
    async function loadHomeData(showLoader = false) {
      if (showLoader) {
        setLoading(true);
      }
      setError("");

      try {
        const [postsResponse, pagesResponse] = await Promise.all([
          fetch(`${API_BASE_URL}/news?status=published`),
          fetch(`${API_BASE_URL}/pages?status=published&limit=120&sort=popular`),
        ]);

        const postsContentType = postsResponse.headers.get("content-type") || "";
        if (!postsContentType.includes("application/json")) {
          throw new Error("API response invalid. Backend server check karo.");
        }

        const postsResult = await postsResponse.json();

        if (!postsResponse.ok || !postsResult.success) {
          throw new Error(postsResult.message || "Failed to load posts");
        }

        const postsData = Array.isArray(postsResult.data) ? postsResult.data : [];
        console.log("📰 Loaded posts:", postsData.length, "posts");
        console.log("📰 First post:", postsData[0]);
        setPosts(postsData);

        const pagesContentType = pagesResponse.headers.get("content-type") || "";
        if (pagesContentType.includes("application/json")) {
          const pagesResult = await pagesResponse.json();
          const rawPages = pagesResult?.success && Array.isArray(pagesResult.data)
            ? pagesResult.data
            : [];

          const hubs = rawPages
            .filter((page) => {
              const slug = String(page?.slug || "");
              const tags = Array.isArray(page?.tags) ? page.tags.map((tag) => String(tag || "").toLowerCase()) : [];
              return tags.includes("landing-page") || /-\d{4}$/.test(slug);
            })
            .slice(0, 60);

          setLandingPages(hubs);
        } else {
          setLandingPages([]);
        }
      } catch (fetchError) {
        setError(fetchError.message || "Failed to load posts");
      } finally {
        setLoading(false);
      }
    }

    loadHomeData(true);

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        loadHomeData();
      }
    }, REFRESH_INTERVAL_MS);

    return () => {
      window.clearInterval(intervalId);
    };
  }, []);

  const filteredPosts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) {
      return posts;
    }

    return posts.filter((post) => {
      const haystack = [post.title, post.excerpt, post.content, post.category, post.author]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [posts, searchQuery]);

  const applicationCategories = new Set([
    "application",
    "applications",
    "job",
    "jobs",
    "announcement",
    "announcements",
    "general",
  ]);

  const admitCardCategories = new Set(["admit", "admit card", "admit cards"]);

  const resultCategories = new Set(["result", "results"]);

  const applicationNotifications = filteredPosts.filter((post) => {
    const category = String(post.category || "").toLowerCase().trim();
    return applicationCategories.has(category);
  });

  const admitCards = filteredPosts.filter((post) => {
    const category = String(post.category || "").toLowerCase().trim();
    return admitCardCategories.has(category);
  });

  const results = filteredPosts.filter((post) => {
    const category = String(post.category || "").toLowerCase().trim();
    return resultCategories.has(category);
  });

  const latestCards = filteredPosts.slice(0, 16);

  const oneMinuteUpdates = useMemo(() => {
    return [...filteredPosts]
      .sort((a, b) => {
        const pinnedDelta = Number(Boolean(b?.isFeatured)) - Number(Boolean(a?.isFeatured));
        if (pinnedDelta !== 0) {
          return pinnedDelta;
        }

        const aTime = new Date(a?.publishedAt || a?.createdAt || 0).getTime() || 0;
        const bTime = new Date(b?.publishedAt || b?.createdAt || 0).getTime() || 0;
        return bTime - aTime;
      })
      .slice(0, 10)
      .map((post, index) => ({
        ...post,
        quickHighlights: buildQuickHighlights(post),
        quickReadLabel: estimateReadMinutes(post),
        storyIndex: index + 1,
      }));
  }, [filteredPosts]);

  const groupedLandingPages = useMemo(() => {
    const groups = new Map();

    for (const item of landingPages) {
      const examKey = getLandingExamKey(item?.slug);
      if (!examKey) {
        continue;
      }

      if (!groups.has(examKey)) {
        groups.set(examKey, []);
      }

      groups.get(examKey).push(item);
    }

    return [...groups.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([examKey, items]) => ({
        examKey,
        items: [...items]
          .sort((a, b) => {
            const byHubClicks = Number(b?.hubClickCount || 0) - Number(a?.hubClickCount || 0);
            if (byHubClicks !== 0) {
              return byHubClicks;
            }

            const byViews = Number(b?.viewCount || 0) - Number(a?.viewCount || 0);
            if (byViews !== 0) {
              return byViews;
            }

            return String(a?.title || '').localeCompare(String(b?.title || ''));
          })
          .slice(0, 10),
      }));
  }, [landingPages]);

  const urgentLandingPages = useMemo(() => {
    return [...landingPages]
      .filter((item) => item?.landingConfig?.statusType)
      .sort((a, b) => {
        const aConfig = a?.landingConfig || {};
        const bConfig = b?.landingConfig || {};

        if (aConfig.statusType !== bConfig.statusType) {
          if (aConfig.statusType === "expected") {
            return -1;
          }
          if (bConfig.statusType === "expected") {
            return 1;
          }
        }

        const aDate = new Date(aConfig.primaryDate || 0).getTime() || 0;
        const bDate = new Date(bConfig.primaryDate || 0).getTime() || 0;
        return aConfig.statusType === "expected" ? aDate - bDate : bDate - aDate;
      })
      .slice(0, 6);
  }, [landingPages]);

  function renderRows(items) {
    if (items.length === 0) {
      return (
        <tr className="empty-row">
          <td>
            <span className="empty-label">No posts in this section</span>
          </td>
        </tr>
      );
    }

    return items.map((item, index) => (
      <tr key={item.id}>
        <td>
          <a 
            href="#" 
            className="post-link"
            onClick={(e) => {
              e.preventDefault();
              console.log("🖱️ Clicked post:", item.title, "slug:", item.slug);
              onOpenPost(item.slug);
            }}
          >
            <span className="row-pill">{String(index + 1).padStart(2, "0")}</span>
            <span className="post-link-text">{item.title}</span>
            <span className="link-icon">↗</span>
          </a>
        </td>
      </tr>
    ));
  }

  return (
    <div className="main-content-wrapper">
      {loading ? <p className="load-state">Loading latest posts...</p> : null}
      {error ? <p className="load-state error-state">{error}</p> : null}

      {!loading && !error ? (
        <>
          <AdSlot placementKey="home_top_banner" className="main-ad-top" />

          <div className="tables-parallel-container">
            <section className="table-section-parallel table-section-app">
              <div className="section-header">
                <div className="section-title-wrap">
                  <h2 className="section-title">Application Notifications</h2>
                  <p className="section-subtitle">{applicationNotifications.length} live updates</p>
                </div>
                <span className="badge">Live</span>
              </div>

              <div className="table-container">
                <table className="modern-table-single">
                  <thead>
                    <tr>
                      <th>Post Links</th>
                    </tr>
                  </thead>
                  <tbody>{renderRows(applicationNotifications)}</tbody>
                </table>
              </div>
            </section>

            <section className="table-section-parallel table-section-admit">
              <div className="section-header">
                <div className="section-title-wrap">
                  <h2 className="section-title">Admit Cards</h2>
                  <p className="section-subtitle">{admitCards.length} live updates</p>
                </div>
                <span className="badge badge-success">Live</span>
              </div>

              <div className="table-container">
                <table className="modern-table-single">
                  <thead>
                    <tr>
                      <th>Post Links</th>
                    </tr>
                  </thead>
                  <tbody>{renderRows(admitCards)}</tbody>
                </table>
              </div>
            </section>

            <section className="table-section-parallel table-section-result">
              <div className="section-header">
                <div className="section-title-wrap">
                  <h2 className="section-title">Result Notifications</h2>
                  <p className="section-subtitle">{results.length} live updates</p>
                </div>
                <span className="badge badge-warning">Live</span>
              </div>

              <div className="table-container">
                <table className="modern-table-single">
                  <thead>
                    <tr>
                      <th>Post Links</th>
                    </tr>
                  </thead>
                  <tbody>{renderRows(results)}</tbody>
                </table>
              </div>
            </section>
          </div>

          <AdSlot placementKey="home_between_sections" className="main-ad-between" />

          {urgentLandingPages.length > 0 ? (
            <section className="urgency-widget-strip" aria-label="Urgent exam update widgets">
              <div className="urgency-widget-head">
                <h2>Urgent Update Widgets</h2>
                <p>High-intent pages users revisit most often</p>
              </div>

              <div className="urgency-widget-grid">
                {urgentLandingPages.map((item) => (
                  <article className="urgency-widget-card" key={item.id || item.slug}>
                    <span className={`urgency-status ${item.landingConfig?.statusType || "live"}`}>
                      {item.landingConfig?.statusLabel || "Live Update"}
                    </span>
                    <h3>{item.title}</h3>
                    <p>{formatLandingUrgency(item)}</p>
                    {item.landingConfig?.statusNote ? (
                      <span className="urgency-note">{item.landingConfig.statusNote}</span>
                    ) : null}
                    {item.landingConfig?.primaryDate ? (
                      <span className="urgency-date">Timeline: {formatLandingDate(item.landingConfig.primaryDate)}</span>
                    ) : null}
                    <button
                      type="button"
                      className="urgency-cta"
                      onClick={() => {
                        trackLandingHubClick(item.slug);
                        if (onOpenPage) {
                          onOpenPage(item.slug);
                        }
                      }}
                    >
                      {item.landingConfig?.ctaLabel || "Open Update"}
                    </button>
                  </article>
                ))}
              </div>
            </section>
          ) : null}

          {groupedLandingPages.length > 0 ? (
            <section className="landing-hub-section" aria-label="Exam and state landing page hubs">
              <div className="landing-hub-head">
                <h2>Exam Hubs (State-wise)</h2>
                <p>{landingPages.length} SEO landing pages</p>
              </div>

              <div className="landing-hub-grid">
                {groupedLandingPages.map((group) => (
                  <article className="landing-hub-card" key={group.examKey}>
                    <h3>{group.examKey} Hub</h3>
                    <ul className="landing-hub-links">
                      {group.items.map((item) => (
                        <li key={item.id || item.slug}>
                          <a
                            href={`/${item.slug}`}
                            onClick={(event) => {
                              event.preventDefault();
                              trackLandingHubClick(item.slug);
                              if (onOpenPage) {
                                onOpenPage(item.slug);
                              }
                            }}
                          >
                            {item.title}
                            {Number(item.hubClickCount || 0) > 0 || Number(item.viewCount || 0) > 0 ? (
                              <span className="landing-link-views">
                                {Number(item.hubClickCount || 0) > 0 ? `${item.hubClickCount} hub clicks` : `${item.viewCount} views`}
                              </span>
                            ) : null}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </article>
                ))}
              </div>
            </section>
          ) : null}

          {oneMinuteUpdates.length > 0 ? (
            <section className="stories-section" aria-label="Web stories one-minute updates">
              <div className="stories-head">
                <h2>Web Stories: 1-Minute Updates</h2>
                <p>Fast swipe-style updates built for mobile retention and social sharing</p>
              </div>

              <div className="stories-rail">
                {oneMinuteUpdates.map((item) => (
                  <article className="story-card" key={item.id || item.slug}>
                    <div className="story-cover-wrap">
                      {item.coverImage ? (
                        <img
                          src={item.coverImage}
                          alt={item.title}
                          className="story-cover"
                          loading="lazy"
                          decoding="async"
                        />
                      ) : (
                        <div className="story-cover-fallback">
                          <span>{String(item.category || "Update").slice(0, 2).toUpperCase()}</span>
                        </div>
                      )}

                      <div className="story-overlay" />

                      <div className="story-meta-top">
                        <span className="story-seq">#{String(item.storyIndex).padStart(2, "0")}</span>
                        <span className="story-read">{item.quickReadLabel}</span>
                      </div>

                      <button
                        type="button"
                        className="story-native-share"
                        onClick={(e) => handleNativeShare(item, e)}
                        aria-label="Share this quick update"
                        title="Share"
                      >
                        ↗
                      </button>
                    </div>

                    <div className="story-body">
                      <div className="story-title-row">
                        <span className="story-chip">{item.category || "General"}</span>
                        <span className="story-time">{formatRelativeTime(item.publishedAt)}</span>
                      </div>

                      {item.isFeatured ? <span className="story-pinned">Pinned Story</span> : null}

                      <h3>{item.title}</h3>

                      <ul className="story-highlights">
                        {item.quickHighlights.map((point, idx) => (
                          <li key={`${item.slug}-point-${idx}`}>{point}</li>
                        ))}
                      </ul>

                      <div className="story-actions">
                        <button
                          type="button"
                          className="story-open-btn"
                          onClick={() => onOpenPost(item.slug)}
                        >
                          Read Full Update
                        </button>

                        <div className="story-socials">
                          <button
                            onClick={(e) => handleShare(item, "whatsapp", e)}
                            className="story-social-btn whatsapp"
                            title="Share on WhatsApp"
                            aria-label="Share on WhatsApp"
                          >
                            WA
                          </button>
                          <button
                            onClick={(e) => handleShare(item, "twitter", e)}
                            className="story-social-btn twitter"
                            title="Share on Twitter"
                            aria-label="Share on Twitter"
                          >
                            X
                          </button>
                          <button
                            onClick={(e) => handleShare(item, "facebook", e)}
                            className="story-social-btn facebook"
                            title="Share on Facebook"
                            aria-label="Share on Facebook"
                          >
                            f
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ) : null}

          <section className="news-cards-section">
            <div className="news-cards-head">
              <h2>Latest News Cards</h2>
              <p>{latestCards.length} live posts</p>
            </div>

            <div className="news-cards-grid">
              {latestCards.length === 0 ? (
                <p className="empty-label">No published posts found.</p>
              ) : (
                latestCards.map((item) => (
                  <article className="news-mini-card" key={item.id}>
                    <div className="mini-card-top">
                      <span className="mini-chip">{item.category || "General"}</span>
                      <span className="mini-time">{formatRelativeTime(item.publishedAt)}</span>
                    </div>

                    {item.coverImage ? (
                      <img
                        src={item.coverImage}
                        alt={item.title}
                        className="mini-cover"
                        loading="lazy"
                        decoding="async"
                      />
                    ) : null}

                    <h3>{item.title}</h3>
                    <p className="mini-excerpt">{item.excerpt || stripHtml(item.content)}</p>

                    <div className="mini-card-footer">
                      <a 
                        href="#" 
                        className="mini-read-more"
                        onClick={(e) => {
                          e.preventDefault();
                          onOpenPost(item.slug);
                        }}
                      >
                        View Post
                      </a>
                      
                      <div className="mini-share-buttons">
                        <button
                          onClick={(e) => handleShare(item, "whatsapp", e)}
                          className="mini-share-btn whatsapp"
                          title="Share on WhatsApp"
                        >
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                          </svg>
                        </button>
                        <button
                          onClick={(e) => handleShare(item, "twitter", e)}
                          className="mini-share-btn twitter"
                          title="Share on Twitter"
                        >
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z"/>
                          </svg>
                        </button>
                        <button
                          onClick={(e) => handleShare(item, "facebook", e)}
                          className="mini-share-btn facebook"
                          title="Share on Facebook"
                        >
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                          </svg>
                        </button>
                      </div>
                    </div>
                  </article>
                ))
              )}
            </div>
          </section>
        </>
      ) : null}
    </div>
  );
}

export default MainContent;
