<?php
$fail = static function ($message) {
  error_log($message);
  http_response_code(500);
  exit('Product details are temporarily unavailable.');
};

$scriptContents = @file_get_contents(__DIR__ . '/script.js');
if ($scriptContents === false || !preg_match('/const PRODUCT_DATA_JSON = String\.raw`([\s\S]*?)`;/m', $scriptContents, $matches)) {
  $fail('Could not read the shared product data block from script.js.');
}

$productData = json_decode($matches[1], true);
if (json_last_error() !== JSON_ERROR_NONE || !is_array($productData) || !isset($productData['items'], $productData['aliases'], $productData['imageSets'])) {
  $fail('The shared product data in script.js is not valid JSON.');
}

$itemId = $_GET['item'] ?? 'cherry-dining-table';
if (!is_string($itemId)) {
  $itemId = 'cherry-dining-table';
}
$resolvedItemId = $productData['aliases'][$itemId] ?? $itemId;
if (!isset($productData['items'][$resolvedItemId])) {
  $itemId = 'cherry-dining-table';
  $resolvedItemId = $itemId;
}

$item = $productData['items'][$resolvedItemId];
$itemTitle = $item[2] ?? null;
$itemDescription = $item[7] ?? null;
$imageSet = $productData['imageSets'][$item[5] ?? ''] ?? null;
if (!is_string($itemTitle) || !is_string($itemDescription) || (!is_string($imageSet) && !is_array($imageSet))) {
  $fail('The selected item is missing required product or image data in script.js.');
}

$imageType = 'image/jpeg';
if (is_string($imageSet)) {
  $manifestPath = __DIR__ . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $imageSet);
  $manifestContents = @file_get_contents($manifestPath);
  $imageManifest = $manifestContents === false ? null : json_decode($manifestContents, true);
  if (json_last_error() !== JSON_ERROR_NONE || !is_array($imageManifest) || empty($imageManifest['full'][0]) || !is_string($imageManifest['full'][0])) {
    $fail('Could not load the first product image from its image manifest.');
  }

  $imageDirectory = dirname($imageSet);
  $firstImage = $imageManifest['full'][0];
  $shareImagePath = null;
  $shareFilename = $imageManifest['share'][0] ?? null;
  if (is_string($shareFilename) && $shareFilename !== '') {
    $candidateSharePath = $imageDirectory . '/' . $shareFilename;
    $localCandidateSharePath = __DIR__ . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $candidateSharePath);
    if (is_file($localCandidateSharePath)) {
      $shareImagePath = $candidateSharePath;
    }
  }
  if ($shareImagePath === null) {
    $firstImageStem = pathinfo($firstImage, PATHINFO_FILENAME);
    $legacyShareFilename = preg_replace('/-\d+[a-z]?$/i', '', $firstImageStem) . '-share.jpg';
    $candidateSharePath = $imageDirectory . '/' . $legacyShareFilename;
    $localCandidateSharePath = __DIR__ . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $candidateSharePath);
    if (is_file($localCandidateSharePath)) {
      $shareImagePath = $candidateSharePath;
    }
  }
  if ($shareImagePath === null) {
    $shareImagePath = $imageDirectory . '/' . $firstImage;
  }
  $imageTypes = [
    'avif' => 'image/avif',
    'jpeg' => 'image/jpeg',
    'jpg' => 'image/jpeg',
    'png' => 'image/png',
    'webp' => 'image/webp',
  ];
  $imageExtension = strtolower(pathinfo($shareImagePath, PATHINFO_EXTENSION));
  $imageType = $imageTypes[$imageExtension] ?? 'application/octet-stream';
  $imageUrl = 'https://edwinarevalo.com/' . implode('/', array_map('rawurlencode', explode('/', trim($shareImagePath, '/'))));
} elseif (isset($imageSet[0]) && is_string($imageSet[0])) {
  $remoteImage = $imageSet[0];
  $urlParts = parse_url($remoteImage);
  if (!is_array($urlParts) || !isset($urlParts['scheme'], $urlParts['host'], $urlParts['path'])) {
    $fail('The selected product has an invalid remote image URL in script.js.');
  }
  $imageQuery = [];
  parse_str($urlParts['query'] ?? '', $imageQuery);
  unset($imageQuery['auto']);
  $imageQuery['fm'] = 'jpg';
  $imageQuery['fit'] = 'crop';
  $imageQuery['w'] = 1200;
  $imageQuery['h'] = 630;
  $imageQuery['q'] = 85;
  $imageUrl = $urlParts['scheme'] . '://' . $urlParts['host'] . $urlParts['path'] . '?' . http_build_query($imageQuery, '', '&', PHP_QUERY_RFC3986);
} else {
  $fail('The selected product image set in script.js does not contain any images.');
}

