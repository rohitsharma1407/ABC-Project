import { useState, useEffect, useRef } from 'react';
import './Page.css';
import '../common/DetailCommon.css';
import AdSlot from '../common/AdSlot';
import { applyNoIndexSeo, applySeo } from '../../utils/seo';
import { API_BASE_URL } from '../../config/api';

function normalizePageContent(html) {
  const raw = String(html || '');
  if (!raw.trim() || typeof window === 'undefined') {
    return raw;
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(raw, 'text/html');

  // Remove unsafe or style-breaking nodes.
  doc.querySelectorAll('script, style, link').forEach((node) => node.remove());

  doc.body.querySelectorAll('*').forEach((node) => {
    node.removeAttribute('style');
    node.removeAttribute('class');
    node.removeAttribute('id');
    node.removeAttribute('dir');

    // Normalize links and media behavior.
    if (node.tagName === 'A') {
      node.setAttribute('target', '_blank');
      node.setAttribute('rel', 'noopener noreferrer');
    }

    if (node.tagName === 'IMG') {
      node.setAttribute('loading', 'lazy');
      node.setAttribute('decoding', 'async');
    }
  });

  return doc.body.innerHTML;
}

function normalizeText(value) {
  return String(value || '').toLowerCase().trim();
}

function toTokens(value) {
  return new Set(
    normalizeText(value)
      .replace(/[^a-z0-9\s]/g, ' ')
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

function rankByRelevance(items, source) {
  return [...items]
    .map((item) => ({
      ...item,
      _score: getRelevanceScore(source, item),
      _time: new Date(item.publishedAt || item.createdAt || 0).getTime() || 0,
    }))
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

function formatLandingStatus(config) {
  if (!config) {
    return '';
  }

  const targetDate = config.primaryDate ? new Date(config.primaryDate) : null;
  const targetTime = targetDate?.getTime();

  if (config.statusType === 'expected' && targetTime && !Number.isNaN(targetTime)) {
    const diffDays = Math.max(0, Math.ceil((targetTime - Date.now()) / (1000 * 60 * 60 * 24)));
    return diffDays <= 1
      ? `${config.categoryName || 'Update'} expected within 24 hours`
      : `${config.categoryName || 'Update'} expected in ${diffDays} days`;
  }

  if (config.statusType === 'released') {
    return config.statusLabel || `${config.categoryName || 'Update'} released`;
  }

  return config.statusNote || config.statusLabel || '';
}

function formatLandingDate(value) {
  if (!value) {
    return '';
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '';
  }

  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function getLandingActionTarget() {
  return document.querySelector('.landing-faq-section') || document.querySelector('.page-body');
}

const Page = ({ slug, onBack, onOpenPost, onOpenPage }) => {
  const [page, setPage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [scrollProgress, setScrollProgress] = useState(0);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [activeHeading, setActiveHeading] = useState('');
  const [showShareMenu, setShowShareMenu] = useState(false);
  const [shareFeedback, setShareFeedback] = useState('');
  const [headings, setHeadings] = useState([]);
  const [relatedPages, setRelatedPages] = useState([]);
  const [relatedPosts, setRelatedPosts] = useState([]);
  const [latestNews, setLatestNews] = useState([]);
  const contentRef = useRef(null);
  const shareMenuRef = useRef(null);

  useEffect(() => {
    fetchPage();
  }, [slug]);

  // Calculate reading time
  const calculateReadingTime = (text) => {
    const wordsPerMinute = 200;
    const words = text.replace(/<[^>]*>/g, '').split(/\s+/).length;
    const minutes = Math.ceil(words / wordsPerMinute);
    return minutes;
  };

  // Scroll progress tracker
  useEffect(() => {
    const handleScroll = () => {
      const windowHeight = window.innerHeight;
      const documentHeight = document.documentElement.scrollHeight;
      const scrollTop = window.scrollY;
      
      const progress = (scrollTop / (documentHeight - windowHeight)) * 100;
      setScrollProgress(Math.min(progress, 100));
      
      // Show scroll to top button after scrolling 300px
      setShowScrollTop(scrollTop > 300);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Extract headings for table of contents
  useEffect(() => {
    if (page && contentRef.current) {
      const headingElements = contentRef.current.querySelectorAll('h2, h3');
      const headingsData = Array.from(headingElements).map((heading, index) => {
        const id = `heading-${index}`;
        heading.id = id;
        return {
          id,
          text: heading.textContent,
          level: heading.tagName.toLowerCase()
        };
      });
      setHeadings(headingsData);
    }
  }, [page]);

  useEffect(() => {
    if (!headings.length) {
      setActiveHeading('');
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

        if (visible[0]?.target?.id) {
          setActiveHeading(visible[0].target.id);
        }
      },
      {
        root: null,
        rootMargin: '-20% 0px -60% 0px',
        threshold: [0.15, 0.35, 0.6],
      },
    );

    headings.forEach((heading) => {
      const element = document.getElementById(heading.id);
      if (element) {
        observer.observe(element);
      }
    });

    return () => observer.disconnect();
  }, [headings]);

  useEffect(() => {
    function handleOutsideClick(event) {
      if (shareMenuRef.current && !shareMenuRef.current.contains(event.target)) {
        setShowShareMenu(false);
      }
    }

    if (showShareMenu) {
      document.addEventListener('mousedown', handleOutsideClick);
      return () => document.removeEventListener('mousedown', handleOutsideClick);
    }

    return undefined;
  }, [showShareMenu]);

  useEffect(() => {
    if (!shareFeedback) {
      return;
    }

    const timer = window.setTimeout(() => setShareFeedback(''), 2200);
    return () => window.clearTimeout(timer);
  }, [shareFeedback]);

  // Scroll to top function
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLandingCta = () => {
    const target = getLandingActionTarget();
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Share functionality
  const shareUrl = window.location.href;
  const shareTitle = page?.title || 'Check this out!';

  const handleShare = (platform) => {
    const urls = {
      twitter: `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareTitle)}&url=${encodeURIComponent(shareUrl)}`,
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`,
      linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`,
      whatsapp: `https://wa.me/?text=${encodeURIComponent(shareTitle + ' ' + shareUrl)}`,
      copy: 'copy'
    };

    if (platform === 'copy') {
      navigator.clipboard.writeText(shareUrl);
      setShareFeedback('Link copied');
      setShowShareMenu(false);
    } else {
      window.open(urls[platform], '_blank', 'width=600,height=400');
      setShowShareMenu(false);
    }
  };

  // Print page
  const handlePrint = () => {
    window.print();
  };

  const loadRelatedContent = async (currentPage) => {
    try {
      const [pagesResponse, newsResponse] = await Promise.all([
        fetch(`${API_BASE_URL}/pages?status=published&limit=30`),
        fetch(`${API_BASE_URL}/news?status=published&limit=30`),
      ]);

      const pagesResult = await pagesResponse.json();
      const newsResult = await newsResponse.json();

      if (pagesResult.success && Array.isArray(pagesResult.data)) {
        const rankedPages = rankByRelevance(pagesResult.data, currentPage)
          .filter((pageItem) => pageItem.slug !== currentPage.slug);

        const filteredPages = fillWithFallback(
          rankedPages,
          4,
          (item) => item.slug,
        );

        setRelatedPages(filteredPages);
      } else {
        setRelatedPages([]);
      }

      if (newsResult.success && Array.isArray(newsResult.data)) {
        const rankedPosts = rankByRelevance(newsResult.data, currentPage);
        const matchingPosts = fillWithFallback(
          rankedPosts,
          4,
          (item) => item.id,
        );

        const recentNews = newsResult.data.slice(0, 6);

        setRelatedPosts(matchingPosts);
        setLatestNews(recentNews);
      } else {
        setRelatedPosts([]);
        setLatestNews([]);
      }
    } catch (_relatedError) {
      setRelatedPages([]);
      setRelatedPosts([]);
      setLatestNews([]);
    }
  };

  const fetchPage = async () => {
    try {
      setLoading(true);
      setError('');
      setShowShareMenu(false);
      const response = await fetch(`${API_BASE_URL}/pages/view/${slug}`);
      const data = await response.json();

      if (data.success) {
        setError('');
        const normalizedContent = normalizePageContent(data.data.content);
        const normalizedPage = {
          ...data.data,
          content: normalizedContent,
        };

        setPage(normalizedPage);
        loadRelatedContent(normalizedPage);

        fetch(`${API_BASE_URL}/pages/view/${data.data.slug}/track`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
        }).catch(() => {
          // Ignore analytics tracking failures.
        });

        const seoDescription =
          data.data.seoDescription ||
          data.data.description ||
          String(normalizedPage.content || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160);

        applySeo({
          title: data.data.seoTitle || data.data.title,
          description: seoDescription,
          image: data.data.coverImage || `${window.location.origin}/img/logo.png`,
          url: window.location.href,
          type: 'article',
          noIndex: data.data.status !== 'published',
          schema: {
            webpage: {
              '@context': 'https://schema.org',
              '@type': 'WebPage',
              name: data.data.seoTitle || data.data.title,
              description: seoDescription,
              url: window.location.href,
              primaryImageOfPage: data.data.coverImage || `${window.location.origin}/img/logo.png`,
            },
            article: {
              '@context': 'https://schema.org',
              '@type': 'Article',
              headline: data.data.seoTitle || data.data.title,
              description: seoDescription,
              image: [data.data.coverImage || `${window.location.origin}/img/logo.png`],
              datePublished: data.data.publishedAt || data.data.createdAt || undefined,
              dateModified: data.data.updatedAt || data.data.publishedAt || data.data.createdAt || undefined,
              author: {
                '@type': 'Organization',
                name: 'NEXTO Editorial Team',
              },
              publisher: {
                '@type': 'Organization',
                name: 'NEXTO',
                logo: {
                  '@type': 'ImageObject',
                  url: `${window.location.origin}/img/logo.png`,
                },
              },
              mainEntityOfPage: {
                '@type': 'WebPage',
                '@id': window.location.href,
              },
            },
            breadcrumb: {
              '@context': 'https://schema.org',
              '@type': 'BreadcrumbList',
              itemListElement: [
                {
                  '@type': 'ListItem',
                  position: 1,
                  name: 'Home',
                  item: `${window.location.origin}/`,
                },
                {
                  '@type': 'ListItem',
                  position: 2,
                  name: data.data.title,
                  item: window.location.href,
                },
              ],
            },
            faq: Array.isArray(data.data.landingConfig?.faqItems) && data.data.landingConfig.faqItems.length > 0
              ? {
                  '@context': 'https://schema.org',
                  '@type': 'FAQPage',
                  mainEntity: data.data.landingConfig.faqItems.map((item) => ({
                    '@type': 'Question',
                    name: item.question,
                    acceptedAnswer: {
                      '@type': 'Answer',
                      text: item.answer,
                    },
                  })),
                }
              : null,
          },
        });
      } else {
        setPage(null);
        setRelatedPages([]);
        setRelatedPosts([]);
        setLatestNews([]);
        setError(data.message || 'Page not found');
      }
    } catch (err) {
      setPage(null);
      setRelatedPages([]);
      setRelatedPosts([]);
      setLatestNews([]);
      setError(err.message || 'Failed to load page');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (loading) {
      return;
    }

    if (error || !page) {
      applyNoIndexSeo({
        title: 'Page Not Found - NEXTO',
        description: error || 'The requested page could not be found.',
      });
    }
  }, [loading, error, page]);

  if (loading) {
    return (
      <div className="page-container loading">
        <div className="spinner"></div>
      </div>
    );
  }

  if (error || !page) {
    return (
      <div className="page-container">
        <div className="error-banner">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="8" x2="12" y2="12"></line>
            <line x1="12" y1="16" x2="12.01" y2="16"></line>
          </svg>
          <h2>Page Not Found</h2>
          <p>{error || 'The page you are looking for does not exist.'}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container detail-page-shell">
      {/* Scroll Progress Bar */}
      <div className="scroll-progress-bar" style={{ width: `${scrollProgress}%` }} />

      {/* Top Navigation */}
      <div className="page-top-nav">
        {onBack && (
          <button className="back-btn" onClick={onBack}>
            <svg viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z" clipRule="evenodd" />
            </svg>
            Back
          </button>
        )}
        
        <div className="page-actions">
          <button className="action-btn" onClick={handlePrint} title="Print">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M6 9V2h12v7M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2" />
              <rect x="6" y="14" width="12" height="8" />
            </svg>
          </button>
          
          <div className="share-menu-wrapper" ref={shareMenuRef}>
            <button 
              className="action-btn" 
              onClick={() => setShowShareMenu(!showShareMenu)}
              title="Share"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="18" cy="5" r="3" />
                <circle cx="6" cy="12" r="3" />
                <circle cx="18" cy="19" r="3" />
                <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
                <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
              </svg>
            </button>
            
            {showShareMenu && (
              <div className="share-dropdown">
                <button onClick={() => handleShare('twitter')}>
                  <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z"/>
                  </svg>
                  Twitter
                </button>
                <button onClick={() => handleShare('facebook')}>
                  <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                  </svg>
                  Facebook
                </button>
                <button onClick={() => handleShare('linkedin')}>
                  <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
                  </svg>
                  LinkedIn
                </button>
                <button onClick={() => handleShare('whatsapp')}>
                  <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
                  </svg>
                  WhatsApp
                </button>
                <button onClick={() => handleShare('copy')}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                    <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
                  </svg>
                  Copy Link
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {shareFeedback ? <p className="page-share-feedback">{shareFeedback}</p> : null}
      {page.coverImage && (
        <div className="page-cover">
          <img src={page.coverImage} alt={page.title} />
          <div className="cover-overlay"></div>
        </div>
      )}

      <div className="page-layout">
        {/* Table of Contents - Desktop */}
        {(headings.length > 0 || page.landingConfig) && (
          <aside className="table-of-contents">
            <div className="toc-sticky">
              {page.landingConfig ? (
                <section className="landing-urgency-sidebar">
                  <span className={`landing-urgency-badge ${page.landingConfig.statusType || 'live'}`}>
                    {page.landingConfig.statusLabel || 'Live update'}
                  </span>
                  <strong>{formatLandingStatus(page.landingConfig)}</strong>
                  {page.landingConfig.statusNote ? <p>{page.landingConfig.statusNote}</p> : null}
                  {page.landingConfig.primaryDate ? (
                    <div className="landing-urgency-date is-sidebar">
                      <span>Primary timeline</span>
                      <strong>{formatLandingDate(page.landingConfig.primaryDate)}</strong>
                    </div>
                  ) : null}
                  <button type="button" className="landing-urgency-action" onClick={handleLandingCta}>
                    {page.landingConfig.ctaLabel || 'Open update'}
                  </button>
                </section>
              ) : null}

              {headings.length > 0 ? (
                <>
                  <h3>Table of Contents</h3>
                  <nav>
                    {headings.map((heading) => (
                      <a
                        key={heading.id}
                        href={`#${heading.id}`}
                        className={`toc-link ${heading.level} ${activeHeading === heading.id ? 'active' : ''}`}
                        onClick={(e) => {
                          e.preventDefault();
                          document.getElementById(heading.id)?.scrollIntoView({ behavior: 'smooth' });
                        }}
                      >
                        {heading.text}
                      </a>
                    ))}
                  </nav>
                </>
              ) : null}
            </div>
          </aside>
        )}

        <article className="page-content detail-content-card content-rich-body">
          {/* Breadcrumbs */}
          <div className="breadcrumbs">
            <a href="#" onClick={(e) => { e.preventDefault(); onBack && onBack(); }}>Home</a>
            <span>/</span>
            {page.category && (
              <>
                <span>{page.category}</span>
                <span>/</span>
              </>
            )}
            <span className="current">{page.title}</span>
          </div>

          <div className="page-header">
            <h1>{page.title}</h1>
            {page.description && (
              <p className="page-description">{page.description}</p>
            )}

            {page.landingConfig ? (
              <div className="landing-urgency-widget">
                <div className="landing-urgency-copy">
                  <span className={`landing-urgency-badge ${page.landingConfig.statusType || 'live'}`}>
                    {page.landingConfig.statusLabel || 'Live update'}
                  </span>
                  <strong>{formatLandingStatus(page.landingConfig)}</strong>
                  {page.landingConfig.statusNote ? <p>{page.landingConfig.statusNote}</p> : null}
                </div>
                {page.landingConfig.primaryDate ? (
                  <div className="landing-urgency-date">
                    <span>Timeline</span>
                    <strong>{formatLandingDate(page.landingConfig.primaryDate)}</strong>
                  </div>
                ) : null}
                <button type="button" className="landing-urgency-action" onClick={handleLandingCta}>
                  {page.landingConfig.ctaLabel || 'Open update'}
                </button>
              </div>
            ) : null}

            <AdSlot placementKey="page_after_title" className="detail-ad-after-title" />

            <div className="page-meta">
              <div className="meta-item">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                  <line x1="16" y1="2" x2="16" y2="6" />
                  <line x1="8" y1="2" x2="8" y2="6" />
                  <line x1="3" y1="10" x2="21" y2="10" />
                </svg>
                <span>{new Date(page.publishedAt || page.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
              </div>
              
              <div className="meta-item">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
                <span>{calculateReadingTime(page.content)} min read</span>
              </div>
              
              {page.author && (
                <div className="meta-item">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                  <span>{page.author}</span>
                </div>
              )}
              
              {page.category && (
                <div className="meta-item category-badge">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z" />
                    <line x1="7" y1="7" x2="7.01" y2="7" />
                  </svg>
                  <span>{page.category}</span>
                </div>
              )}
            </div>
          </div>

          <div 
            ref={contentRef}
            className="page-body"
            dangerouslySetInnerHTML={{ __html: page.content }}
          />

          {page.tags && page.tags.length > 0 && (
            <div className="page-tags">
              <h3>Related Topics</h3>
              <div className="tags-list">
                {page.tags.map((tag, index) => (
                  <span key={index} className="tag">
                    <svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14">
                      <path d="M7 7h10v10H7z" opacity=".3"/>
                      <path d="M18 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 18H6V4h12v16z"/>
                    </svg>
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          {Array.isArray(page.landingConfig?.faqItems) && page.landingConfig.faqItems.length > 0 ? (
            <section className="landing-faq-section">
              <h2 className="page-related-title">Frequently Asked Questions</h2>
              <div className="landing-faq-list">
                {page.landingConfig.faqItems.map((item, index) => (
                  <details className="landing-faq-item" key={`${item.question}-${index}`}>
                    <summary>{item.question}</summary>
                    <p>{item.answer}</p>
                  </details>
                ))}
              </div>
            </section>
          ) : null}

          {relatedPages.length > 0 && (
            <section className="page-related-section">
              <h2 className="page-related-title">Related Pages</h2>
              <div className="page-related-grid">
                {relatedPages.map((item) => (
                  <article key={item.id || item.slug} className="page-related-card">
                    <span className="page-related-chip">{item.category || 'General'}</span>
                    <h3>{item.title}</h3>
                    {item.description ? <p>{item.description}</p> : null}
                    <button
                      type="button"
                      className="page-related-btn"
                      onClick={() => {
                        if (onOpenPage) {
                          onOpenPage(item.slug);
                        }
                      }}
                    >
                      Open Page -&gt;
                    </button>
                  </article>
                ))}
              </div>
            </section>
          )}

          {relatedPosts.length > 0 && (
            <section className="page-related-section">
              <h2 className="page-related-title">Related Posts</h2>
              <div className="page-related-grid">
                {relatedPosts.map((item) => (
                  <article key={item.id} className="page-related-card">
                    <span className="page-related-chip">{item.category || 'News'}</span>
                    <h3>{item.title}</h3>
                    {item.excerpt ? <p>{item.excerpt}</p> : null}
                    <button
                      type="button"
                      className="page-related-btn"
                      onClick={() => {
                        if (onOpenPost) {
                          onOpenPost(item.slug);
                        }
                      }}
                    >
                      Read Post -&gt;
                    </button>
                  </article>
                ))}
              </div>
            </section>
          )}

          {latestNews.length > 0 && (
            <section className="page-related-section">
              <h2 className="page-related-title">Latest News</h2>
              <div className="page-related-grid">
                {latestNews.map((item) => (
                  <article key={`latest-${item.id}`} className="page-related-card">
                    <span className="page-related-chip">{item.category || 'News'}</span>
                    <h3>{item.title}</h3>
                    {item.excerpt ? <p>{item.excerpt}</p> : null}
                    <button
                      type="button"
                      className="page-related-btn"
                      onClick={() => {
                        if (onOpenPost) {
                          onOpenPost(item.slug);
                        }
                      }}
                    >
                      View News -&gt;
                    </button>
                  </article>
                ))}
              </div>
            </section>
          )}
        </article>
      </div>

      {showScrollTop ? (
        <button className="scroll-to-top" onClick={scrollToTop} aria-label="Scroll to top">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M18 15l-6-6-6 6" />
          </svg>
        </button>
      ) : null}

      {/* Scroll to Top Button */}
      {showScrollTop && (
        <button className="scroll-to-top" onClick={scrollToTop} title="Scroll to top">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 19V5M5 12l7-7 7 7"/>
          </svg>
        </button>
      )}
    </div>
  );
};

export default Page;
