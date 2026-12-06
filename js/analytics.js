/* Google Analytics do site. Configuração central; não altera a interface. */
(() => {
  'use strict';

  const measurementId = 'G-C85JWRGKH5';
  const productionHosts = ['rogerioduarte.org', 'www.rogerioduarte.org'];
  if (!productionHosts.includes(window.location.hostname) ||
      window.location.protocol !== 'https:' || window.__rdAnalyticsInitialized) return;

  window.__rdAnalyticsInitialized = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('config', measurementId);

  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId;
  (document.head || document.documentElement).appendChild(script);
})();
