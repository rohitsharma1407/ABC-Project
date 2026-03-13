import { useEffect, useState } from "react";
import { NAV_ITEMS } from "../../constants/navData";
import "./Header.css";
import { API_BASE_URL } from "../../config/api";

const TICKER_REFRESH_INTERVAL_MS = 30000;
const HEADER_THEME_STORAGE_KEY = "nexto-header-theme";

function normalizeBreakingItems(items) {
  if (!Array.isArray(items)) {
    return [];
  }

  const urgentPattern = /\b(breaking|urgent|alert|just in|live)\b/i;

  const normalized = items
    .map((item) => ({
      id: item?.id,
      title: String(item?.title || "").trim(),
      slug: String(item?.slug || "").trim(),
      excerpt: String(item?.excerpt || "").trim(),
      tags: Array.isArray(item?.tags) ? item.tags.map((tag) => String(tag || "").trim()) : [],
      category: String(item?.category || "").trim(),
    }))
    .filter((item) => item.title && item.slug);

  const prioritized = normalized.filter((item) => {
    const searchText = [item.title, item.excerpt, item.category, item.tags.join(" ")].join(" ");
    return urgentPattern.test(searchText);
  });

  const source = prioritized.length > 0 ? prioritized : normalized;
  return source.slice(0, 10);
}


function normalizeNavItems(items) {
  if (!Array.isArray(items)) {
    return [];
  }

  return items
    .map((item) => ({
      label: String(item?.label || "").trim(),
      path: String(item?.path || "").trim() || "#",
      icon: String(item?.icon || "").trim(),
      subpages: Array.isArray(item?.subpages)
        ? item.subpages
            .map((subpage) => ({
              label: String(subpage?.label || "").trim(),
              path: String(subpage?.path || "").trim() || "#",
            }))
            .filter((subpage) => subpage.label)
        : [],
    }))
    .filter((item) => item.label);
}

function toPageSlug(path) {
  const raw = String(path || "").trim();

  if (!raw || raw === "#" || raw === "/") {
    return "";
  }

  const withoutQuery = raw.split("?")[0].split("#")[0];
  const withoutOrigin = withoutQuery.replace(/^https?:\/\/[^/]+/i, "");
  const normalized = withoutOrigin.replace(/^\/+/, "").replace(/\/+$/, "");

  return normalized;
}

