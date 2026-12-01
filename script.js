// Site-wide behavior for Edwin Arevalo portfolio pages.
// Sections: navigation · scroll reveal · catalog filters · legacy modal ·
// product data · featured grid · catalog cards · detail-page gallery

// Respect the visitor's browser-specific analytics preference before loading GA4.
const ANALYTICS_PREFERENCE_KEY = 'analytics-preference';
const hasAnalyticsId = /^G-[A-Z0-9]+$/.test(GOOGLE_ANALYTICS_ID);
const googleAnalyticsConfig = {
  allow_google_signals: false,
  allow_ad_personalization_signals: false
};
const readAnalyticsPreference = () => {
  try {
    return localStorage.getItem(ANALYTICS_PREFERENCE_KEY) === 'off';
  } catch {
    return false;
  }
};
let analyticsDisabled = readAnalyticsPreference();

const clearAnalyticsCookies = () => {
  const cookieNames = document.cookie.split(';').map((cookie) => cookie.trim().split('=')[0]);
  const analyticsCookies = cookieNames.filter((name) => name === '_ga' || name.startsWith('_ga_'));
  const hostParts = window.location.hostname.split('.');
  const domains = [''];
  for (let index = 0; index < hostParts.length - 1; index += 1) {
    domains.push(`; domain=.${hostParts.slice(index).join('.')}`);
  }
  analyticsCookies.forEach((name) => {
    domains.forEach((domain) => {
      document.cookie = `${name}=; Max-Age=0; path=/; SameSite=Lax${domain}`;
    });
  });
};

const loadGoogleAnalytics = () => {
  if (!hasAnalyticsId || analyticsDisabled) return;
  window[`ga-disable-${GOOGLE_ANALYTICS_ID}`] = false;
  const existingTag = document.querySelector(`script[src*="googletagmanager.com/gtag/js?id=${GOOGLE_ANALYTICS_ID}"]`);
  if (existingTag) {
    window.gtag?.('config', GOOGLE_ANALYTICS_ID, googleAnalyticsConfig);
    return;
  }
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('config', GOOGLE_ANALYTICS_ID, googleAnalyticsConfig);
  const analyticsScript = document.createElement('script');
  analyticsScript.async = true;
  analyticsScript.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GOOGLE_ANALYTICS_ID)}`;
  document.head.appendChild(analyticsScript);
};

const trackAnalyticsEvent = (eventName, eventParameters = {}) => {
  if (!hasAnalyticsId || analyticsDisabled || typeof window.gtag !== 'function') return;
  window.gtag('event', eventName, eventParameters);
};

if (hasAnalyticsId) {
  window[`ga-disable-${GOOGLE_ANALYTICS_ID}`] = analyticsDisabled;
  loadGoogleAnalytics();
}

const analyticsOptOutButton = document.querySelector('#analytics-opt-out');
const analyticsOptInButton = document.querySelector('#analytics-opt-in');
const analyticsPreferenceStatus = document.querySelector('#analytics-preference-status');

if (analyticsOptOutButton && analyticsOptInButton && analyticsPreferenceStatus) {
  const updateAnalyticsPreferenceStatus = (storageAvailable = true) => {
    analyticsPreferenceStatus.textContent = analyticsDisabled
      ? `Analytics is off${storageAvailable ? ' for this browser' : ' for this page; browser storage is unavailable, so this choice may not persist'}.`
      : 'Analytics is on for this browser.';
    analyticsOptOutButton.setAttribute('aria-pressed', String(analyticsDisabled));
    analyticsOptInButton.setAttribute('aria-pressed', String(!analyticsDisabled));
  };

  analyticsOptOutButton.addEventListener('click', () => {
    let storageAvailable = true;
    try {
      localStorage.setItem(ANALYTICS_PREFERENCE_KEY, 'off');
    } catch {
      storageAvailable = false;
    }
    analyticsDisabled = true;
    if (hasAnalyticsId) window[`ga-disable-${GOOGLE_ANALYTICS_ID}`] = true;
    clearAnalyticsCookies();
    updateAnalyticsPreferenceStatus(storageAvailable);
  });

  analyticsOptInButton.addEventListener('click', () => {
    let storageAvailable = true;
    try {
      localStorage.removeItem(ANALYTICS_PREFERENCE_KEY);
    } catch {
      storageAvailable = false;
    }
    analyticsDisabled = false;
    loadGoogleAnalytics();
    updateAnalyticsPreferenceStatus(storageAvailable);
  });

  updateAnalyticsPreferenceStatus();
}

// Mobile navigation menu.
const menuToggle = document.querySelector('.menu-toggle');
const navigation = document.querySelector('.main-nav');
const mobileNavigationQuery = window.matchMedia('(max-width: 760px)');

const setNavigationOpen = (isOpen) => {
  navigation.classList.toggle('open', isOpen);
  document.body.classList.toggle('nav-open', isOpen);
  menuToggle.setAttribute('aria-expanded', isOpen);
  menuToggle.setAttribute('aria-label', isOpen ? 'Close navigation' : 'Open navigation');
  menuToggle.textContent = isOpen ? 'Close' : 'Menu';
  navigation.setAttribute('aria-hidden', String(mobileNavigationQuery.matches && !isOpen));
  navigation.querySelectorAll('a').forEach((link) => {
    link.tabIndex = mobileNavigationQuery.matches && !isOpen ? -1 : 0;
  });
};

navigation.setAttribute('aria-hidden', String(mobileNavigationQuery.matches));
navigation.querySelectorAll('a').forEach((link) => {
  link.tabIndex = mobileNavigationQuery.matches ? -1 : 0;
});

menuToggle.addEventListener('click', () => {
  const isOpen = menuToggle.getAttribute('aria-expanded') !== 'true';
  setNavigationOpen(isOpen);
  if (isOpen) navigation.querySelector('a:not(.nav-contact)')?.focus();
});

navigation.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => {
    setNavigationOpen(false);
  });
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
    setNavigationOpen(false);
    menuToggle.focus();
  }
});

mobileNavigationQuery.addEventListener('change', () => setNavigationOpen(false));

// Reveal sections as they enter the viewport.
// Wait one paint frame before revealing above-the-fold items so the CSS
// transition always has a hidden starting state (refresh + fast localhost loads).
let revealsEnabled = false;
const revealObserver = new IntersectionObserver((entries) => {
  if (!revealsEnabled) return;
  entries.forEach((entry) => {
    if (entry.isIntersecting) revealElement(entry.target);
  });
}, { threshold: 0.12 });

const revealElement = (element) => {
  if (element.classList.contains('visible')) return;
  element.classList.add('visible');
  revealObserver.unobserve(element);
};

const isInRevealViewport = (element) => {
  const rect = element.getBoundingClientRect();
  return rect.top < window.innerHeight * 0.92 && rect.bottom > 0;
};

const registerRevealElements = (root = document) => {
  root.querySelectorAll('.reveal:not([data-reveal-tracked])').forEach((element) => {
    element.dataset.revealTracked = 'true';
    element.classList.remove('visible');
    revealObserver.observe(element);
    if (revealsEnabled && isInRevealViewport(element)) revealElement(element);
  });
};

const startRevealAnimations = () => {
  revealsEnabled = true;
  document.querySelectorAll('.reveal:not(.visible)').forEach((element) => {
    if (isInRevealViewport(element)) revealElement(element);
  });
};

if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.querySelectorAll('.reveal').forEach((element) => element.classList.add('visible'));
  revealsEnabled = true;
} else {
  registerRevealElements();
  requestAnimationFrame(() => requestAnimationFrame(startRevealAnimations));
}

// Contact page (contact.html): swap the side image when interest changes.
const contactForm = document.querySelector('#contact-form');
const contactInterest = document.querySelector('#contact-interest');
const contactVisualImage = document.querySelector('#contact-visual-image');
const contactVisualCaption = document.querySelector('#contact-visual-caption');
const itemInquiryModal = document.querySelector('#item-inquiry-modal');
const itemInquiryClose = itemInquiryModal?.querySelector('.item-inquiry-close');
const inquiryButton = document.querySelector('.inquiry-button');

const closeItemInquiryModal = () => {
  if (!itemInquiryModal || itemInquiryModal.hidden) return;
  itemInquiryModal.hidden = true;
  itemInquiryModal.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('item-inquiry-open');
  inquiryButton?.focus({ preventScroll: true });
};

const openItemInquiryModal = () => {
  if (!itemInquiryModal) return;
  itemInquiryModal.hidden = false;
  itemInquiryModal.setAttribute('aria-hidden', 'false');
  document.body.classList.add('item-inquiry-open');
  itemInquiryModal.querySelector('[name="name"]')?.focus();
};

inquiryButton?.addEventListener('click', openItemInquiryModal);
itemInquiryClose?.addEventListener('click', closeItemInquiryModal);
itemInquiryModal?.addEventListener('click', (event) => {
  if (event.target === itemInquiryModal) closeItemInquiryModal();
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeItemInquiryModal();
});

if (contactInterest && contactVisualImage && contactVisualCaption) {
  const contactVisuals = {
    furniture: {
      src: 'images/Furniture/Aneja Dining Table/Aneja_Dining_Table-1.avif',
      alt: 'Custom live-edge dining table',
      caption: 'Furniture / Commissions & available pieces'
    },
    photography: {
      src: 'images/Photography/Headshots/Headshots-1.avif',
      alt: 'Professional headshot session',
      caption: 'Photography / Sessions & brand work'
    },
    other: {
      src: 'images/Other Work/Picnic Table/Picnic_Table-1.avif',
      alt: 'Handcrafted picnic table',
      caption: 'Other work / Custom projects'
    }
  };

  const updateContactVisual = () => {
    const visual = contactVisuals[contactInterest.value];
    if (!visual) return;
    contactVisualImage.style.opacity = '0';
    contactVisualImage.onload = () => { contactVisualImage.style.opacity = '1'; };
    contactVisualImage.src = visual.src;
    contactVisualImage.alt = visual.alt;
    contactVisualCaption.textContent = visual.caption;
    if (contactVisualImage.complete) contactVisualImage.style.opacity = '1';
  };

  contactInterest.addEventListener('change', updateContactVisual);
}

if (contactForm) {
  const contactSubmit = contactForm.querySelector('.contact-submit');
  const contactError = document.querySelector('#contact-form-error');
  const contactModal = document.querySelector('#contact-success-modal');
  const contactModalClose = contactModal?.querySelector('.contact-modal-close');
  const defaultSubmitLabel = contactSubmit?.innerHTML;
  const contactModalPanel = contactModal?.querySelector('.contact-modal-panel');
  let contactSubmitting = false;

  const buildContactFormData = () => {
    const interest = contactForm.querySelector('[name="interest"]');
    const interestLabel = interest?.options[interest.selectedIndex]?.text || 'Inquiry';
    const stamp = new Date().toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    });
    const formData = new FormData(contactForm);
    formData.set('subject', `New ${interestLabel} inquiry — ${stamp}`);
    formData.set('submission_id', globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`);
    return formData;
  };

  const resetContactForm = () => {
    contactForm.reset();
    const botcheck = contactForm.querySelector('[name="botcheck"]');
    if (botcheck) botcheck.checked = false;
    if (contactInterest) contactInterest.dispatchEvent(new Event('change'));
  };

  const closeContactModal = () => {
    if (!contactModal) return;
    contactModal.hidden = true;
    contactModal.setAttribute('aria-hidden', 'true');
    document.removeEventListener('mousedown', handleContactOutsideClick);
  };

  const handleContactOutsideClick = (event) => {
    if (!contactModalPanel || contactModal.hidden) return;
    if (!contactModalPanel.contains(event.target)) closeContactModal();
  };

  const openContactModal = () => {
    if (!contactModal) return;
    contactModal.hidden = false;
    contactModal.setAttribute('aria-hidden', 'false');
    document.addEventListener('mousedown', handleContactOutsideClick);
    contactModalClose?.focus();
  };

  contactModalClose?.addEventListener('click', closeContactModal);

  contactForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (contactSubmitting || !contactForm.reportValidity()) return;

    contactSubmitting = true;
    contactError.hidden = true;
    if (contactSubmit) {
      contactSubmit.disabled = true;
      contactSubmit.textContent = 'Sending…';
    }

    try {
      const response = await fetch(contactForm.action, {
        method: 'POST',
        body: buildContactFormData(),
        headers: { Accept: 'application/json' },
        cache: 'no-store'
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Submission failed');
      }
      trackAnalyticsEvent('generate_lead', {
        form_name: 'contact',
        interest: contactInterest?.value || 'unspecified'
      });
      resetContactForm();
      closeItemInquiryModal();
      openContactModal();
    } catch (error) {
      contactError.hidden = false;
    } finally {
      contactSubmitting = false;
      if (contactSubmit) {
        contactSubmit.disabled = false;
        contactSubmit.innerHTML = defaultSubmitLabel;
      }
    }
  });
}

