import { useEffect, useState } from "react";
import "./PostDetail.css";
import "../common/DetailCommon.css";
import AdSlot from "../common/AdSlot";
import { applyNoIndexSeo, applySeo } from "../../utils/seo";
import { API_BASE_URL } from "../../config/api";


function formatDate(value) {
  if (!value) return "Unknown date";
  const date = new Date(value);
  if (isNaN(date.getTime())) return "Unknown date";
  
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function formatRelativeTime(value) {
  if (!value) return "Just now";
  
  const now = Date.now();
  const then = new Date(value).getTime();
  if (Number.isNaN(then)) return "Just now";

  const diffMs = Math.max(0, now - then);
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  
  if (diffHours < 1) return "Just now";
  if (diffHours < 24) return `${diffHours}h ago`;
  
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}

function stripHtml(value = "") {
  return String(value).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function calculateReadingTimeFromHtml(value = "") {
  const plainText = stripHtml(value);
  const words = plainText ? plainText.split(/\s+/).length : 0;
  return Math.max(1, Math.ceil(words / 220));
}

function normalizeText(value) {
  return String(value || "").toLowerCase().trim();
}

function toTokens(value) {
  return new Set(
    normalizeText(value)
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((token) => token.length > 2),
  );
}

function toTagSet(tags) {
  if (!Array.isArray(tags)) {
    return new Set();
  }
  return new Set(tags.map((tag) => normalizeText(tag)).filter(Boolean));
}

function getRelevanceScore(source, target) {
  let score = 0;

  const sourceCategory = normalizeText(source?.category);
  const targetCategory = normalizeText(target?.category);
  if (sourceCategory && sourceCategory === targetCategory) {
    score += 6;
  }

  const sourceTags = toTagSet(source?.tags);
  const targetTags = toTagSet(target?.tags);
  sourceTags.forEach((tag) => {
    if (targetTags.has(tag)) {
      score += 3;
    }
  });

  const sourceTokens = toTokens(source?.title);
  const targetTokens = toTokens(target?.title);
  sourceTokens.forEach((token) => {
    if (targetTokens.has(token)) {
      score += 1;
    }
  });

  return score;
}

function sortByRelevance(items, source, idKey) {
  return [...items]
    .map((item) => ({
      ...item,
      _score: getRelevanceScore(source, item),
      _time: new Date(item.publishedAt || item.createdAt || 0).getTime() || 0,
    }))
    .filter((item) => item[idKey] !== source[idKey])
    .sort((a, b) => {
      if (b._score !== a._score) {
        return b._score - a._score;
      }
      return b._time - a._time;
    });
}

function fillWithFallback(rankedItems, maxItems, idSelector) {
  const selected = [];
  const used = new Set();

  for (const item of rankedItems) {
    if (item._score > 0) {
      const key = idSelector(item);
      if (!used.has(key)) {
        selected.push(item);
        used.add(key);
      }
    }
    if (selected.length >= maxItems) {
      return selected;
    }
  }

  for (const item of rankedItems) {
    const key = idSelector(item);
    if (!used.has(key)) {
      selected.push(item);
      used.add(key);
    }
    if (selected.length >= maxItems) {
      return selected;
    }
  }

  return selected;
}

function PostDetail({ postSlug, onBack, onOpenPost, onOpenPage }) {
  console.log("🔍 PostDetail rendered with postSlug:", postSlug);
  const [post, setPost] = useState(null);
  const [relatedPosts, setRelatedPosts] = useState([]);
  const [relatedPages, setRelatedPages] = useState([]);
  const [latestNews, setLatestNews] = useState([]);
  const [comments, setComments] = useState([]);
  const [commentLoading, setCommentLoading] = useState(false);
  const [commentSubmitting, setCommentSubmitting] = useState(false);
  const [commentMessage, setCommentMessage] = useState("");
  const [commentError, setCommentError] = useState("");
  const [commentForm, setCommentForm] = useState({
    authorName: "",
    authorEmail: "",
    content: "",
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [scrollProgress, setScrollProgress] = useState(0);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [shareFeedback, setShareFeedback] = useState("");
  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const windowHeight = window.innerHeight;
      const documentHeight = document.documentElement.scrollHeight;
      const scrollTop = window.scrollY;

      const progress = (scrollTop / Math.max(documentHeight - windowHeight, 1)) * 100;
      setScrollProgress(Math.min(Math.max(progress, 0), 100));
      setShowScrollTop(scrollTop > 320);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const safeSlug = String(postSlug || "").trim();
    if (!safeSlug) {
      setIsSaved(false);
      return;
    }

    try {
      const saved = JSON.parse(localStorage.getItem("nexToSavedPosts") || "[]");
      const hasPost = Array.isArray(saved) && saved.some((item) => item?.slug === safeSlug);
      setIsSaved(hasPost);
    } catch (_error) {
      setIsSaved(false);
    }
  }, [postSlug]);

  useEffect(() => {
    if (!shareFeedback) {
      return;
    }

    const timer = window.setTimeout(() => setShareFeedback(""), 2200);
    return () => window.clearTimeout(timer);
  }, [shareFeedback]);

  async function loadPublicComments(slug) {
    const safeSlug = String(slug || "").trim();
    if (!safeSlug) {
      setComments([]);
      return;
    }

    try {
      setCommentLoading(true);
      const response = await fetch(`${API_BASE_URL}/comments/public?postSlug=${encodeURIComponent(safeSlug)}`);
      const contentType = response.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        setComments([]);
        return;
      }

      const result = await response.json();
      if (!response.ok || !result.success) {
        setComments([]);
        return;
      }

      setComments(Array.isArray(result.data) ? result.data : []);
    } catch (_error) {
      setComments([]);
    } finally {
      setCommentLoading(false);
    }
  }

  useEffect(() => {
    async function loadPostDetail() {
      setLoading(true);
      setError("");

      try {
        // Fetch the specific post by slug
        const response = await fetch(`${API_BASE_URL}/news/slug/${postSlug}`);
        const contentType = response.headers.get("content-type") || "";
        if (!contentType.includes("application/json")) {
          throw new Error("API response invalid. Backend server check karo.");
        }
        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Failed to load post");
        }

        setPost(result.data);
        loadPublicComments(result.data.slug);

        const [relatedNewsResponse, pagesResponse] = await Promise.all([
          fetch(`${API_BASE_URL}/news?status=published&limit=30`),
          fetch(`${API_BASE_URL}/pages?status=published&limit=30`),
        ]);

        const relatedNewsContentType = relatedNewsResponse.headers.get("content-type") || "";
        const pagesContentType = pagesResponse.headers.get("content-type") || "";

        if (!relatedNewsContentType.includes("application/json") || !pagesContentType.includes("application/json")) {
          throw new Error("Related content load nahi ho pa raha.");
        }

        const [relatedNewsResult, pagesResult] = await Promise.all([
          relatedNewsResponse.json(),
          pagesResponse.json(),
        ]);

        if (relatedNewsResult.success && Array.isArray(relatedNewsResult.data)) {
          const rankedPosts = sortByRelevance(
            relatedNewsResult.data,
            result.data,
            "id",
          );

          const sameCategoryPosts = fillWithFallback(
            rankedPosts,
            4,
            (item) => item.id,
          );

          const recentNews = relatedNewsResult.data
            .filter((p) => p.id !== result.data.id)
            .slice(0, 6);

          setRelatedPosts(sameCategoryPosts);
          setLatestNews(recentNews);
        } else {
          setRelatedPosts([]);
          setLatestNews([]);
        }

        if (pagesResult.success && Array.isArray(pagesResult.data)) {
          const rankedPages = sortByRelevance(
            pagesResult.data,
            result.data,
            "slug",
          );

          const sameCategoryPages = fillWithFallback(
            rankedPages,
            4,
            (item) => item.slug,
          );

          setRelatedPages(sameCategoryPages);
        } else {
          setRelatedPages([]);
        }
      } catch (fetchError) {
        setError(fetchError.message || "Failed to load post details");
      } finally {
        setLoading(false);
      }
    }

    loadPostDetail();
  }, [postSlug]);

  async function handleSubmitComment(event) {
    event.preventDefault();

    if (!post?.slug) {
      return;
    }

    setCommentSubmitting(true);
    setCommentError("");
    setCommentMessage("");

    try {
      const payload = {
        postSlug: post.slug,
        postTitle: post.title,
        authorName: commentForm.authorName,
        authorEmail: commentForm.authorEmail,
        content: commentForm.content,
      };

      const response = await fetch(`${API_BASE_URL}/comments/public`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to submit comment");
      }

      setCommentForm({ authorName: "", authorEmail: "", content: "" });
      setCommentMessage("Comment submitted. It will appear after admin approval.");
      await loadPublicComments(post.slug);
    } catch (submitError) {
      setCommentError(submitError.message || "Comment submit failed");
    } finally {
      setCommentSubmitting(false);
    }
  }

  useEffect(() => {
    if (!post) {
      return;
    }

    const description = post.seoDescription || post.excerpt || stripHtml(post.content).slice(0, 160);
    const title = post.seoTitle || post.title || "NEXTO News";
    const image = post.coverImage || `${window.location.origin}/img/logo.png`;

    applySeo({
      title,
      description,
      image,
      url: window.location.href,
      type: "article",
      noIndex: post.status !== "published",
      schema: {
        article: {
          "@context": "https://schema.org",
          "@type": "NewsArticle",
          headline: title,
          description,
          image: [image],
          datePublished: post.publishedAt || post.createdAt || undefined,
          dateModified: post.updatedAt || post.publishedAt || post.createdAt || undefined,
          articleSection: post.category || "General",
          keywords: Array.isArray(post.tags) ? post.tags.join(", ") : undefined,
          mainEntityOfPage: {
            "@type": "WebPage",
            "@id": window.location.href,
          },
          author: {
            "@type": "Person",
            name: post.author || "NEXTO Editorial Team",
          },
          publisher: {
            "@type": "Organization",
            name: "NEXTO",
            logo: {
              "@type": "ImageObject",
              url: `${window.location.origin}/img/logo.png`,
            },
          },
        },
        breadcrumb: {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            {
              "@type": "ListItem",
              position: 1,
              name: "Home",
              item: `${window.location.origin}/`,
            },
            {
              "@type": "ListItem",
              position: 2,
              name: title,
              item: window.location.href,
            },
          ],
        },
      },
    });
  }, [post]);

  useEffect(() => {
    if (loading) {
      return;
    }

    if (error || !post) {
      applyNoIndexSeo({
        title: "Post Not Found - NEXTO",
        description: error || "The requested article is unavailable.",
      });
    }
  }, [loading, error, post]);

  function handleShare(platform) {
    const url = window.location.href;
    const title = post?.title || "Check this out!";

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
      case "linkedin":
        shareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;
        break;
      case "copy":
        navigator.clipboard.writeText(url);
        setShareFeedback("Link copied");
        return;
      default:
        return;
    }

    if (shareUrl) {
      window.open(shareUrl, "_blank", "width=600,height=400");
    }
  }

  function handleToggleSave() {
    if (!post?.slug) {
      return;
    }

    try {
      const saved = JSON.parse(localStorage.getItem("nexToSavedPosts") || "[]");
      const safeSaved = Array.isArray(saved) ? saved : [];
      const exists = safeSaved.some((item) => item?.slug === post.slug);

      if (exists) {
        const next = safeSaved.filter((item) => item?.slug !== post.slug);
        localStorage.setItem("nexToSavedPosts", JSON.stringify(next));
        setIsSaved(false);
        setShareFeedback("Removed from saved");
      } else {
        const next = [
          {
            slug: post.slug,
            title: post.title,
            category: post.category,
            coverImage: post.coverImage,
            savedAt: new Date().toISOString(),
          },
          ...safeSaved,
        ].slice(0, 100);
        localStorage.setItem("nexToSavedPosts", JSON.stringify(next));
        setIsSaved(true);
        setShareFeedback("Saved for later");
      }
    } catch (_error) {
      setShareFeedback("Unable to save right now");
    }
  }

  const readingTime = calculateReadingTimeFromHtml(post?.content || "");

  if (loading) {
    return (
      <div className="post-detail-container">
        <div className="post-detail-loading">
          <div className="spinner"></div>
          <p>Loading article...</p>
        </div>
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="post-detail-container">
        <div className="post-detail-error">
          <h2>⚠️ Error</h2>
          <p>{error || "Post not found"}</p>
          <button onClick={onBack} className="back-button">
            ← Back to Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="post-detail-container detail-page-shell">
      <div className="post-scroll-progress" style={{ width: `${scrollProgress}%` }} />

      {/* Back Button */}
      <button onClick={onBack} className="back-button-floating">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
        </svg>
        Back
      </button>

      <div className="post-utility-actions">
        <button type="button" className="utility-btn" onClick={handleToggleSave}>
          {isSaved ? "Saved" : "Save"}
        </button>
        <button type="button" className="utility-btn" onClick={() => window.print()}>
          Print
        </button>
      </div>

      {shareFeedback ? <p className="post-share-feedback">{shareFeedback}</p> : null}

      {/* Main Article */}
      <article className="post-detail-article detail-content-card content-rich-body">
        {/* Category Badge */}
        <div className="post-meta-top">
          <span className="category-badge">{post.category || "General"}</span>
          <span className="post-status">{post.status}</span>
          <span className="post-read-time">{readingTime} min read</span>
        </div>

        {/* Title */}
        <h1 className="post-title">{post.title}</h1>

        <AdSlot placementKey="post_after_title" className="detail-ad-after-title" />

        {/* Author & Date Info */}
        <div className="post-info">
          <div className="author-info">
            <div className="author-avatar">
              {(post.author || "A")[0].toUpperCase()}
            </div>
            <div className="author-details">
              <span className="author-name">{post.author || "Anonymous"}</span>
              <span className="post-date">
                {formatDate(post.createdAt)} • {formatRelativeTime(post.createdAt)}
              </span>
            </div>
          </div>

          {/* Share Buttons */}
          <div className="share-buttons">
            <span className="share-label">Share:</span>
            <button
              onClick={() => handleShare("whatsapp")}
              className="share-btn whatsapp"
              title="Share on WhatsApp"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
              </svg>
            </button>
            <button
              onClick={() => handleShare("twitter")}
              className="share-btn twitter"
              title="Share on Twitter"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z"/>
              </svg>
            </button>
            <button
              onClick={() => handleShare("facebook")}
              className="share-btn facebook"
              title="Share on Facebook"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
              </svg>
            </button>
            <button
              onClick={() => handleShare("linkedin")}
              className="share-btn linkedin"
              title="Share on LinkedIn"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
              </svg>
            </button>
            <button
              onClick={() => handleShare("copy")}
              className="share-btn copy"
              title="Copy Link"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            </button>
          </div>
        </div>

        {/* Excerpt */}
        {post.excerpt && (
          <div className="post-excerpt">
            <p>{post.excerpt}</p>
          </div>
        )}

        {/* Main Content */}
        <div 
          className="post-content"
          dangerouslySetInnerHTML={{ __html: post.content }}
        />

        {/* Tags/Keywords */}
        {post.tags && post.tags.length > 0 && (
          <div className="post-tags">
            <span className="tags-label">Tags:</span>
            {post.tags.map((tag, index) => (
              <span key={index} className="tag">
                #{tag}
              </span>
            ))}
          </div>
        )}

        <section className="comments-section">
          <h2 className="comments-title">Comments</h2>

          <form className="comment-form" onSubmit={handleSubmitComment}>
            <div className="comment-form-grid">
              <input
                type="text"
                placeholder="Your name"
                value={commentForm.authorName}
                onChange={(event) => setCommentForm((prev) => ({ ...prev, authorName: event.target.value }))}
                required
              />
              <input
                type="email"
                placeholder="Your email (optional)"
                value={commentForm.authorEmail}
                onChange={(event) => setCommentForm((prev) => ({ ...prev, authorEmail: event.target.value }))}
              />
            </div>
            <textarea
              rows={4}
              placeholder="Write your comment"
              value={commentForm.content}
              onChange={(event) => setCommentForm((prev) => ({ ...prev, content: event.target.value }))}
              required
            />
            <button type="submit" className="comment-submit-btn" disabled={commentSubmitting}>
              {commentSubmitting ? "Submitting..." : "Post Comment"}
            </button>
          </form>

          {commentMessage ? <p className="comment-feedback success">{commentMessage}</p> : null}
          {commentError ? <p className="comment-feedback error">{commentError}</p> : null}

          {commentLoading ? <p className="comment-meta-note">Loading comments...</p> : null}

          {!commentLoading ? (
            <div className="comment-list">
              {comments.length === 0 ? (
                <p className="comment-meta-note">No approved comments yet.</p>
              ) : (
                comments.map((item) => (
                  <article key={item.id} className="comment-item">
                    <div className="comment-item-head">
                      <strong>{item.authorName}</strong>
                      <span>{formatDate(item.createdAt)}</span>
                    </div>
                    <p>{item.content}</p>
                  </article>
                ))
              )}
            </div>
          ) : null}
        </section>
      </article>

      {/* Related Posts Section */}
      {relatedPosts.length > 0 && (
        <section className="related-posts-section">
          <h2 className="related-posts-title">Related Articles</h2>
          <div className="related-posts-grid">
            {relatedPosts.map((relatedPost) => (
              <div key={relatedPost.id} className="related-post-card">
                <span className="related-category">{relatedPost.category}</span>
                <h3 className="related-post-title">{relatedPost.title}</h3>
                {relatedPost.excerpt && (
                  <p className="related-post-excerpt">
                    {relatedPost.excerpt.length > 100
                      ? relatedPost.excerpt.substring(0, 100) + "..."
                      : relatedPost.excerpt}
                  </p>
                )}
                <div className="related-post-footer">
                  <span className="related-post-date">
                    {formatRelativeTime(relatedPost.createdAt)}
                  </span>
                  <button
                    onClick={() => {
                      if (onOpenPost) {
                        onOpenPost(relatedPost.slug);
                      }
                    }}
                    className="read-more-btn"
                  >
                    Read More →
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <AdSlot placementKey="post_sidebar" className="detail-ad-sidebar" />

      {relatedPages.length > 0 && (
        <section className="related-posts-section">
          <h2 className="related-posts-title">Related Pages</h2>
          <div className="related-posts-grid">
            {relatedPages.map((pageItem) => (
              <div key={pageItem.id || pageItem.slug} className="related-post-card">
                <span className="related-category">{pageItem.category || "General"}</span>
                <h3 className="related-post-title">{pageItem.title}</h3>
                {pageItem.description ? (
                  <p className="related-post-excerpt">
                    {pageItem.description.length > 100
                      ? `${pageItem.description.substring(0, 100)}...`
                      : pageItem.description}
                  </p>
                ) : null}
                <div className="related-post-footer">
                  <span className="related-post-date">
                    {formatRelativeTime(pageItem.publishedAt || pageItem.createdAt)}
                  </span>
                  <button
                    onClick={() => {
                      if (onOpenPage) {
                        onOpenPage(pageItem.slug);
                      }
                    }}
                    className="read-more-btn"
                  >
                    Open Page →
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {latestNews.length > 0 && (
        <section className="related-posts-section">
          <h2 className="related-posts-title">Latest News</h2>
          <div className="related-posts-grid">
            {latestNews.map((newsItem) => (
              <div key={newsItem.id} className="related-post-card">
                <span className="related-category">{newsItem.category || "News"}</span>
                <h3 className="related-post-title">{newsItem.title}</h3>
                {newsItem.excerpt && (
                  <p className="related-post-excerpt">
                    {newsItem.excerpt.length > 100
                      ? `${newsItem.excerpt.substring(0, 100)}...`
                      : newsItem.excerpt}
                  </p>
                )}
                <div className="related-post-footer">
                  <span className="related-post-date">{formatRelativeTime(newsItem.createdAt)}</span>
                  <button
                    onClick={() => {
                      if (onOpenPost) {
                        onOpenPost(newsItem.slug);
                      }
                    }}
                    className="read-more-btn"
                  >
                    Read News →
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {showScrollTop ? (
        <button className="post-scroll-top" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M18 15l-6-6-6 6" />
          </svg>
        </button>
      ) : null}
    </div>
  );
}

export default PostDetail;
