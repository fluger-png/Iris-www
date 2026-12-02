(function () {
  function init(root) {
    if (root.dataset.partnerInitialized) return;
    root.dataset.partnerInitialized = 'true';
    var form = root.querySelector('.pp-form');
    root.querySelectorAll('[data-partner-edition]').forEach(function (link) {
      link.addEventListener('click', function () {
        if (!form) return;
        var edition = form.querySelector('[data-partner-edition-input]');
        var role = form.querySelector('select[name="contact[collaboration_type]"]');
        if (edition) edition.value = link.dataset.partnerEdition;
        if (role) role.value = link.dataset.partnerRole;
        var name = form.querySelector('input[name="contact[name]"]');
        if (name) requestAnimationFrame(function () { name.focus({ preventScroll: true }); });
      });
    });

    var website = form && form.querySelector('input[name="contact[website]"]');
    if (website) {
      website.addEventListener('blur', function () {
        var value = website.value.trim();
        if (value && !/^[a-z][a-z0-9+.-]*:/i.test(value)) value = 'https://' + value;
        website.value = value;
      });
    }
    var success = root.querySelector('[data-partner-success]');
    if (success) {
      success.focus({ preventScroll: true });
      success.scrollIntoView({ block: 'center' });
    }

    root.querySelectorAll('[data-partner-proof]').forEach(function (card) {
      var image = card.querySelector('[data-partner-banner]');
      var fallback = image.dataset.fallbackSrc;
      function loadImage(url) {
        if (!url) return;
        image.loading = 'eager';
        image.fetchPriority = 'low';
        image.onload = function () { image.hidden = false; };
        image.onerror = function () {
          if (url !== fallback) loadImage(fallback);
        };
        image.src = url;
      }
      if (image.hasAttribute('data-partner-banner-fixed')) {
        loadImage(fallback);
        return;
      }
      var controller = new AbortController();
      var timeout = setTimeout(function () { controller.abort(); }, 3500);
      fetch('/apps/iris/collection-presentation?handle=' + encodeURIComponent(card.dataset.partnerProof), {
        headers: { Accept: 'application/json' }, signal: controller.signal
      })
        .then(function (response) { if (!response.ok) throw new Error('presentation_unavailable'); return response.json(); })
        .then(function (data) {
          if (typeof data.product_url === 'string' && /^\/products\/[a-z0-9-]+$/.test(data.product_url)) {
            if (card.matches('a')) card.href = data.product_url;
            card.querySelectorAll('[data-partner-proof-link]').forEach(function (link) { link.href = data.product_url; });
          }
          loadImage(typeof data.banner_url === 'string' && /^https:\/\//.test(data.banner_url) ? data.banner_url : fallback);
        })
        .catch(function () { loadImage(fallback); })
        .finally(function () { clearTimeout(timeout); });
    });

    var track = root.querySelector('[data-partner-proof-track]');
    if (track) {
      var controls = root.querySelector('[data-partner-proof-controls]');
      var previous = root.querySelector('[data-partner-proof-prev]');
      var next = root.querySelector('[data-partner-proof-next]');
      function updateTrack() {
        var maximum = Math.max(0, track.scrollWidth - track.clientWidth);
        controls.hidden = maximum <= 2 || window.matchMedia('(max-width: 749px)').matches;
        track.tabIndex = maximum > 2 ? 0 : -1;
        previous.disabled = track.scrollLeft <= 2;
        next.disabled = track.scrollLeft >= maximum - 2;
      }
      function scrollToCard(left) {
        track.scrollTo({ left: left, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      }
      function cardStep() {
        var card = track.firstElementChild;
        return card ? card.getBoundingClientRect().width + (parseFloat(getComputedStyle(track).columnGap) || 0) : 0;
      }
      previous.addEventListener('click', function () { scrollToCard(track.scrollLeft - cardStep()); });
      next.addEventListener('click', function () { scrollToCard(track.scrollLeft + cardStep()); });
      track.addEventListener('scroll', updateTrack, { passive: true });
      track.addEventListener('keydown', function (event) {
        if (event.target !== track || ['ArrowLeft', 'ArrowRight', 'Home', 'End'].indexOf(event.key) === -1) return;
        event.preventDefault();
        if (event.key === 'Home') scrollToCard(0);
        else if (event.key === 'End') scrollToCard(track.scrollWidth);
        else scrollToCard(track.scrollLeft + (event.key === 'ArrowRight' ? cardStep() : -cardStep()));
      });
      if (window.ResizeObserver) new ResizeObserver(updateTrack).observe(track);
      if (window.MutationObserver) new MutationObserver(updateTrack).observe(track, { childList: true });
      updateTrack();
    }

    var video = root.querySelector('.pp-hero__video');
    var toggle = root.querySelector('[data-partner-video-toggle]');
    if (video && toggle) {
      var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
      video.controls = false;
      toggle.hidden = false;
      function renderVideoState() {
        var label = video.paused ? 'Play video' : 'Pause video';
        toggle.setAttribute('aria-label', label);
        toggle.title = label;
        toggle.querySelector('[data-partner-play]').hidden = !video.paused;
        toggle.querySelector('[data-partner-pause]').hidden = video.paused;
      }
      toggle.addEventListener('click', function () {
        if (video.paused) video.play().catch(renderVideoState);
        else video.pause();
      });
      video.addEventListener('play', renderVideoState);
      video.addEventListener('pause', renderVideoState);
      if (!reducedMotion.matches) video.play().catch(renderVideoState);
      renderVideoState();
    }
  }
  function initWithin(container) {
    container.querySelectorAll('[data-iris-partner-program]').forEach(init);
  }
  initWithin(document);
  document.addEventListener('shopify:section:load', function (event) { initWithin(event.target); });
})();
