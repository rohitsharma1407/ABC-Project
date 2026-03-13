import { useEffect, useState } from "react";
import Header from "./components/Header/Header";
import Footer from "./components/Footer/Footer";
import MainContent from "./components/MainContent/MainContent";
import PostDetail from "./components/PostDetail/PostDetail";
import Page from "./components/Page/Page";
import AdSlot from "./components/common/AdSlot";
import { applyDefaultSeo } from "./utils/seo";
import { API_BASE_URL } from "./config/api";

function App() {
  const [searchQuery, setSearchQuery] = useState("");
  const [currentView, setCurrentView] = useState("home"); // "home", "post-detail", "page"
  const [selectedPostSlug, setSelectedPostSlug] = useState(null);
  const [selectedPageSlug, setSelectedPageSlug] = useState(null);
  const [siteSettings, setSiteSettings] = useState({
    seo: {
      defaultTitle: "NEXTO - Exam Preparation & Education News",
      defaultDescription:
        "NEXTO - Your ultimate destination for exam preparation. Master JEE, NEET, UPSC, and Government Job exams.",
    },
  });

  useEffect(() => {
    function applyRouteFromLocation() {
      const pathname = window.location.pathname || "/";
      const trimmed = pathname.replace(/^\/+|\/+$/g, "");

      if (!trimmed) {
        setCurrentView("home");
        setSelectedPostSlug(null);
        setSelectedPageSlug(null);
        return;
      }

      if (trimmed.startsWith("news/")) {
        const postSlug = trimmed.slice("news/".length);
        if (postSlug) {
          setSelectedPostSlug(postSlug);
          setSelectedPageSlug(null);
          setCurrentView("post-detail");
          return;
        }
      }

      // Any other pathname is treated as a page slug.
      setSelectedPageSlug(trimmed);
      setSelectedPostSlug(null);
      setCurrentView("page");
    }

    applyRouteFromLocation();
    window.addEventListener("popstate", applyRouteFromLocation);

    return () => {
      window.removeEventListener("popstate", applyRouteFromLocation);
    };
  }, []);

  useEffect(() => {
    async function loadSiteSettings() {
      try {
        const response = await fetch(`${API_BASE_URL}/site-settings`);
        const contentType = response.headers.get("content-type") || "";
        if (!contentType.includes("application/json")) {
          return;
        }

        const result = await response.json();
        if (!response.ok || !result.success || !result.data) {
          return;
        }

        setSiteSettings((prev) => ({
          ...prev,
          ...result.data,
          seo: {
            ...(prev.seo || {}),
            ...(result.data.seo || {}),
          },
        }));
      } catch (_error) {
        // Keep local defaults when API is unavailable.
      }
    }

    loadSiteSettings();
  }, []);

  useEffect(() => {
    if (currentView === "home") {
      applyDefaultSeo({
        title: siteSettings?.seo?.defaultTitle,
        description: siteSettings?.seo?.defaultDescription,
      });
    }
  }, [currentView, siteSettings]);

  function handleSearchSubmit() {
    // Search input is currently kept for header UX actions.
  }

  function handleOpenPost(postSlug) {
    console.log("📖 handleOpenPost called with:", postSlug);
    const normalizedSlug = String(postSlug || "").replace(/^\/+|\/+$/g, "");
    if (!normalizedSlug) {
      console.log("❌ Empty slug, returning");
      return;
    }

    console.log("✅ Setting postSlug to:", normalizedSlug);
    setSelectedPostSlug(normalizedSlug);
    setSelectedPageSlug(null);
    setCurrentView("post-detail");
    window.history.pushState({}, "", `/news/${normalizedSlug}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleOpenPage(slug) {
    const normalizedSlug = String(slug || "").replace(/^\/+|\/+$/g, "");
    if (!normalizedSlug) {
      return;
    }

    setSelectedPostSlug(null);
    setSelectedPageSlug(normalizedSlug);
    setCurrentView("page");
    window.history.pushState({}, "", `/${normalizedSlug}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleBackToHome() {
    setCurrentView("home");
    setSelectedPostSlug(null);
    setSelectedPageSlug(null);
    window.history.pushState({}, "", "/");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="page">
      <Header 
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchSubmit={handleSearchSubmit}
        onOpenPost={handleOpenPost}
        onOpenPage={handleOpenPage}
        onBackToHome={handleBackToHome}
      />

      {currentView === "home" ? (
        <MainContent 
          searchQuery={searchQuery} 
          onOpenPost={handleOpenPost}
          onOpenPage={handleOpenPage}
        />
      ) : currentView === "post-detail" ? (
        <PostDetail 
          postSlug={selectedPostSlug} 
          onBack={handleBackToHome}
          onOpenPost={handleOpenPost}
          onOpenPage={handleOpenPage}
        />
      ) : currentView === "page" ? (
        <Page
          {...{ slug: selectedPageSlug }}
          onBack={handleBackToHome}
          onOpenPost={handleOpenPost}
          onOpenPage={handleOpenPage}
        />
      ) : null}

      <AdSlot placementKey="global_footer_top" className="layout-ad-footer-top" />
      <Footer
        onOpenPage={handleOpenPage}
        onOpenPost={handleOpenPost}
        onBackToHome={handleBackToHome}
      />
    </div>
  );
}

export default App;