// Filter catalog cards by availability (furniture) or category (photography/other work).
const catalogCards = document.querySelectorAll('.catalog-card');
const availabilityFilterButtons = document.querySelectorAll('.filter-button[data-availability]');
const categoryFilterButtons = document.querySelectorAll('.filter-button[data-filter]');

if (availabilityFilterButtons.length) {
  availabilityFilterButtons.forEach((button) => {
    button.addEventListener('click', () => {
      availabilityFilterButtons.forEach((item) => item.classList.remove('active'));
      button.classList.add('active');
      const filter = button.dataset.availability;
      catalogCards.forEach((card) => {
        const matches = filter === 'all' || card.dataset.availability === filter;
        card.classList.toggle('is-hidden', !matches);
      });
    });
  });
} else if (categoryFilterButtons.length) {
  categoryFilterButtons.forEach((button) => {
    button.addEventListener('click', () => {
      categoryFilterButtons.forEach((item) => item.classList.remove('active'));
      button.classList.add('active');
      const filter = button.dataset.filter;
      catalogCards.forEach((card) => {
        card.classList.toggle('is-hidden', filter !== 'all' && card.dataset.category !== filter);
      });
    });
  });
}

const applyCatalogFilter = (filter) => {
  if (!filter) return;
  const filterButton = [...availabilityFilterButtons, ...categoryFilterButtons].find((button) => (
    button.dataset.availability === filter || button.dataset.filter === filter
  ));
  if (filterButton) filterButton.click();
};

const restoreCatalogPosition = () => {
  if (!catalogCards.length) return;
  const historyState = window.history.state;
  const savedState = historyState && typeof historyState === 'object' ? historyState.catalogReturn : null;
  const hashState = new URLSearchParams(window.location.hash.slice(1));
  const hashScrollY = hashState.has('catalog-position') ? Number(hashState.get('catalog-position')) : Number.NaN;
  const savedScrollY = Number.isFinite(savedState?.scrollY) ? savedState.scrollY : hashScrollY;
  if (!Number.isFinite(savedScrollY) || savedScrollY < 0) return;
  applyCatalogFilter(savedState?.filter || hashState.get('catalog-filter'));
  requestAnimationFrame(() => requestAnimationFrame(() => {
    window.scrollTo(0, savedScrollY);
    if (savedState) {
      const nextState = { ...historyState };
      delete nextState.catalogReturn;
      window.history.replaceState(nextState, '', window.location.href);
    }
  }));
};

