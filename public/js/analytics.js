/* ============================================================
   ANALYTICS — Google Analytics 4 + Search Console
   Replace 'G-SOLARKITS2026' with your real measurement ID.
   Leave GSC_ID as "" until you add the verification meta tag
   in your HTML <head> section.
   ============================================================ */

(function () {
  'use strict';

  /* ---- GA4 ---- */
  var GA_ID = '';

  if (GA_ID) {
    var tag = document.createElement('script');
    tag.async = true;
    tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA_ID);
    document.head.appendChild(tag);

    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GA_ID, {
      anonymize_ip: true,
      transport_type: 'beacon'
    });
  }

  /* ---- Event tracking for key actions ---- */
  var track = function (event, data) {
    if (window.gtag) {
      window.gtag('event', event, data || {});
    }
  };

  /* Quote list additions */
  var btns = document.querySelectorAll('[data-quote-add]');
  btns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      track('add_to_quote_list', {
        item_id: btn.getAttribute('data-id'),
        item_name: btn.getAttribute('data-name'),
        price: parseFloat(btn.getAttribute('data-price'))
      });
    });
  });

  /* Contact form submissions */
  var forms = document.querySelectorAll('form[id]');
  forms.forEach(function (form) {
    form.addEventListener('submit', function () {
      track('form_submit', { form_name: form.id });
    });
  });

  /* Kit page CTAs */
  var ctas = document.querySelectorAll('.cta-section .btn');
  ctas.forEach(function (cta) {
    cta.addEventListener('click', function () {
      track('cta_click', {
        cta_text: cta.textContent.trim(),
        page_location: window.location.pathname
      });
    });
  });

})();
