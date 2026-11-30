/** Change once before each upload to refresh first-party assets. */
const ASSET_VERSION = '2026.11.29.1';
const GOOGLE_ANALYTICS_ID = 'G-0P8BPLH56Y';

const stylesheet = document.createElement('link');
stylesheet.rel = 'stylesheet';
stylesheet.href = `styles.css?v=${encodeURIComponent(ASSET_VERSION)}`;
document.head.appendChild(stylesheet);