window.addEventListener('pageshow', restoreCatalogPosition);

// Legacy modal behavior for any older catalog cards that still use details-trigger.
const detailButtons = document.querySelectorAll('.details-trigger');

if (detailButtons.length) {
  const modal = document.createElement('div');
  modal.className = 'detail-modal';
  modal.setAttribute('aria-hidden', 'true');
  modal.innerHTML = '<div class="modal-panel" role="dialog" aria-modal="true" aria-labelledby="modal-title"><button class="modal-close" aria-label="Close details">×</button><img class="modal-image" alt=""><div class="modal-copy"><p class="eyebrow">Details</p><h2 id="modal-title"></h2><p class="modal-price"></p><p class="modal-description"></p><p class="modal-specs"></p><a class="button button-dark" href="contact.html">Ask about this</a></div></div>';
  document.body.appendChild(modal);
  const closeModal = () => { modal.classList.remove('open'); modal.setAttribute('aria-hidden', 'true'); };

  detailButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const card = button.closest('.catalog-card');
      modal.querySelector('.modal-image').src = card.querySelector('img').src;
      modal.querySelector('.modal-image').alt = card.querySelector('img').alt;
      modal.querySelector('#modal-title').textContent = card.dataset.title;
      modal.querySelector('.modal-price').textContent = card.dataset.price;
      modal.querySelector('.modal-description').textContent = card.dataset.description;
      modal.querySelector('.modal-specs').textContent = card.dataset.specs;
      modal.classList.add('open');
      modal.setAttribute('aria-hidden', 'false');
    });
  });

  modal.querySelector('.modal-close').addEventListener('click', closeModal);
  modal.addEventListener('click', (event) => { if (event.target === modal) closeModal(); });
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape') closeModal(); });
}

// Shared catalog data.
// Each item: [status, category, title, price, dimensionsOrScope, imageSet, catalogLabel, description]
// status is 'available' or 'sold'
const ITEM = {
  STATUS: 0,
  CATEGORY: 1,
  TITLE: 2,
  PRICE: 3,
  SPECS: 4,
  IMAGE_SET: 5,
  LABEL: 6,
  DESCRIPTION: 7
};
const ITEM_STATUS = { SOLD: 'sold', AVAILABLE: 'available' };
const isSold = (item) => item[ITEM.STATUS] === ITEM_STATUS.SOLD;
const formatSoldPrice = (price) => (price ? `Sold · ${price}` : 'Sold');
const displayPrice = (item) => (isSold(item) ? formatSoldPrice(item[ITEM.PRICE]) : item[ITEM.PRICE]);

const ensureSoldBadge = (card) => {
  if (card.querySelector('.sold-badge')) return;
  const image = card.querySelector('img');
  if (!image) return;
  const badge = document.createElement('span');
  badge.className = 'sold-badge';
  badge.textContent = 'Sold';
  badge.hidden = true;
  image.insertAdjacentElement('afterend', badge);
};

const applySoldToCatalogCard = (card, item) => {
  card.dataset.availability = item[ITEM.STATUS];
  ensureSoldBadge(card);
  const badge = card.querySelector('.sold-badge');
  if (isSold(item)) {
    card.classList.add('is-sold');
    if (badge) badge.hidden = false;
  } else {
    card.classList.remove('is-sold');
    if (badge) badge.hidden = true;
  }
};

