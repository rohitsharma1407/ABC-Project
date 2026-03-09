import { useEffect, useState } from "react";
import { NAV_ITEMS } from "../../constants/navData";
import "./Header.css";

const API_BASE = "http://localhost:5000";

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

function Header({ searchQuery, onSearchChange, onSearchSubmit, onOpenPage, onBackToHome }) {
  const [isMenuOpen, setIsMenuOpen] = useState(() =>
    window.matchMedia("(min-width: 841px)").matches
  );
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [expandedMenu, setExpandedMenu] = useState("");
  const [isScrolled, setIsScrolled] = useState(false);
  const [activePage, setActivePage] = useState("/");
  const [navItems, setNavItems] = useState(NAV_ITEMS);
  const [branding, setBranding] = useState({ logoUrl: "/img/logo.png", logoAlt: "NEXTO logo" });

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
        const response = await fetch(`${API_BASE}/api/navigation`);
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

  function handleSubmenuToggle(label) {
    setExpandedMenu((prev) => (prev === label ? "" : label));
  }

  function handleNavClick(path, event) {
    event.preventDefault();

    setActivePage(path);

    const slug = toPageSlug(path);

    if (onOpenPage && slug) {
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

  return (
    <header className={`site-header ${isScrolled ? "scrolled" : ""}`}>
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
          <img src={branding.logoUrl} alt={branding.logoAlt} className="brand-logo" />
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
    </header>
  );
}

export default Header;