function Header({ searchQuery, onSearchChange, onSearchSubmit, onOpenPost, onOpenPage, onBackToHome }) {
  const [isMenuOpen, setIsMenuOpen] = useState(() =>
    window.matchMedia("(min-width: 841px)").matches
  );
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [expandedMenu, setExpandedMenu] = useState("");
  const [isScrolled, setIsScrolled] = useState(false);
  const [activePage, setActivePage] = useState("/");
  const [navItems, setNavItems] = useState(NAV_ITEMS);
  const [branding, setBranding] = useState({ logoUrl: "/img/logo.png", logoAlt: "NEXTO logo" });
  const [breakingItems, setBreakingItems] = useState([]);
  const [isDarkMode, setIsDarkMode] = useState(() => {
    try {
      return window.localStorage.getItem(HEADER_THEME_STORAGE_KEY) === "dark";
    } catch (_error) {
      return false;
    }
  });

  // Handle responsive menu on desktop/mobile switch
  useEffect(() => {
    const mediaQuery = window.matchMedia("(min-width: 841px)");

    function handleDesktopSwitch(event) {
      if (event.matches) {
        setIsMenuOpen(true);
        setIsSearchOpen(false);
        setExpandedMenu("");
      } else {
        setIsMenuOpen(false);
      }
    }

    mediaQuery.addEventListener("change", handleDesktopSwitch);
    return () => {
      mediaQuery.removeEventListener("change", handleDesktopSwitch);
    };
  }, []);

  // Handle scroll effect
  useEffect(() => {
    function handleScroll() {
      setIsScrolled(window.scrollY > 20);
    }

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  // Load navigation from backend so admin updates reflect on frontend.
  useEffect(() => {
    async function loadNavigation() {
      try {
        const response = await fetch(`${API_BASE_URL}/navigation`);
        const contentType = response.headers.get("content-type") || "";
        if (!contentType.includes("application/json")) {
          return;
        }

        const result = await response.json();
        if (!response.ok || !result.success) {
          return;
        }

        const normalized = normalizeNavItems(result.data);
        if (normalized.length > 0) {
          setNavItems(normalized);
        }

        if (result.branding) {
          setBranding({
            logoUrl: String(result.branding.logoUrl || "/img/logo.png"),
            logoAlt: String(result.branding.logoAlt || "NEXTO logo")
          });
        }
      } catch (_error) {
        // Keep static fallback navigation when API is unavailable.
      }
    }

    loadNavigation();
  }, []);

  // Load top breaking ticker items and keep them updated in near real-time.
  useEffect(() => {
    async function loadBreakingNews() {
      try {
        const response = await fetch(`${API_BASE_URL}/news?status=published&limit=12`);
        const contentType = response.headers.get("content-type") || "";
        if (!contentType.includes("application/json")) {
          return;
        }

        const result = await response.json();
        if (!response.ok || !result.success) {
          return;
        }

        setBreakingItems(normalizeBreakingItems(result.data));
      } catch (_error) {
        // Keep existing ticker items when API call fails.
      }
    }

    loadBreakingNews();

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        loadBreakingNews();
      }
    }, TICKER_REFRESH_INTERVAL_MS);

    return () => {
      window.clearInterval(intervalId);
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(HEADER_THEME_STORAGE_KEY, isDarkMode ? "dark" : "light");
    } catch (_error) {
      // Ignore storage write errors.
    }

    document.body.classList.toggle("theme-dark", isDarkMode);

    return () => {
      document.body.classList.remove("theme-dark");
    };
  }, [isDarkMode]);

  function handleSubmenuToggle(label) {
    setExpandedMenu((prev) => (prev === label ? "" : label));
  }

  function handleNavClick(path, event) {
    event.preventDefault();

    setActivePage(path);

    const slug = toPageSlug(path);

    if (!slug) {
      if (onBackToHome) {
        onBackToHome();
      }
    } else if (slug.startsWith("news/")) {
      const postSlug = slug.slice("news/".length).trim();
      if (postSlug && onOpenPost) {
        onOpenPost(postSlug);
      }
    } else if (onOpenPage) {
      onOpenPage(slug);
    }

    // Close submenus when navigating to any page
    setExpandedMenu("");

    // Close mobile menu after clicking
    if (window.innerWidth <= 768) {
      setIsMenuOpen(false);
    }
  }

  function handleSearchKeyDown(event) {
    if (event.key === "Enter") {
      onSearchSubmit();
    }
  }

  function handleBreakingClick(slug, event) {
    event.preventDefault();
    if (onOpenPost && slug) {
      onOpenPost(slug);
    }
  }

  function handleThemeToggle() {
    setIsDarkMode((prev) => !prev);
  }

  return (
    <header className={`site-header ${isScrolled ? "scrolled" : ""} ${isDarkMode ? "dark-mode" : ""}`}>
      <div className="header-top">
        {/* Menu Toggle Button (Mobile) */}
        <button
          type="button"
          className={`icon-btn menu-toggle ${isMenuOpen ? "active" : ""}`}
          onClick={() => setIsMenuOpen((prev) => !prev)}
          aria-label="Toggle menu"
          aria-expanded={isMenuOpen}
          aria-controls="main-nav"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <line x1="4" y1="7" x2="20" y2="7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <line x1="4" y1="12" x2="20" y2="12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <line x1="4" y1="17" x2="20" y2="17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>

        {/* Brand Logo */}
        <a 
          href="#" 
          className="brand" 
          aria-label="NEXTO home"
          onClick={(e) => {
            e.preventDefault();
            if (onBackToHome) {
              onBackToHome();
            }
          }}
        >
          <img
            src={branding.logoUrl}
            alt={branding.logoAlt}
            className="brand-logo"
            width="85"
            height="85"
            decoding="async"
            loading="eager"
            fetchPriority="high"
          />
        </a>

        {/* Header Tools (Search & Ask) */}
        <div className="header-tools">
          {/* Search Bar */}
          <div className={`search-wrap ${isSearchOpen ? "open" : ""}`}>
            <input
              type="search"
              placeholder="Search news, exams, updates..."
              value={searchQuery}
              onChange={(event) => onSearchChange(event.target.value)}
              onKeyDown={handleSearchKeyDown}
              aria-label="Search"
            />
            <button
              type="button"
              className="icon-btn search-submit"
              onClick={onSearchSubmit}
              aria-label="Run search"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" />
                <line x1="16.5" y1="16.5" x2="21" y2="21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>
          </div>

          {/* Search Toggle (Mobile) */}
          <button
            type="button"
            className={`icon-btn search-toggle ${isSearchOpen ? "active" : ""}`}
            onClick={() => setIsSearchOpen((prev) => !prev)}
            aria-label="Toggle search"
            aria-expanded={isSearchOpen}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" />
              <line x1="16.5" y1="16.5" x2="21" y2="21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>

          <button
            type="button"
            className={`icon-btn theme-toggle ${isDarkMode ? "active" : ""}`}
            onClick={handleThemeToggle}
            aria-label={isDarkMode ? "Switch to light header" : "Switch to dark header"}
            aria-pressed={isDarkMode}
            title={isDarkMode ? "Light header" : "Dark header"}
          >
            {isDarkMode ? (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="2" />
                <line x1="12" y1="2" x2="12" y2="5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                <line x1="12" y1="19" x2="12" y2="22" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                <line x1="2" y1="12" x2="5" y2="12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                <line x1="19" y1="12" x2="22" y2="12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                <line x1="4.9" y1="4.9" x2="7" y2="7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                <line x1="17" y1="17" x2="19.1" y2="19.1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                <line x1="17" y1="7" x2="19.1" y2="4.9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                <line x1="4.9" y1="19.1" x2="7" y2="17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 1 0 9.8 9.8Z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </button>

          {/* Ask Button */}
          <a
            href="#"
            className="icon-btn ask-toggle"
            aria-label="Ask"
            title="Ask"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 3.5c-4.97 0-9 3.47-9 7.75 0 2.72 1.63 5.1 4.08 6.49L6.2 21l3.39-1.88c.78.14 1.58.22 2.41.22 4.97 0 9-3.47 9-7.75s-4.03-7.75-9-7.75Z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
              <circle cx="8.5" cy="11.4" r="1" fill="currentColor" />
              <circle cx="12" cy="11.4" r="1" fill="currentColor" />
              <circle cx="15.5" cy="11.4" r="1" fill="currentColor" />
            </svg>
          </a>
        </div>
      </div>

      {/* Navigation Menu */}
      <nav id="main-nav" className={`site-nav ${isMenuOpen ? "open" : ""}`} aria-label="Main navigation">
        <ul>
          {navItems.map((item) => (
            <li
              key={`${item.label}-${item.path}`}
              className={`nav-item ${item.subpages.length > 0 ? "has-submenu" : ""} ${
                activePage === item.path ? "active" : ""
              }`}
            >
              <div className="nav-link-row">
                <a
                  href={item.path}
                  onClick={(e) => {
                    handleNavClick(item.path, e);
                  }}
                  className={activePage === item.path ? "active" : ""}
                >
                  <span className="nav-icon">{item.icon}</span>
                  <span className="nav-label">{item.label}</span>
                </a>
                {item.subpages.length > 0 ? (
                  <button
                    type="button"
                    className={`submenu-toggle ${expandedMenu === item.label ? "active" : ""}`}
                    onClick={() => handleSubmenuToggle(item.label)}
                    aria-label={`Toggle ${item.label} subpages`}
                    aria-expanded={expandedMenu === item.label}
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <polyline
                        points="7,10 12,15 17,10"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>
                ) : null}
              </div>
              {item.subpages.length > 0 ? (
                <ul className={`submenu ${expandedMenu === item.label ? "open" : ""}`}>
                  {item.subpages.map((subpage) => (
                    <li key={`${subpage.label}-${subpage.path}`}>
                      <a
                        href={subpage.path}
                        onClick={(e) => handleNavClick(subpage.path, e)}
                        className={activePage === subpage.path ? "active" : ""}
                      >
                        {subpage.label}
                      </a>
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          ))}
        </ul>
      </nav>

      <div className="breaking-ticker" aria-live="polite" aria-label="Live breaking news updates">
        <div className="breaking-label">Breaking</div>
        <div className="breaking-track-wrap">
          {breakingItems.length > 0 ? (
            <div className="breaking-track">
              {[...breakingItems, ...breakingItems].map((item, index) => (
                <a
                  key={`${item.id || item.slug}-${index}`}
                  href={`/news/${item.slug}`}
                  className="breaking-item"
                  onClick={(event) => handleBreakingClick(item.slug, event)}
                >
                  <span className="breaking-dot" aria-hidden="true" />
                  <span>{item.title}</span>
                </a>
              ))}
            </div>
          ) : (
            <p className="breaking-empty">No breaking updates right now</p>
          )}
        </div>
      </div>
    </header>
  );
}

export default Header;