// Product and gallery data is JSON so the detail page and PHP share previews read the same source.
const PRODUCT_DATA_JSON = String.raw`{
  "items": {
    "cherry-dining-table": ["sold", "Furniture", "8ft River Dining Table", "$4,800", "96 in L × 48 in W × 30 in H", "Aneja_Dining_Table", "Black Cherry · Dining", "A statement dining table shaped from rich cherry with a natural live edge and a dark resin river. Built for long dinners and everyday life."],
    "elm-dining-table": ["sold", "Furniture", "Elm Dining Table", "$5,100", "80 in L × 44 in W × 30 in H", "Elm_Dining_Table", "Siberian Elm · Dining", "An 80 × 44-inch dining table crafted from Siberian elm, with natural grain that brings warmth and character to the generously sized top. At 30 inches high, it is made for everyday dining and shared gatherings. This piece has sold; contact us to discuss a custom table inspired by it."],
    "waterfall-coffee-table": ["sold", "Furniture", "XL Waterfall Coffee Table", "$3,850", "68 in L × 30 in W × 16 in H", "Aneja_Coffee_Table", "Black Cherry · Living room", "A low-profile live edge coffee table that brings the grain and character of the slab into focus. Finished with durable natural oil."],
    "poplar-desk": ["sold", "Furniture", "Adjustable Live Edge Computer Desk", "$1,950", "76 in L × 28.5 in W × 26-56 in H", "Poplar_Desk", "Poplar · Office", "A live-edge adjustable height poplar computer desk with a black resin river running through the slab. Built for daily work with a durable finish and a surface made to hold up to monitors, books, and everyday use. Features adjustable height with dual motor legs that can withstand up to 500lbs"],
    "walnut-computer-desk": ["sold", "Furniture", "Walnut Live Edge Computer Desk", "$2,150", "68 in L × 26 in W × 26-56 in H", "Walnut_Computer_Desk", "Walnut · Office", "A walnut live-edge computer desk shaped to show the natural movement of the slab. Finished for everyday use with room to work comfortably and display the warmth of the wood."],
    "infinity-coffee-table": ["available", "Furniture", "\"Infinity\" Coffee Table", "$2,000", "48 in L × 29 in W × 16 in H", "Infinity_Coffee_Table", "Olivewood · Living Room", "An olivewood coffee table with a sculptural \"infinity\" form steel base. The flowing silhouette and rich olivewood grain make it a focal point for a living room while staying low and practical for everyday use. The base is made from a single piece of 2 inch square steel that wraps around, connecting where it started to create a infinite loop. Entirely handmade in Rockville, MD this piece is completely original and one-of-one. There will never be another piece like this anywhere in the world."],
    "maple-console-table": ["available", "Furniture", "Maple Console Table", "$1,150", "54 in L × 14 in W × 30 in H", "furniture", "Maple · Entryway", "A slim console table with a clean silhouette and a broad maple top. Designed for hallways, studios, and thoughtful display."],
    "corporate-headshots": ["available", "Photography", "Corporate Headshots", "From $200", "60–90 minute session · 8 edited images", "Headshots", "People · Professional", "Polished, relaxed headshots for teams, founders, and professionals. Includes planning, a focused studio or on-location session, and edited final images."],
    "engagement-session": ["available", "Photography", "Engagement Session", "From $300", "90 minute session · ~35 edited images", "Engagement", "People · Couples", "A relaxed outdoor session that captures your connection without forcing the moment. We will plan a location and simple visual direction together."],
    "graduation-photoshoot": ["available", "Photography", "Graduation Shoot", "From $250", "90 minute session · 25 edited images", "Graduation", "People · Celebration", "A confident, expressive graduation session that feels like you. We focus on the milestone, your personality, and the photos that will still feel current years from now."],
    "birthday-photoshoot": ["available", "Photography", "Birthday Shoot", "From $300", "90 minute session · 30 edited images", "Birthday", "People · Celebration", "A joyful birthday session filled with laughter, movement, and the candid details that make the day feel real. Perfect for kids, teens, or adults wanting a clean, playful portrait set."],
    "couples-photoshoot": ["available", "Photography", "Couples Shoot", "From $300", "90 minute session · 30 edited images", "Couples", "People · Couples", "An easygoing couples session focused on genuine connection and natural emotion. We photograph the moments that feel effortless, romantic, and uniquely yours."],
    "branding-business": ["available", "Photography", "Branding & Business", "From $500", "2 hour session · 50 edited images", "business", "Business · Storytelling", "A visual library for your business: portraits, workspace details, products, and the small moments that make your brand feel real."],
    "product-photography": ["available", "Photography", "Product Photography", "From $300", "Up to 8 products · 20 edited images", "business", "Business · Products", "Clean, tactile product imagery made for websites, launches, social media, and catalogs. We will shape a shot list around your needs."],
    "real-estate-story": ["available", "Photography", "Real Estate Story", "From $200", "Up to 2,000 sq ft · 25 edited images", "business", "Business · Spaces", "Warm, accurate images that help a property feel like a place. Built for listings, rentals, and spaces that deserve attention."],
    "creative-direction": ["available", "Other Work", "Creative Direction", "From $750", "Half-day direction · Concept deck · One revision", "creative", "Creative · Strategy", "Shape the visual direction of a launch, campaign, or personal project. Includes concept development, references, and a practical creative plan."],
    "custom-art-piece": ["available", "Other Work", "Custom Art Piece", "From $600", "Custom scope · 4–8 week lead time", "creative", "Creative · Object", "A one-off handmade object built around your space, story, or idea. We will develop the material, scale, and finish together."],
    "space-styling": ["available", "Other Work", "Space Styling", "From $900", "One room · Styling plan · Sourcing list", "spaces", "Spaces · Interiors", "Thoughtful styling for a room, studio, or small commercial space. We focus on materials, placement, light, and the feeling people take away."],
    "brand-story-package": ["available", "Other Work", "Brand Story Package", "From $1,200", "Strategy call · Shoot day · 40 edited assets", "creative", "Creative · Brand", "A compact visual story for an emerging brand, combining creative direction, photography, and a set of launch-ready assets."],
    "workshop-experience": ["available", "Other Work", "Workshop Experience", "$175 per person", "2.5 hours · Groups of 4–8", "spaces", "Spaces · Learning", "A small-group introduction to making with wood. Guests learn the basics, make a useful object, and leave with something made by hand."],
    "collaboration-session": ["available", "Other Work", "Collaboration Session", "From $450", "3 hour session · Follow-up notes", "creative", "Creative · Consulting", "A focused working session for artists, makers, and entrepreneurs who want a second set of eyes and a thoughtful creative partner."],
    "picnic-table": ["sold", "Other Work", "Picnic Table", "$800", "", "Picnic_Table", "Outdoor · Furniture", "A handcrafted outdoor table designed for gathering, shared meals, and time spent outside. Contact us for available finishes, dimensions, and delivery details."],
    "red-oak-dresser": ["sold", "Other Work", "Red Oak 2 Piece Dresser Set", "$1,500", "", "Red_Oak_Dresser", "Red oak · Storage", "A warm red-oak dresser made to bring practical storage and lasting character to a room. Contact us for dimensions, finish options, and availability."],
    "cutting-boards": ["sold", "Other Work", "Handcrafted Cutting Board", "", "", "Cutting_Boards", "Kitchen · Cutting boards", "A handcrafted cutting board made for everyday prep and serving. Its natural wood grain brings warmth to the kitchen and moves easily from worktop to table. This piece has sold; contact us to discuss a similar custom board."]
  },
  "aliases": {
    "walnut-dining-table": "cherry-dining-table",
    "live-edge-coffee-table": "waterfall-coffee-table"
  },
  "imageSets": {
    "furniture": [
      "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1400&q=90",
      "https://images.unsplash.com/photo-1618220179428-22790b461013?auto=format&fit=crop&w=1400&q=90",
      "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1400&q=90"
    ],
    "Aneja_Dining_Table": "images/Furniture/Aneja Dining Table/images.json",
    "Elm_Dining_Table": "images/Furniture/Elm Dining Table/images.json",
    "Aneja_Coffee_Table": "images/Furniture/Aneja Coffee Table/images.json",
    "Poplar_Desk": "images/Furniture/Poplar Desk/images.json",
    "Infinity_Coffee_Table": "images/Furniture/Infinity Coffee Table/images.json",
    "Walnut_Computer_Desk": "images/Furniture/Walnut Computer Desk/images.json",
    "Headshots": "images/Photography/Headshots/images.json",
    "Engagement": "images/Photography/Engagement/images.json",
    "Graduation": "images/Photography/Graduation/images.json",
    "Birthday": "images/Photography/Birthday/images.json",
    "Couples": "images/Photography/Couples/images.json",
    "Picnic_Table": "images/Other Work/Picnic Table/images.json",
    "Red_Oak_Dresser": "images/Other Work/Red Oak Dresser/images.json",
    "Cutting_Boards": "images/Other Work/Cutting Boards/images.json",
    "people": [
      "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1400&q=90",
      "https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=1400&q=90",
      "https://images.unsplash.com/photo-1522673607200-164d1b6ce486?auto=format&fit=crop&w=1400&q=90"
    ],
    "business": [
      "https://images.unsplash.com/photo-1556761175-b413da4baf72?auto=format&fit=crop&w=1400&q=90",
      "https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=1400&q=90",
      "https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1400&q=90"
    ],
    "creative": [
      "https://images.unsplash.com/photo-1558655146-d09347e92766?auto=format&fit=crop&w=1400&q=90",
      "https://images.unsplash.com/photo-1523726491678-bf852e717f6a?auto=format&fit=crop&w=1400&q=90",
      "https://images.unsplash.com/photo-1497215728101-856f4ea42174?auto=format&fit=crop&w=1400&q=90"
    ],
    "spaces": [
      "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1400&q=90",
      "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1400&q=90",
      "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1400&q=90"
    ]
  }
}`;
const productData = JSON.parse(PRODUCT_DATA_JSON);
const items = { ...productData.items };

Object.entries(productData.aliases).forEach(([alias, itemId]) => {
  items[alias] = items[itemId];
});

const trackItemSelection = (itemId) => {
  const item = items[itemId];
  if (!item) return;
  const pageName = window.location.pathname.split('/').pop().replace('.html', '') || 'home';
  trackAnalyticsEvent('select_item', {
    item_list_name: pageName,
    items: [{
      item_id: itemId,
      item_name: item[ITEM.TITLE],
      item_category: item[ITEM.CATEGORY]
    }]
  });
};

document.addEventListener('click', (event) => {
  const clickedElement = event.target instanceof Element ? event.target : null;
  const link = clickedElement?.closest('a[href]');
  if (!link) return;

  const linkUrl = new URL(link.href, window.location.href);
  const itemId = linkUrl.pathname.endsWith('/detail.html')
    ? linkUrl.searchParams.get('item')
    : null;
  if (itemId) {
    trackItemSelection(itemId);
    return;
  }

  if (linkUrl.pathname.endsWith('/contact.html')) {
    trackAnalyticsEvent('contact_click', {
      link_location: window.location.pathname
    });
  }
});