$escape = static function (string $value): string {
  return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
};
$pageTitle = $itemTitle . ' | Edwin Arevalo';
$pageUrl = 'https://edwinarevalo.com/detail?item=' . rawurlencode($itemId);
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <link rel="canonical" href="<?= $escape($pageUrl) ?>" />
  <link rel="icon" type="image/png" sizes="32x32" href="/logos/favicon-32x32.png" />
  <link rel="icon" type="image/svg+xml" href="/logos/favicon.svg" />
  <link rel="apple-touch-icon" sizes="180x180" href="/logos/apple-touch-icon.png" />
  <meta name="description" content="<?= $escape($itemDescription) ?>" />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="<?= $escape($pageUrl) ?>" />
  <meta property="og:title" content="<?= $escape($pageTitle) ?>" />
  <meta property="og:description" content="<?= $escape($itemDescription) ?>" />
  <meta property="og:image" content="<?= $escape($imageUrl) ?>" />
  <meta property="og:image:secure_url" content="<?= $escape($imageUrl) ?>" />
  <meta property="og:image:type" content="<?= $escape($imageType) ?>" />
  <?php if ($imageType === 'image/jpeg'): ?>
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <?php endif; ?>
  <meta property="og:image:alt" content="<?= $escape($itemTitle) ?>" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="<?= $escape($pageTitle) ?>" />
  <meta name="twitter:description" content="<?= $escape($itemDescription) ?>" />
  <meta name="twitter:image" content="<?= $escape($imageUrl) ?>" />
  <meta name="twitter:image:alt" content="<?= $escape($itemTitle) ?>" />
  <title><?= $escape($pageTitle) ?></title>
  <link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600&family=DM+Sans:wght@400;500&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="styles.css?v=2026.11.30.1" />
  <script src="version.js"></script>
