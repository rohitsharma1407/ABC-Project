import { useEffect, useMemo, useState } from 'react';
import './AdSlot.css';
import { API_BASE_URL } from '../../config/api';


let adsConfigCache = null;
let adsConfigPromise = null;
let loadedScriptClient = '';
let autoAdsInitializedForClient = '';

async function fetchAdsConfig() {
  if (adsConfigCache) {
    return adsConfigCache;
  }

  if (!adsConfigPromise) {
    adsConfigPromise = fetch(`${API_BASE_URL}/ads`)
      .then((response) => response.json())
      .then((result) => {
        adsConfigCache = result?.success ? result.data : null;
        return adsConfigCache;
      })
      .catch(() => null)
      .finally(() => {
        adsConfigPromise = null;
      });
  }

  return adsConfigPromise;
}

function ensureAdSenseScript(clientId) {
  const safeClientId = String(clientId || '').trim();
  if (!safeClientId || loadedScriptClient === safeClientId) {
    return;
  }

  const existing = document.querySelector(`script[data-adsbygoogle-client="${safeClientId}"]`);
  if (existing) {
    loadedScriptClient = safeClientId;
    return;
  }

  const script = document.createElement('script');
  script.async = true;
  script.crossOrigin = 'anonymous';
  script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(safeClientId)}`;
  script.setAttribute('data-adsbygoogle-client', safeClientId);
  document.head.appendChild(script);
  loadedScriptClient = safeClientId;
}

function AdSlot({ placementKey, className = '' }) {
  const [adsConfig, setAdsConfig] = useState(null);

  useEffect(() => {
    let active = true;

    fetchAdsConfig().then((config) => {
      if (active) {
        setAdsConfig(config);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  const placement = useMemo(() => {
    if (!adsConfig || !Array.isArray(adsConfig.placements)) {
      return null;
    }

    return adsConfig.placements.find((item) => item.key === placementKey) || null;
  }, [adsConfig, placementKey]);

  useEffect(() => {
    const clientId = String(adsConfig?.adsenseClientId || '').trim();
    if (!adsConfig?.adsenseEnabled || !clientId) {
      return;
    }

    ensureAdSenseScript(clientId);

    if (adsConfig.autoAdsEnabled && autoAdsInitializedForClient !== clientId) {
      try {
        (window.adsbygoogle = window.adsbygoogle || []).push({
          google_ad_client: clientId,
          enable_page_level_ads: true,
        });
        autoAdsInitializedForClient = clientId;
      } catch (_error) {
        // Ignore duplicate initialization errors.
      }
    }

    if (!placement?.enabled || !placement?.slotId) {
      return;
    }

    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch (_error) {
      // Ignore duplicate push errors from rerenders.
    }
  }, [adsConfig, placement]);

  const safeClientId = String(adsConfig?.adsenseClientId || '').trim();
  if (!adsConfig?.adsenseEnabled || !safeClientId || !placement?.enabled || !placement?.slotId) {
    return null;
  }

  return (
    <div className={`ad-slot-shell ${className}`.trim()}>
      <ins
        className="adsbygoogle"
        style={{ display: 'block' }}
        data-ad-client={safeClientId}
        data-ad-slot={placement.slotId}
        data-ad-format={placement.format || 'auto'}
        data-full-width-responsive={placement.fullWidthResponsive !== false ? 'true' : 'false'}
      />
    </div>
  );
}

export default AdSlot;