// Change this list to control which products appear on the landing page.
// Each entry needs an item ID from the shared items object and an image path.
const featuredFurniture = [
  { itemId: 'infinity-coffee-table', image: 'images/Furniture/Infinity Coffee Table/Infinity_Coffee_Table-1.avif', alt: 'Infinity coffee table' },
  { itemId: 'cherry-dining-table', image: 'images/Furniture/Aneja Dining Table/Aneja_Dining_Table-1.avif', alt: 'Cherry river dining table' },
  { itemId: 'waterfall-coffee-table', image: 'images/Furniture/Aneja Coffee Table/Aneja_Coffee_Table-1.avif', alt: 'Waterfall coffee table' },
  { itemId: 'poplar-desk', image: 'images/Furniture/Poplar Desk/Poplar_Desk-1.avif', alt: 'Poplar live edge computer desk' }
];

const featuredGrid = document.querySelector('#featured-grid');

if (featuredGrid) {
  featuredGrid.innerHTML = featuredFurniture.map(({ itemId, image, alt }) => {
    const item = items[itemId];
    if (!item) return '';
    const soldClass = isSold(item) ? ' is-sold' : '';
    const badge = isSold(item) ? '<span class="sold-badge">Sold</span>' : '';
    return `<article class="product reveal${soldClass}"><div class="product-media"><a class="product-image-link" href="detail.html?item=${itemId}" aria-label="View ${item[ITEM.TITLE]}"><img src="${image}" alt="${alt}">${badge}</a></div><h3>${item[ITEM.TITLE]}</h3><p>${displayPrice(item)}</p><small>${item[ITEM.SPECS]}</small><a class="button button-dark" href="detail.html?item=${itemId}">View details</a></article>`;
  }).join('');
  registerRevealElements(featuredGrid);
}

// Populate catalog cards from items{} and make the whole card clickable.
const CATALOG_DETAIL_PREVIEW_KEY = 'catalog-detail-preview';

const rememberCatalogReturn = (detailLink) => {
  const activeFilter = document.querySelector('.filter-button.active');
  const filter = activeFilter?.dataset.availability || activeFilter?.dataset.filter || 'all';
  const scrollY = Math.round(window.scrollY);
  const currentState = window.history.state;
  const nextState = currentState && typeof currentState === 'object' ? { ...currentState } : {};
  nextState.catalogReturn = { scrollY, filter };
  window.history.replaceState(nextState, '', window.location.href);

  const detailUrl = new URL(detailLink.href, window.location.href);
  detailUrl.searchParams.set('returnPage', window.location.pathname);
  detailUrl.searchParams.set('returnY', String(scrollY));
  detailUrl.searchParams.set('returnFilter', filter);
  detailLink.href = detailUrl.href;
};

document.querySelectorAll('.catalog-card').forEach((card) => {
  const itemId = card.dataset.item || card.querySelector('a[href*="item="]')?.href.split('item=')[1];
  const item = items[itemId];
  if (!item) return;
  card.querySelector('h3').textContent = item[ITEM.TITLE];
  card.querySelector('.card-info p').textContent = item[ITEM.LABEL] || item[ITEM.CATEGORY];
  card.querySelector('.card-info strong').textContent = displayPrice(item);
  applySoldToCatalogCard(card, item);
  const detailLink = card.querySelector('a[href*="item="]');
  card.setAttribute('tabindex', '0');
  card.setAttribute('role', 'link');
  card.addEventListener('click', (event) => {
    if (!event.target.closest('a')) {
      trackItemSelection(itemId);
      rememberCatalogReturn(detailLink);
      rememberCatalogPreview(card, itemId);
      window.location.href = detailLink.href;
    }
  });
  detailLink.addEventListener('click', () => {
    rememberCatalogReturn(detailLink);
    rememberCatalogPreview(card, itemId);
  });
  card.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      trackItemSelection(itemId);
      rememberCatalogReturn(detailLink);
      rememberCatalogPreview(card, itemId);
      window.location.href = detailLink.href;
    }
  });
});

const rememberCatalogPreview = (card, itemId) => {
  const image = card.querySelector('.catalog-image-slide img, img');
  if (!image?.getAttribute('src')) return;
  try {
    sessionStorage.setItem(CATALOG_DETAIL_PREVIEW_KEY, JSON.stringify({
      itemId,
      imageUrl: new URL(image.getAttribute('src'), window.location.href).href
    }));
  } catch (error) {
    console.warn('Could not share the catalog preview with the detail page:', error);
  }
};

// On mobile, catalog cards can swipe through up to five images per product.
const catalogCarouselStates = new Map();
const catalogImageSetRequests = new Map();
const CATALOG_IMAGE_LIMIT = 5;

const loadCatalogImageSet = (source) => {
  if (!catalogImageSetRequests.has(source)) {
    const manifestUrl = new URL(source, window.location.href);
    manifestUrl.searchParams.set('v', ASSET_VERSION);
    const request = fetch(manifestUrl).then((response) => {
      if (!response.ok) throw new Error(`Could not load ${source}`);
      return response.json();
    });
    catalogImageSetRequests.set(source, request);
  }
  return catalogImageSetRequests.get(source);
};

const loadCatalogSlide = (state, index) => {
  const slide = state.slides[index];
  if (!slide || slide.image.getAttribute('src')) return;
  slide.image.loading = 'eager';
  slide.image.src = slide.source;
};

const showCatalogImage = (state, index, animate = true) => {
  state.currentIndex = Math.max(0, Math.min(index, state.images.length - 1));
  loadCatalogSlide(state, state.currentIndex);
  loadCatalogSlide(state, state.currentIndex + 1);
  state.track.style.transition = animate ? 'transform 320ms cubic-bezier(.22,.61,.36,1)' : 'none';
  state.track.style.transform = `translate3d(${-state.currentIndex * 100}%, 0, 0)`;
  state.dots.querySelectorAll('span').forEach((dot, dotIndex) => {
    const isActive = dotIndex === state.currentIndex;
    dot.classList.toggle('active', isActive);
  });
};

