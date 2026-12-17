/* NENVI overseas site — lightweight interactions (no dependencies) */
(function () {
  'use strict';

  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Scroll progress bar + back-to-top
  var progress = document.createElement('div');
  progress.className = 'scroll-progress';
  progress.setAttribute('aria-hidden', 'true');
  document.body.appendChild(progress);

  var backTop = document.createElement('button');
  backTop.className = 'back-top';
  backTop.type = 'button';
  backTop.setAttribute('aria-label', 'Back to top');
  backTop.innerHTML = '<svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M10 16V4M4.5 9.5 10 4l5.5 5.5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  document.body.appendChild(backTop);
  backTop.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
  });

  // Header state, progress and back-to-top on scroll (rAF throttled)
  var header = document.querySelector('.site-header');
  var ticking = false;
  var updateScroll = function () {
    var y = window.scrollY || window.pageYOffset || 0;
    if (header) { header.classList.toggle('is-scrolled', y > 8); }
    var max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.transform = 'scaleX(' + (max > 0 ? Math.min(y / max, 1) : 0).toFixed(4) + ')';
    backTop.classList.toggle('is-visible', y > 620);
    ticking = false;
  };
  var onScroll = function () {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(updateScroll);
    }
  };
  updateScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });

  // Mobile navigation
  var toggle = document.querySelector('.nav-toggle');
  var mobileNav = document.querySelector('.mobile-nav');
  if (toggle && mobileNav) {
    var setNavState = function (open) {
      document.body.classList.toggle('nav-open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    };
    toggle.addEventListener('click', function () {
      setNavState(!document.body.classList.contains('nav-open'));
    });
    mobileNav.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        setNavState(false);
      });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && document.body.classList.contains('nav-open')) {
        setNavState(false);
        toggle.focus();
      }
    });
  }

  // Hero slider — slow editorial crossfade with Ken Burns motion
  var hero = document.querySelector('[data-hero-slider]');
  if (hero) {
    var slides = Array.prototype.slice.call(hero.querySelectorAll('.hero__slide'));
    var dots = Array.prototype.slice.call(hero.querySelectorAll('.hero__dot'));
    var caption = hero.querySelector('.hero__caption');
    var capKicker = hero.querySelector('.hero__caption-kicker');
    var capStrong = hero.querySelector('[data-cap-strong]');
    var capText = hero.querySelector('[data-cap-text]');
    var heroCopy = [
      { kicker: '01 · Cleanroom consumables', strong: '5,000+', text: 'specifications across 300+ product categories, made and tested in-house.' },
      { kicker: '02 · Static control', strong: 'ESD control', text: 'Ionizers, grounding, mats and testers — one stack from bench to production line.' },
      { kicker: '03 · In-house manufacturing', strong: 'Suzhou base', text: 'Spinning, weaving, finishing and in-house testing, controlled end to end since 2007.' }
    ];
    var current = 0;
    var timer = null;
    var paused = false;

    var showSlide = function (index) {
      current = (index + slides.length) % slides.length;
      slides.forEach(function (img, i) {
        img.classList.toggle('is-active', i === current);
        if (i !== current) { img.classList.remove('is-active'); }
      });
      dots.forEach(function (dot, i) {
        var on = i === current;
        dot.classList.toggle('is-active', on);
        dot.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      var copy = heroCopy[current];
      if (copy && caption) {
        if (capKicker) { capKicker.textContent = copy.kicker; }
        if (capStrong) { capStrong.textContent = copy.strong; }
        if (capText) { capText.textContent = copy.text; }
        caption.classList.remove('is-switching');
        void caption.offsetWidth;
        caption.classList.add('is-switching');
      }
    };
    var startTimer = function () {
      if (reducedMotion || slides.length < 2) { return; }
      if (timer) { window.clearInterval(timer); }
      timer = window.setInterval(function () {
        if (!paused && !document.hidden) { showSlide(current + 1); }
      }, 6500);
    };

    dots.forEach(function (dot, i) {
      dot.addEventListener('click', function () {
        showSlide(i);
        startTimer();
      });
    });
    hero.addEventListener('mouseenter', function () { paused = true; });
    hero.addEventListener('mouseleave', function () { paused = false; });
    hero.addEventListener('focusin', function () { paused = true; });
    hero.addEventListener('focusout', function () { paused = false; });
    if (slides.length > 1) {
      showSlide(0);
      startTimer();
    }
  }

  // Animated stat counters
  var counters = Array.prototype.slice.call(document.querySelectorAll('[data-count]'));
  if (counters.length) {
    var renderCount = function (el, value) {
      var suffix = el.getAttribute('data-suffix') || '';
      var target = parseInt(el.getAttribute('data-count'), 10);
      var rounded = Math.round(value);
      var text = target === 2007 ? String(rounded) : rounded.toLocaleString('en-US');
      el.innerHTML = text + (suffix ? '<span>' + suffix + '</span>' : '');
    };
    var animateCount = function (el) {
      var target = parseInt(el.getAttribute('data-count'), 10);
      if (isNaN(target)) { return; }
      if (reducedMotion) { renderCount(el, target); return; }
      var start = target === 2007 ? 1997 : 0;
      var duration = 1650;
      var started = null;
      var step = function (ts) {
        if (started === null) { started = ts; }
        var p = Math.min((ts - started) / duration, 1);
        var eased = 1 - Math.pow(1 - p, 3);
        renderCount(el, start + (target - start) * eased);
        if (p < 1) { window.requestAnimationFrame(step); }
        else { renderCount(el, target); }
      };
      window.requestAnimationFrame(step);
    };
    if ('IntersectionObserver' in window) {
      var counterObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            animateCount(entry.target);
            counterObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.45 });
      counters.forEach(function (el) { counterObserver.observe(el); });
    } else {
      counters.forEach(function (el) {
        renderCount(el, parseInt(el.getAttribute('data-count'), 10) || 0);
      });
    }
  }

  // Reveal on scroll
  var revealEls = document.querySelectorAll('.reveal');
  if (revealEls.length) {
    if ('IntersectionObserver' in window && !reducedMotion) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      }, { rootMargin: '0px 0px -7% 0px', threshold: 0.06 });
      revealEls.forEach(function (el) { io.observe(el); });
    } else {
      revealEls.forEach(function (el) { el.classList.add('is-visible'); });
    }
  }

  // FAQ: keep one open per list
  document.querySelectorAll('.faq-list').forEach(function (list) {
    var items = list.querySelectorAll('details.faq-item');
    items.forEach(function (item) {
      item.addEventListener('toggle', function () {
        if (item.open) {
          items.forEach(function (other) {
            if (other !== item && other.open) { other.open = false; }
          });
        }
      });
    });
  });

  // Contact form — builds a pre-filled email to the sales inbox
  var form = document.querySelector('#contact-form');
  if (form) {
    var params = new URLSearchParams(window.location.search);
    var product = params.get('product');
    var item = params.get('item');
    var select = form.querySelector('#field-product');
    var message = form.querySelector('#field-message');

    if (product && select) {
      var hasOption = Array.prototype.some.call(select.options, function (opt) { return opt.value === product; });
      if (hasOption) { select.value = product; }
    }
    if (item && message && !message.value) {
      message.value = "Hello, I'd like to learn more about " + item + ". Please share specifications, sample availability and lead time.";
    }

    var status = form.querySelector('.form-status');

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }
      var data = new FormData(form);
      var get = function (k) { return (data.get(k) || '').toString().trim(); };
      var chosen = select ? select.options[select.selectedIndex].text : get('product');
      var subject = 'Website inquiry: ' + (get('product') === 'general' || !get('product') ? 'General' : chosen) + ' — ' + (get('company') || get('name'));
      var bodyLines = [
        'Name: ' + get('name'),
        'Company: ' + get('company'),
        'Email: ' + get('email'),
        'Country: ' + (get('country') || '-'),
        'Product / Product line: ' + chosen,
        'Quantity: ' + (get('quantity') || '-'),
        '',
        'Message:',
        get('message'),
        '',
        '— Sent from the NENVI website inquiry form'
      ];
      var href = 'mailto:Lily@nenghuiclean.com?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(bodyLines.join('\n'));

      if (status) {
        status.className = 'form-status is-visible is-ok';
        status.textContent = 'Thanks — your email app should now open with this inquiry ready to send. If nothing opens, please email Lily@nenghuiclean.com directly or call +86 512 6871 1500.';
      }
      window.location.href = href;
    });
  }
})();