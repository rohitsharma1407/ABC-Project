import { useEffect, useState } from "react";
import { siteSettingsAPI } from "../services/api";
import { showSuccessToast } from "../utils/toast";
import "./SettingsManager.css";

const DEFAULT_SETTINGS = {
  siteName: "NEXTO",
  footerTagline:
    "Your ultimate destination for exam preparation. Master JEE, NEET, UPSC, and Government Job exams with expert guidance and comprehensive resources.",
  newsletterEnabled: true,
  newsletterTitle: "Stay Updated",
  newsletterPlaceholder: "Enter your email",
  newsletterButtonText: "Subscribe",
  seo: {
    defaultTitle: "NEXTO - Exam Preparation & Education News",
    defaultDescription:
      "NEXTO - Your ultimate destination for exam preparation. Master JEE, NEET, UPSC, and Government Job exams.",
  },
};

function SettingsManager() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);

  async function loadSettings() {
    setLoading(true);
    setError("");

    try {
      const response = await siteSettingsAPI.getSettings();
      if (response.success && response.data) {
        setSettings({
          ...DEFAULT_SETTINGS,
          ...response.data,
          seo: {
            ...DEFAULT_SETTINGS.seo,
            ...(response.data.seo || {}),
          },
        });
      }
    } catch (apiError) {
      setError(apiError.message || "Failed to load site settings");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSettings();
  }, []);

  function updateField(field, value) {
    setSettings((prev) => ({ ...prev, [field]: value }));
  }

  function updateSeoField(field, value) {
    setSettings((prev) => ({
      ...prev,
      seo: {
        ...(prev.seo || {}),
        [field]: value,
      },
    }));
  }

  async function handleSave(event) {
    event.preventDefault();
    setSaving(true);
    setError("");

    try {
      const response = await siteSettingsAPI.updateSettings(settings);
      if (response.success && response.data) {
        setSettings({
          ...DEFAULT_SETTINGS,
          ...response.data,
          seo: {
            ...DEFAULT_SETTINGS.seo,
            ...(response.data.seo || {}),
          },
        });
      }
      showSuccessToast("Site settings saved.");
    } catch (apiError) {
      setError(apiError.message || "Failed to save site settings");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="settings-manager">
      <div className="settings-manager-head">
        <div>
          <h2>Frontend Control Center</h2>
          <p>Change branding, footer content, newsletter copy and default SEO from admin.</p>
        </div>
        <button type="button" className="refresh-btn" onClick={loadSettings} disabled={loading || saving}>
          Refresh
        </button>
      </div>

      {loading ? <p className="settings-loading">Loading settings...</p> : null}
      {error ? <p className="settings-error">{error}</p> : null}

      {!loading ? (
        <form className="settings-form" onSubmit={handleSave}>
          <div className="settings-card">
            <h3>Branding</h3>
            <label>
              Site Name
              <input
                value={settings.siteName || ""}
                onChange={(event) => updateField("siteName", event.target.value)}
                placeholder="NEXTO"
                required
              />
            </label>
          </div>

          <div className="settings-card">
            <h3>Footer Content</h3>
            <label>
              Footer Tagline
              <textarea
                rows={4}
                value={settings.footerTagline || ""}
                onChange={(event) => updateField("footerTagline", event.target.value)}
                placeholder="Footer intro text"
                required
              />
            </label>
          </div>

          <div className="settings-card">
            <h3>Newsletter</h3>
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={Boolean(settings.newsletterEnabled)}
                onChange={(event) => updateField("newsletterEnabled", event.target.checked)}
              />
              Enable newsletter block in footer
            </label>
            <div className="settings-grid">
              <label>
                Newsletter Title
                <input
                  value={settings.newsletterTitle || ""}
                  onChange={(event) => updateField("newsletterTitle", event.target.value)}
                  placeholder="Stay Updated"
                  required
                />
              </label>
              <label>
                Email Placeholder
                <input
                  value={settings.newsletterPlaceholder || ""}
                  onChange={(event) => updateField("newsletterPlaceholder", event.target.value)}
                  placeholder="Enter your email"
                  required
                />
              </label>
              <label>
                Button Text
                <input
                  value={settings.newsletterButtonText || ""}
                  onChange={(event) => updateField("newsletterButtonText", event.target.value)}
                  placeholder="Subscribe"
                  required
                />
              </label>
            </div>
          </div>

          <div className="settings-card">
            <h3>Default SEO</h3>
            <label>
              Homepage Title
              <input
                value={settings.seo?.defaultTitle || ""}
                onChange={(event) => updateSeoField("defaultTitle", event.target.value)}
                placeholder="NEXTO - Exam Preparation & Education News"
                required
              />
            </label>
            <label>
              Homepage Description
              <textarea
                rows={3}
                value={settings.seo?.defaultDescription || ""}
                onChange={(event) => updateSeoField("defaultDescription", event.target.value)}
                placeholder="Default meta description"
                required
              />
            </label>
          </div>

          <div className="settings-actions">
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? "Saving..." : "Save All Settings"}
            </button>
          </div>
        </form>
      ) : null}
    </section>
  );
}

export default SettingsManager;
