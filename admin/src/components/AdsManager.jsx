import { useEffect, useMemo, useState } from 'react';
import { adsAPI } from '../services/api';
import { showErrorToast, showSuccessToast } from '../utils/toast';
import './AdsManager.css';

const DEFAULT_ADS_SETTINGS = {
  adsenseEnabled: false,
  adsenseClientId: '',
  autoAdsEnabled: false,
  placements: [],
};

function AdsManager() {
  const [settings, setSettings] = useState(DEFAULT_ADS_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function loadSettings() {
    setLoading(true);
    setError('');

    try {
      const response = await adsAPI.getSettings();
      if (response.success) {
        setSettings({
          ...DEFAULT_ADS_SETTINGS,
          ...response.data,
          placements: Array.isArray(response.data?.placements) ? response.data.placements : [],
        });
      }
    } catch (apiError) {
      setError(apiError.message || 'Failed to load ads settings');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSettings();
  }, []);

  const enabledPlacements = useMemo(
    () => settings.placements.filter((item) => item.enabled).length,
    [settings.placements],
  );

  function updatePlacement(index, field, value) {
    setSettings((prev) => {
      const nextPlacements = [...prev.placements];
      nextPlacements[index] = {
        ...nextPlacements[index],
        [field]: value,
      };

      return {
        ...prev,
        placements: nextPlacements,
      };
    });
  }

  async function handleSave(event) {
    event.preventDefault();

    if (settings.adsenseEnabled && !String(settings.adsenseClientId || '').trim()) {
      showErrorToast('Enter an AdSense Client ID before enabling ads.');
      return;
    }

    setSaving(true);

    try {
      const payload = {
        ...settings,
        adsenseClientId: String(settings.adsenseClientId || '').trim(),
      };

      const response = await adsAPI.updateSettings(payload);
      if (response.success) {
        showSuccessToast('Ads settings saved.');
        setSettings((prev) => ({
          ...prev,
          ...response.data,
          placements: Array.isArray(response.data?.placements) ? response.data.placements : prev.placements,
        }));
      }
    } catch (apiError) {
      showErrorToast(apiError.message || 'Could not save ads settings.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="ads-manager">
      <div className="ads-head">
        <div>
          <h2>Google Ads Manager</h2>
          <p>Control AdSense, Auto Ads and placement-level ad slots from admin panel.</p>
        </div>
        <button type="button" className="refresh-btn" onClick={loadSettings}>
          Refresh
        </button>
      </div>

      <div className="ads-stats-grid">
        <article className="ads-stat-card">
          <strong>{settings.placements.length}</strong>
          <span>Total Placements</span>
        </article>
        <article className="ads-stat-card">
          <strong>{enabledPlacements}</strong>
          <span>Enabled Placements</span>
        </article>
        <article className="ads-stat-card">
          <strong>{settings.adsenseEnabled ? 'ON' : 'OFF'}</strong>
          <span>AdSense Global</span>
        </article>
      </div>

      {loading ? <p className="ads-loading">Loading ads settings...</p> : null}
      {error ? <p className="ads-error">{error}</p> : null}

      {!loading ? (
        <form className="ads-form" onSubmit={handleSave}>
          <h3>Global Configuration</h3>

          <div className="ads-global-grid">
            <label>
              AdSense Client ID
              <input
                value={settings.adsenseClientId}
                onChange={(e) => setSettings((prev) => ({ ...prev, adsenseClientId: e.target.value }))}
                placeholder="ca-pub-xxxxxxxxxxxxxxxx"
              />
            </label>
          </div>

          <div className="ads-toggle-row">
            <label className="toggle-item">
              <input
                type="checkbox"
                checked={settings.adsenseEnabled}
                onChange={(e) => setSettings((prev) => ({ ...prev, adsenseEnabled: e.target.checked }))}
              />
              <span>Enable Google AdSense</span>
            </label>

            <label className="toggle-item">
              <input
                type="checkbox"
                checked={settings.autoAdsEnabled}
                onChange={(e) => setSettings((prev) => ({ ...prev, autoAdsEnabled: e.target.checked }))}
              />
              <span>Enable Auto Ads</span>
            </label>
          </div>

          <h3>Ad Placements</h3>
          <div className="placements-grid">
            {settings.placements.map((placement, index) => (
              <article className="placement-card" key={placement.key || index}>
                <div className="placement-top">
                  <div>
                    <h4>{placement.label || placement.key}</h4>
                    <p className="placement-key">{placement.key}</p>
                  </div>
                  <label className="toggle-item">
                    <input
                      type="checkbox"
                      checked={Boolean(placement.enabled)}
                      onChange={(e) => updatePlacement(index, 'enabled', e.target.checked)}
                    />
                    <span>Enable</span>
                  </label>
                </div>

                <div className="placement-fields">
                  <label>
                    Slot ID
                    <input
                      value={placement.slotId || ''}
                      onChange={(e) => updatePlacement(index, 'slotId', e.target.value)}
                      placeholder="1234567890"
                    />
                  </label>

                  <label>
                    Format
                    <select
                      value={placement.format || 'auto'}
                      onChange={(e) => updatePlacement(index, 'format', e.target.value)}
                    >
                      <option value="auto">Auto</option>
                      <option value="horizontal">Horizontal</option>
                      <option value="vertical">Vertical</option>
                      <option value="rectangle">Rectangle</option>
                    </select>
                  </label>

                  <label className="toggle-item">
                    <input
                      type="checkbox"
                      checked={placement.fullWidthResponsive !== false}
                      onChange={(e) => updatePlacement(index, 'fullWidthResponsive', e.target.checked)}
                    />
                    <span>Full Width Responsive</span>
                  </label>
                </div>
              </article>
            ))}
          </div>

          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? 'Saving...' : 'Save Ads Settings'}
          </button>
        </form>
      ) : null}
    </section>
  );
}

export default AdsManager;