</head>
<body class="detail-page">
  <header class="site-header"><a class="brand" href="index.html#top" aria-label="Edwin Arevalo home"><span>Edwin Arevalo</span><small>Furniture · Photography · Creative Work</small></a><button class="menu-toggle" aria-label="Open navigation" aria-expanded="false">Menu</button><nav class="main-nav" aria-label="Main navigation"><a href="index.html#top">Home</a><a href="furniture.html">Furniture</a><a href="photography.html">Photography</a><a href="other-work.html">Other Work</a><a href="about.html">About</a><a class="nav-contact" href="contact.html">Contact</a></nav></header>
  <main class="detail-main"><a class="back-link" id="back-link" href="furniture.html">← Back to collection</a><section class="detail-layout"><div class="gallery"><div class="gallery-main"><div class="gallery-track" id="gallery-track"><img id="detail-image" src="" alt=""></div><button class="gallery-zoom-close" type="button" aria-label="Reset image zoom">×</button><button class="gallery-arrow gallery-prev" aria-label="Previous image">←</button><button class="gallery-arrow gallery-next" aria-label="Next image">→</button><span class="gallery-count" id="gallery-count">1 / 3</span></div><div class="gallery-thumbs" id="gallery-thumbs"></div></div><article class="detail-copy"><p class="eyebrow" id="detail-kicker">Collection</p><h1 id="detail-title">Loading...</h1><p class="detail-price" id="detail-price"></p><div class="detail-rule"></div><p class="detail-description" id="detail-description"></p><p class="detail-specs" id="detail-specs"></p><button class="button button-dark inquiry-button" type="button">Ask about this</button><p class="detail-note">No online checkout. Use the contact form for availability, custom requests, and delivery details.</p></article></section></main>
  <div class="item-inquiry-modal" id="item-inquiry-modal" hidden aria-hidden="true">
    <div class="item-inquiry-panel" role="dialog" aria-modal="true" aria-labelledby="item-inquiry-title">
      <button class="contact-modal-close item-inquiry-close" type="button" aria-label="Close inquiry form">&times;</button>
      <aside class="item-inquiry-product">
        <img id="inquiry-product-image" src="" alt="">
        <p class="eyebrow">Inquiry about</p>
        <h2 id="inquiry-product-title"></h2>
        <p id="inquiry-product-price"></p>
        <p id="inquiry-product-specs"></p>
      </aside>
      <form class="contact-form item-inquiry-form" id="contact-form" action="https://api.web3forms.com/submit" method="POST" novalidate>
        <input type="hidden" name="access_key" value="f794c809-c80a-4c20-8220-d9cdeaae482d" />
        <input type="hidden" name="subject" value="New inquiry from edwinarevalo.com" />
        <input type="hidden" name="from_name" value="Edwin Arevalo Website" />
        <input type="checkbox" name="botcheck" class="contact-botcheck" tabindex="-1" autocomplete="off" aria-hidden="true" />
        <p class="eyebrow">Contact</p>
        <h2 class="contact-title" id="item-inquiry-title">Let&rsquo;s talk about this piece</h2>
        <p class="contact-intro">Share a few details and we&rsquo;ll follow up about this item.</p>
        <label class="form-field">
          <span>What are you interested in?</span>
          <select name="interest" id="contact-interest" required>
            <option value="furniture">Furniture</option>
            <option value="photography">Photography</option>
            <option value="other">Other</option>
          </select>
        </label>
        <label class="form-field">
          <span>Desired product</span>
          <input type="text" name="desired_product" id="inquiry-desired-product" readonly />
        </label>
        <div class="form-row">
          <label class="form-field">
            <span>Name <em>*</em></span>
            <input type="text" name="name" autocomplete="name" placeholder="Your name" required />
          </label>
          <label class="form-field">
            <span>Email <em>*</em></span>
            <input type="email" name="email" autocomplete="email" placeholder="you@example.com" required />
          </label>
        </div>
        <div class="form-row">
          <label class="form-field">
            <span>Phone <small>(optional)</small></span>
            <input type="tel" name="phone" autocomplete="tel" placeholder="(optional)" />
          </label>
          <label class="form-field">
            <span>Budget range <small>(optional)</small></span>
            <input type="text" name="budget" placeholder="Enter an amount or range" />
          </label>
        </div>
        <label class="form-field">
          <span>Desired timeline</span>
          <input type="text" name="timeline" placeholder="e.g. 1&ndash;3 months or enter a date" />
        </label>
        <label class="form-field">
          <span>Project details <em>*</em></span>
          <textarea name="message" rows="4" required placeholder="Tell us what you would like to know or discuss."></textarea>
        </label>
        <button class="contact-submit" type="submit">Send inquiry <span>&rarr;</span></button>
        <p class="form-error" id="contact-form-error" hidden>Something went wrong. Please try again.</p>
      </form>
    </div>
  </div>
  <div class="contact-modal" id="contact-success-modal" hidden aria-hidden="true">
    <div class="contact-modal-panel" role="dialog" aria-modal="true" aria-labelledby="contact-modal-title">
      <button class="contact-modal-close" type="button" aria-label="Close success message">&times;</button>
      <p class="eyebrow">Thank you</p>
      <h2 class="contact-modal-title" id="contact-modal-title">Your inquiry was sent.</h2>
      <p class="contact-modal-lead">We received your message and will review the details you shared.</p>
      <p class="contact-modal-response"><strong>Average response time:</strong> 1&ndash;3 days.</p>
    </div>
  </div>
  <footer id="contact"><div class="footer-brand"><span>Edwin Arevalo</span><small>Furniture · Photography · Creative Work</small><div class="socials"><a href="index.html#contact" aria-label="Instagram">◎</a><a href="index.html#contact" aria-label="Facebook">f</a><a href="index.html#contact" aria-label="YouTube">▶</a><a href="contact.html" aria-label="Contact">✉</a></div></div><div class="footer-links"><strong>Explore</strong><a href="index.html#top">Home</a><a href="furniture.html">Furniture</a><a href="photography.html">Photography</a><a href="other-work.html">Other Work</a><a href="about.html">About</a><a href="faq.html">FAQ</a><a href="privacy.html">Privacy</a></div><div class="footer-links"><strong>Location</strong><span>Silver Spring, Maryland</span><span>Inquiries via the contact form.</span></div><div class="footer-links"><strong>Questions?</strong><span>Tell us what you are interested in and we will get back to you.</span><a class="button button-light" href="contact.html">Get in touch</a></div><p class="copyright">© 2026 Edwin Arevalo. All rights reserved.</p></footer>
  <script id="site-js"></script>
  <script>document.getElementById('site-js').src = 'script.js?v=' + ASSET_VERSION;</script>
</body>
</html>