const initializeCatalogCarousel = async (card) => {
  const existingState = catalogCarouselStates.get(card);
  if (existingState) {
    showCatalogImage(existingState, 0);
    return;
  }
  const item = items[card.dataset.item];
  const source = item && productData.imageSets[item[ITEM.IMAGE_SET]];
  if (typeof source !== 'string') return;

  try {
    const manifest = await loadCatalogImageSet(source);
    if (!mobileNavigationQuery.matches) return;
    if (!Array.isArray(manifest.full) || !manifest.full.length) {
      throw new Error(`Image manifest ${source} does not contain full-size images`);
    }

    const image = card.querySelector('img');
    const frame = document.createElement('div');
    frame.className = 'catalog-image-frame';
    image.parentNode.insertBefore(frame, image);
    const track = document.createElement('div');
    track.className = 'catalog-image-track';
    frame.appendChild(track);

    const manifestFolder = source.substring(0, source.lastIndexOf('/') + 1);
    const images = manifest.full.slice(0, CATALOG_IMAGE_LIMIT).map((filename) => {
      const imageUrl = new URL(`${manifestFolder}${filename}`, window.location.href);
      imageUrl.searchParams.set('v', ASSET_VERSION);
      return imageUrl.toString();
    });
    const slides = images.map((imageUrl, index) => {
      const slide = document.createElement('div');
      slide.className = 'catalog-image-slide';
      const slideImage = index === 0 ? image : document.createElement('img');
      if (index > 0) {
        slideImage.alt = `${image.alt}, image ${index + 1}`;
        slideImage.draggable = false;
        slideImage.decoding = 'async';
      }
      slide.appendChild(slideImage);
      track.appendChild(slide);
      return { image: slideImage, source: imageUrl };
    });

    const soldBadge = card.querySelector('.sold-badge');
    if (soldBadge) frame.appendChild(soldBadge);

    const dots = document.createElement('div');
    dots.className = 'catalog-image-dots';
    dots.setAttribute('aria-hidden', 'true');
    images.forEach((_, index) => {
      const dot = document.createElement('span');
      dot.classList.toggle('active', index === 0);
      dots.appendChild(dot);
    });
    if (images.length > 1) frame.appendChild(dots);

    const state = {
      image,
      track,
      slides,
      originalSource: image.getAttribute('src'),
      images,
      dots,
      currentIndex: 0,
      pointerStart: null,
      suppressClick: false
    };
    catalogCarouselStates.set(card, state);
    showCatalogImage(state, 0);

    frame.addEventListener('pointerdown', (event) => {
      state.suppressClick = false;
      if (event.pointerType === 'touch') {
        state.pointerStart = { x: event.clientX, y: event.clientY };
        state.track.style.transition = 'none';
      }
    });
    frame.addEventListener('pointermove', (event) => {
      if (event.pointerType !== 'touch' || !state.pointerStart) return;
      const deltaX = event.clientX - state.pointerStart.x;
      const deltaY = event.clientY - state.pointerStart.y;
      if (Math.abs(deltaX) <= Math.abs(deltaY)) return;
      event.preventDefault();
      const atBoundary = (state.currentIndex === 0 && deltaX > 0)
        || (state.currentIndex === state.slides.length - 1 && deltaX < 0);
      const resistance = atBoundary ? 0.35 : 1;
      const offset = -state.currentIndex * frame.clientWidth + deltaX * resistance;
      frame.classList.toggle('is-turning-next', deltaX < 0);
      frame.classList.toggle('is-turning-previous', deltaX > 0);
      state.track.style.transform = `translate3d(${offset}px, 0, 0)`;
    }, { passive: false });
    frame.addEventListener('pointerup', (event) => {
      if (event.pointerType !== 'touch' || !state.pointerStart) return;
      const deltaX = event.clientX - state.pointerStart.x;
      const deltaY = event.clientY - state.pointerStart.y;
      state.pointerStart = null;
      frame.classList.remove('is-turning-next', 'is-turning-previous');
      const isSwipe = Math.abs(deltaX) >= 45 && Math.abs(deltaX) > Math.abs(deltaY);
      state.suppressClick = isSwipe;
      showCatalogImage(state, state.currentIndex + (isSwipe ? (deltaX < 0 ? 1 : -1) : 0));
    });
    frame.addEventListener('pointercancel', () => {
      state.pointerStart = null;
      frame.classList.remove('is-turning-next', 'is-turning-previous');
      showCatalogImage(state, state.currentIndex);
    });
    frame.addEventListener('click', (event) => {
      if (!state.suppressClick) return;
      state.suppressClick = false;
      event.preventDefault();
      event.stopPropagation();
    });
  } catch (error) {
    console.error(`Could not load catalog images for ${card.dataset.item}:`, error);
  }
};

if (mobileNavigationQuery.matches) {
  catalogCards.forEach((card) => initializeCatalogCarousel(card));
}
mobileNavigationQuery.addEventListener('change', (event) => {
  if (event.matches) {
    catalogCards.forEach((card) => initializeCatalogCarousel(card));
    return;
  }
  catalogCarouselStates.forEach((state) => {
    state.currentIndex = 0;
    state.image.src = state.originalSource;
    state.track.style.transition = 'none';
    state.track.style.transform = 'translate3d(0, 0, 0)';
    state.dots.querySelectorAll('span').forEach((dot, index) => {
      dot.classList.toggle('active', index === 0);
    });
  });
});

// ---------------------------------------------------------------------------
// Detail-page gallery (detail.php and static detail.html)
// Loads images from images.json manifests or fallback URL arrays, then builds
// a swipeable carousel with a thumbnail strip below.
// ---------------------------------------------------------------------------
const detailImage = document.querySelector('#detail-image');

if (detailImage) {
  (async () => {
  // Maps each product's imageSet key (item[ITEM.IMAGE_SET]) to either a local manifest path
  // or a hard-coded URL array for products without their own image folder yet.
  const imageSets = productData.imageSets;
  // URL param: detail?item=product-slug
  const itemId = new URLSearchParams(window.location.search).get('item');
  const item = items[itemId] || items['cherry-dining-table'];
  let catalogPreviewUrl = null;
  try {
    const storedPreview = sessionStorage.getItem(CATALOG_DETAIL_PREVIEW_KEY);
    if (storedPreview) {
      const preview = JSON.parse(storedPreview);
      if (preview.itemId === itemId && typeof preview.imageUrl === 'string') {
        const previewUrl = new URL(preview.imageUrl, window.location.href);
        if (previewUrl.origin === window.location.origin) {
          catalogPreviewUrl = previewUrl.href;
          detailImage.src = catalogPreviewUrl;
          detailImage.fetchPriority = 'high';
        }
      }
      sessionStorage.removeItem(CATALOG_DETAIL_PREVIEW_KEY);
    }
  } catch (error) {
    console.warn('Could not restore the catalog image preview:', error);
  }
  document.title = `${item[ITEM.TITLE]} | Edwin Arevalo`;
  document.querySelector('#detail-kicker').textContent = item[ITEM.CATEGORY];
  document.querySelector('#detail-title').textContent = item[ITEM.TITLE];
  document.querySelector('#detail-price').textContent = displayPrice(item);
  document.querySelector('#detail-description').textContent = item[ITEM.DESCRIPTION];
  document.querySelector('#detail-specs').textContent = item[ITEM.SPECS];
  const canonicalLink = document.querySelector('link[rel="canonical"]');
  if (canonicalLink) {
    const canonicalItemId = items[itemId] ? itemId : 'cherry-dining-table';
    canonicalLink.href = `https://edwinarevalo.com/detail?item=${encodeURIComponent(canonicalItemId)}`;
  }
  const imageSetSource = imageSets[item[ITEM.IMAGE_SET]];

  // Fetch images.json when the source is a path; otherwise use the URL array directly.
  const fetchImageSet = (source) => {
    const manifestUrl = new URL(source, window.location.href);
    manifestUrl.searchParams.set('v', ASSET_VERSION);
    return fetch(manifestUrl).then((response) => {
      if (!response.ok) throw new Error(`Could not load ${source}`);
      return response.json();
    });
  };
  const imageSet = typeof imageSetSource === 'string'
    ? await fetchImageSet(imageSetSource)
    : imageSetSource;

  // Manifests list filenames only — prepend the folder path to build full URLs.
  if (imageSet.full && imageSet.thumbs) {
    const manifestFolder = imageSetSource.substring(0, imageSetSource.lastIndexOf('/') + 1);
    const versionedImageUrl = (filename) => {
      const imageUrl = new URL(`${manifestFolder}${filename}`, window.location.href);
      imageUrl.searchParams.set('v', ASSET_VERSION);
      return imageUrl.toString();
    };
    imageSet.full = imageSet.full.map(versionedImageUrl);
    imageSet.thumbs = imageSet.thumbs.map(versionedImageUrl);
  }
  const images = Array.isArray(imageSet) ? imageSet : imageSet.full;
  const thumbnails = Array.isArray(imageSet) ? imageSet : imageSet.thumbs;
  if (catalogPreviewUrl && images.length) {
    const previewUrl = new URL(catalogPreviewUrl);
    const firstImageUrl = new URL(images[0], window.location.href);
    if (previewUrl.pathname === firstImageUrl.pathname) {
      images[0] = catalogPreviewUrl;
    } else {
      detailImage.removeAttribute('src');
      catalogPreviewUrl = null;
    }
  }
  const backLink = document.querySelector('#back-link');
  backLink.href = item[ITEM.CATEGORY] === 'Furniture' ? 'furniture.html' : item[ITEM.CATEGORY] === 'Photography' ? 'photography.html' : 'other-work.html';
  const returnParams = new URLSearchParams(window.location.search);
  const targetUrl = new URL(backLink.href, window.location.href);
  const returnPage = returnParams.get('returnPage');
  const returnY = Number(returnParams.get('returnY'));
  const returnFilter = returnParams.get('returnFilter');
  const hasCatalogReturn = returnPage === targetUrl.pathname
    && returnParams.has('returnY')
    && Number.isFinite(returnY)
    && returnY >= 0;
  if (hasCatalogReturn) {
    const position = new URLSearchParams({ 'catalog-position': String(returnY) });
    if (returnFilter) position.set('catalog-filter', returnFilter);
    targetUrl.hash = position.toString();
    backLink.href = targetUrl.href;
  }
  backLink.addEventListener('click', (event) => {
    const referrerUrl = new URL(document.referrer || window.location.href);
    const cameFromCollection = referrerUrl.origin === targetUrl.origin && referrerUrl.pathname === targetUrl.pathname;
    if (window.history.length > 1 && (hasCatalogReturn || cameFromCollection)) {
      event.preventDefault();
      window.history.back();
    }
  });

  const inquiryButton = document.querySelector('.inquiry-button');
  const detailNote = document.querySelector('.detail-note');
  const galleryMain = document.querySelector('.gallery-main');
  const zoomCloseButton = document.querySelector('.gallery-zoom-close');
  if (isSold(item)) {
    document.body.classList.add('detail-sold');
    if (inquiryButton) {
      inquiryButton.textContent = 'Request something similar';
    }
    if (detailNote) {
      detailNote.textContent = 'This piece has sold. We can discuss a similar commission via the contact form.';
    }
    if (galleryMain && !galleryMain.querySelector('.sold-badge')) {
      const galleryBadge = document.createElement('span');
      galleryBadge.className = 'sold-badge sold-badge-gallery';
      galleryBadge.textContent = 'Sold';
      galleryMain.append(galleryBadge);
    }
  }
  if (inquiryButton) {
    inquiryButton.textContent = isSold(item) ? 'Request something similar' : 'Ask about this';
  }
  const inquiryProductImage = document.querySelector('#inquiry-product-image');
  const inquiryProductTitle = document.querySelector('#inquiry-product-title');
  const inquiryProductPrice = document.querySelector('#inquiry-product-price');
  const inquiryProductSpecs = document.querySelector('#inquiry-product-specs');
  const desiredProduct = document.querySelector('#inquiry-desired-product');
  const interestValue = item[ITEM.CATEGORY] === 'Furniture'
    ? 'furniture'
    : item[ITEM.CATEGORY] === 'Photography' ? 'photography' : 'other';
  if (contactInterest) contactInterest.value = interestValue;
  if (desiredProduct) desiredProduct.value = item[ITEM.TITLE];
  if (inquiryProductImage) {
    inquiryProductImage.src = images[0];
    inquiryProductImage.alt = item[ITEM.TITLE];
  }
  if (inquiryProductTitle) inquiryProductTitle.textContent = item[ITEM.TITLE];
  if (inquiryProductPrice) inquiryProductPrice.textContent = displayPrice(item);
  if (inquiryProductSpecs) inquiryProductSpecs.textContent = item[ITEM.SPECS];
  const imageElement = document.querySelector('#detail-image');
  const galleryTrack = document.querySelector('#gallery-track');
  const countElement = document.querySelector('#gallery-count');
  const thumbsElement = document.querySelector('#gallery-thumbs');
  // --- Performance: slide virtualization ---
  // Only load full-size images for the current slide and its neighbors.
  // URLs live in data-src until mountSlide sets src, so 15+ photos do not
  // all download on page load.
  const LOAD_WINDOW = 1;

  // First N thumbnails load immediately (covers ~one row on desktop);
  // the rest defer until the browser decides they are near the viewport.
  const EAGER_THUMBS = 8;

  const setSlideOrientation = (slide) => {
    if (!slide.naturalWidth || !slide.naturalHeight) return;
    slide.classList.toggle('is-landscape', slide.naturalWidth > slide.naturalHeight);
  };

  let currentImage = 0;
  let zoomScale = 1;
  let panX = 0;
  let panY = 0;
  let isZoomed = false;
  const applyZoom = () => {
    const slide = slideElements[currentImage];
    const maxPanX = slide.offsetWidth * (zoomScale - 1) / 2;
    const maxPanY = slide.offsetHeight * (zoomScale - 1) / 2;
    panX = Math.max(-maxPanX, Math.min(maxPanX, panX));
    panY = Math.max(-maxPanY, Math.min(maxPanY, panY));
    slide.style.transform = `translate3d(${panX}px, ${panY}px, 0) scale(${zoomScale})`;
    isZoomed = zoomScale > 1;
    galleryMain.classList.toggle('is-zoomed', isZoomed);
  };
  const resetZoom = () => {
    zoomScale = 1;
    panX = 0;
    panY = 0;
    isZoomed = false;
    galleryMain.classList.remove('is-zoomed');
    slideElements.forEach((slide) => { slide.style.transform = ''; });
  };
  const syncGalleryHeight = () => {
    const activeSlide = slideElements[currentImage];
    if (activeSlide?.naturalHeight) {
      galleryMain.style.height = `${activeSlide.getBoundingClientRect().height}px`;
    }
  };

  // Create one <img> per slide in the track. Reuse #detail-image for index 0.
  const slideElements = images.map((image, index) => {
    const slide = index === 0 ? imageElement : document.createElement('img');
    slide.className = 'gallery-slide';
    slide.dataset.src = image;
    slide.alt = `${item[ITEM.TITLE]} image ${index + 1}`;
    slide.addEventListener('load', () => {
      setSlideOrientation(slide);
      if (slide === slideElements[currentImage]) syncGalleryHeight();
    });
    if (index > 0) galleryTrack.appendChild(slide);
    return slide;
  });

  // Assign src from data-src so the browser starts downloading this slide.
  const mountSlide = (index) => {
    const slide = slideElements[index];
    if (!slide.dataset.src || slide.getAttribute('src')) return;
    slide.src = slide.dataset.src;
    if (slide.complete) {
      setSlideOrientation(slide);
      if (slide === slideElements[currentImage]) syncGalleryHeight();
    }
  };

  // Remove src to free memory; skip the slide currently on screen.
  const unmountSlide = (index) => {
    if (index === currentImage) return;
    const slide = slideElements[index];
    slide.removeAttribute('src');
    slide.classList.remove('is-landscape');
  };

  // Keep only slides within LOAD_WINDOW of the current index mounted.
  const syncMountedSlides = () => {
    images.forEach((_, index) => {
      if (Math.abs(index - currentImage) <= LOAD_WINDOW) mountSlide(index);
      else unmountSlide(index);
    });
  };

  // Scroll the thumb strip only when the active thumb is off-screen.
  // "nearest" avoids centering — it nudges just enough to bring it into view.
  const scrollActiveThumbIntoView = () => {
    const activeThumb = thumbsElement.querySelector('button.active');
    if (activeThumb) activeThumb.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };

  // Move the horizontal track so the current slide fills the viewport.
  const updateGalleryPosition = (animate = true) => {
    galleryTrack.style.transition = animate ? 'transform .42s cubic-bezier(.22,.61,.36,1)' : 'none';
    galleryTrack.style.transform = `translate3d(${-currentImage * 100}%, 0, 0)`;
  };

  // Switch to a slide by index; wraps around at the ends.
  const showImage = (index, animate = true) => {
    resetZoom();
    currentImage = (index + images.length) % images.length;
    syncMountedSlides();
    syncGalleryHeight();
    countElement.textContent = `${currentImage + 1} / ${images.length}`;
    thumbsElement.querySelectorAll('button').forEach((thumb, thumbIndex) => thumb.classList.toggle('active', thumbIndex === currentImage));
    updateGalleryPosition(animate);
    scrollActiveThumbIntoView();
  };

  // Build the clickable thumbnail strip below the main image.
  thumbnails.forEach((thumbnail, index) => {
    const thumb = document.createElement('button');
    thumb.type = 'button';
    thumb.setAttribute('aria-label', `Show image ${index + 1}`);
    const loading = index < EAGER_THUMBS ? 'eager' : 'lazy';
    thumb.innerHTML = `<img src="${thumbnail}" alt="" loading="${loading}">`;
    thumb.addEventListener('mouseenter', () => showImage(index));
    thumb.addEventListener('focus', () => showImage(index));
    thumb.addEventListener('click', () => showImage(index));
    thumbsElement.appendChild(thumb);
  });
  document.querySelector('.gallery-prev').addEventListener('click', () => showImage(currentImage - 1));
  document.querySelector('.gallery-next').addEventListener('click', () => showImage(currentImage + 1));

  // --- Touch / mouse swipe on the main image ---
  // Pointer events work for both touch and mouse drag. A long swipe can skip
  // multiple slides based on how far the finger or cursor moved.
  let swipeStartX = 0;
  let swipeStartY = 0;
  let swipeDeltaX = 0;
  let isDragging = false;
  let dragMode = 'swipe';
  const activeTouchPointers = new Set();
  const touchPointerPositions = new Map();
  let pinchStartDistance = 0;
  let pinchStartScale = 1;
  let pinchPreviousCenter = { x: 0, y: 0 };
  let dragStartPan = { x: 0, y: 0 };

  const distanceBetweenTouches = () => {
    const [first, second] = [...touchPointerPositions.values()];
    return Math.hypot(second.x - first.x, second.y - first.y);
  };

  zoomCloseButton.setAttribute('aria-label', 'Reset image zoom');
  zoomCloseButton.addEventListener('click', resetZoom);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && isZoomed) resetZoom();
  });

  galleryMain.addEventListener('wheel', (event) => {
    if (!event.ctrlKey) return;
    event.preventDefault();
    zoomScale = Math.max(1, Math.min(3, zoomScale + (event.deltaY < 0 ? 0.15 : -0.15)));
    if (zoomScale <= 1.05) resetZoom();
    else applyZoom();
  }, { passive: false });

  galleryMain.addEventListener('pointerdown', (event) => {
    if (event.target.closest('button')) return;
    if (event.pointerType === 'touch') {
      activeTouchPointers.add(event.pointerId);
      touchPointerPositions.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (activeTouchPointers.size > 1) {
        isDragging = false;
        dragMode = 'pinch';
        pinchStartDistance = distanceBetweenTouches();
        pinchStartScale = zoomScale;
        const [first, second] = [...touchPointerPositions.values()];
        pinchPreviousCenter = { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 };
        return;
      }
    }
    if (!event.isPrimary) return;
    swipeStartX = event.clientX;
    swipeStartY = event.clientY;
    swipeDeltaX = 0;
    isDragging = true;
    dragMode = isZoomed ? 'pan' : 'swipe';
    dragStartPan = { x: panX, y: panY };
    if (event.pointerType !== 'touch') {
      try {
        galleryMain.setPointerCapture(event.pointerId);
      } catch (error) {
        // Some synthetic events do not have an active pointer to capture.
      }
    }
    galleryTrack.style.transition = 'none';
  });

  galleryMain.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch' && touchPointerPositions.has(event.pointerId)) {
      touchPointerPositions.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (touchPointerPositions.size > 1) {
        const distance = distanceBetweenTouches();
        const [first, second] = [...touchPointerPositions.values()];
        const center = { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 };
        panX += center.x - pinchPreviousCenter.x;
        panY += center.y - pinchPreviousCenter.y;
        pinchPreviousCenter = center;
        zoomScale = Math.max(1, Math.min(3, pinchStartScale * distance / pinchStartDistance));
        if (zoomScale <= 1.05) {
          resetZoom();
        } else {
          applyZoom();
        }
        dragMode = 'pinch';
        return;
      }
    }
    if (!isDragging || activeTouchPointers.size > 1) return;
    if (dragMode === 'pan') {
      event.preventDefault();
      panX = dragStartPan.x + event.clientX - swipeStartX;
      panY = dragStartPan.y + event.clientY - swipeStartY;
      applyZoom();
      return;
    }
    const deltaY = event.clientY - swipeStartY;
    swipeDeltaX = event.clientX - swipeStartX;
    // Ignore the gesture if the user is scrolling vertically instead.
    if (Math.abs(swipeDeltaX) <= Math.abs(deltaY)) return;
    event.preventDefault();
    // Rubber-band effect at the first and last slide.
    const resistance = (currentImage === 0 && swipeDeltaX > 0) || (currentImage === images.length - 1 && swipeDeltaX < 0) ? 0.35 : 1;
    galleryTrack.style.transform = `translate3d(calc(${-currentImage * 100}% + ${swipeDeltaX * resistance}px), 0, 0)`;
  });

  const finishSwipe = (event) => {
    if (event.pointerType === 'touch') {
      activeTouchPointers.delete(event.pointerId);
      touchPointerPositions.delete(event.pointerId);
    }
    if (event.pointerType === 'touch' && activeTouchPointers.size === 1 && isZoomed) {
      const [remainingPosition] = touchPointerPositions.values();
      isDragging = true;
      dragMode = 'pan';
      swipeStartX = remainingPosition.x;
      swipeStartY = remainingPosition.y;
      dragStartPan = { x: panX, y: panY };
      return;
    }
    if (!isDragging) return;
    isDragging = false;
    if (dragMode !== 'swipe') return;
    if (galleryMain.hasPointerCapture(event.pointerId)) galleryMain.releasePointerCapture(event.pointerId);
    if (event.type === 'pointercancel') {
      showImage(currentImage);
      return;
    }
    // Small movement = stay on current slide; large movement = skip one or more.
    const skippedImages = Math.abs(swipeDeltaX) < 45 ? 0 : Math.max(1, Math.round(Math.abs(swipeDeltaX) / galleryMain.clientWidth));
    showImage(currentImage + (swipeDeltaX < 0 ? skippedImages : -skippedImages));
  };

  galleryMain.addEventListener('pointerup', finishSwipe);
  galleryMain.addEventListener('pointercancel', finishSwipe);

  // Scroll the thumb strip horizontally when using a mouse wheel over it.
  thumbsElement.addEventListener('wheel', (event) => {
    if (thumbsElement.scrollWidth <= thumbsElement.clientWidth) return;
    event.preventDefault();
    thumbsElement.scrollLeft += event.deltaY || event.deltaX;
  }, { passive: false });

  showImage(0);
  })().catch((error) => console.error('Could not load detail gallery:', error));
}
