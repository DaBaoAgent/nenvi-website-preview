/* NENVI overseas site — lightweight interactions (no dependencies) */
(function () {
  'use strict';

  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var I18N = window.NENVI_I18N || {};
  var T = function (key, fallback) { return Object.prototype.hasOwnProperty.call(I18N, key) ? I18N[key] : fallback; };

  // Scroll progress bar + back-to-top
  var progress = document.createElement('div');
  progress.className = 'scroll-progress';
  progress.setAttribute('aria-hidden', 'true');
  document.body.appendChild(progress);

  var backTop = document.createElement('button');
  backTop.className = 'back-top';
  backTop.type = 'button';
  backTop.setAttribute('aria-label', T('backToTop', 'Back to top'));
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
      toggle.setAttribute('aria-label', open ? T('closeMenu', 'Close menu') : T('openMenu', 'Open menu'));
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

  // R9 / R14.3 hero brand film — muted autoplay when scrolled into view (all viewports);
  // pauses off-screen and respects prefers-reduced-motion (click-to-play fallback).
  var film = document.querySelector('[data-hero-film]');
  if (film) {
    var filmVideo = film.querySelector('.hero-film__video');
    var filmToggle = film.querySelector('[data-hero-film-toggle]');
    var filmSound = film.querySelector('[data-hero-film-sound]');
    var filmBar = film.querySelector('[data-hero-film-progress]');
    var filmFrame = film.querySelector('.hero-film__frame');
    var filmSrc = filmVideo ? filmVideo.getAttribute('data-src') : '';
    if (filmVideo && filmToggle && filmSound && filmFrame && filmSrc) {
      var filmState = 'idle';
      var filmLoaded = false;
      var filmUserPaused = false;
      var filmInView = false;
      var filmAutoScheduled = false;
      var filmConn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
      var filmReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
      var filmSaveData = function () {
        return !!(filmConn && (filmConn.saveData || /(^|-)2g$/.test(filmConn.effectiveType || '')));
      };
      var canAutoFilm = function () { return !filmReduced.matches && !filmSaveData(); };

      var drawFilmBar = function () {
        if (!filmBar) { return; }
        var d = filmVideo.duration;
        if (!d || !isFinite(d)) { d = 30; }
        var p = Math.min(Math.max(filmVideo.currentTime / d, 0), 1);
        filmBar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      };
      // Progress bar is driven by the video's own timeupdate event (~4 Hz) instead of a rAF loop
      var setFilm = function (state) {
        filmState = state;
        film.setAttribute('data-film-state', state);
        filmToggle.hidden = false;
        var playing = state === 'playing';
        filmToggle.setAttribute('aria-label', playing ? T('pauseFilm', 'Pause NENVI brand film') : T('playFilm', 'Play NENVI brand film'));
        var started = state === 'playing' || state === 'paused' || state === 'loading';
        filmSound.hidden = !started;
      };
      var filmPlay = function () {
        if (!filmLoaded) {
          filmVideo.src = filmSrc;
          filmLoaded = true;
        }
        setFilm('loading');
        var p = filmVideo.play();
        if (p && typeof p.then === 'function') {
          p.catch(function () { if (filmState !== 'playing') { setFilm('blocked'); } });
        }
      };
      filmVideo.addEventListener('playing', function () {
        filmUserPaused = false;
        setFilm('playing');
        drawFilmBar();
      });
      filmVideo.addEventListener('pause', function () {
        if (filmState === 'playing') { setFilm('paused'); }
        drawFilmBar();
      });
      filmVideo.addEventListener('timeupdate', drawFilmBar);
      filmVideo.addEventListener('loadedmetadata', drawFilmBar);
      filmVideo.addEventListener('error', function () { setFilm('error'); });

      filmToggle.addEventListener('click', function () {
        if (filmState === 'playing') {
          filmUserPaused = true;
          filmVideo.pause();
          setFilm('paused');
        } else {
          filmUserPaused = false;
          filmPlay();
        }
      });
      filmSound.addEventListener('click', function () {
        var turnOn = filmVideo.muted;
        filmVideo.muted = !turnOn;
        film.setAttribute('data-sound', turnOn ? 'on' : 'off');
        filmSound.setAttribute('aria-pressed', turnOn ? 'true' : 'false');
        filmSound.setAttribute('aria-label', turnOn ? T('soundOff', 'Turn sound off') : T('soundOn', 'Turn sound on'));
        if (turnOn && filmState !== 'playing') {
          filmUserPaused = false;
          filmPlay();
        }
      });
      filmVideo.addEventListener('click', function () { filmToggle.click(); });

      // Autoplay only when the film is on screen: start on first entry, pause off-screen, resume on return
      var filmAutoStart = function () {
        if (canAutoFilm() && filmInView && !document.hidden && filmState === 'idle') { filmPlay(); }
      };
      var filmScheduleAuto = function () {
        if (filmAutoScheduled) { return; }
        filmAutoScheduled = true;
        var run = function () {
          filmAutoScheduled = false;
          if ('requestIdleCallback' in window) { window.requestIdleCallback(filmAutoStart, { timeout: 1800 }); }
          else { window.setTimeout(filmAutoStart, 900); }
        };
        if (document.readyState === 'complete') { run(); }
        else { window.addEventListener('load', run, { once: true }); }
      };
      var filmResumeIfAuto = function () {
        if (filmState === 'paused' && filmInView && !document.hidden && !filmUserPaused && canAutoFilm()) { filmPlay(); }
      };
      if ('IntersectionObserver' in window) {
        var filmIO = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            filmInView = entry.isIntersecting;
            if (!filmInView) {
              if (filmState === 'playing') { filmVideo.pause(); }
            } else if (!filmUserPaused && canAutoFilm()) {
              if (filmState === 'idle') { filmScheduleAuto(); }
              else { filmResumeIfAuto(); }
            }
          });
        }, { threshold: 0.2 });
        filmIO.observe(film);
      } else {
        filmInView = true;
        filmScheduleAuto();
      }
      document.addEventListener('visibilitychange', function () {
        if (document.hidden) {
          if (filmState === 'playing') { filmVideo.pause(); }
        } else if (!filmUserPaused && canAutoFilm()) {
          if (filmState === 'idle' && filmInView) { filmScheduleAuto(); }
          else { filmResumeIfAuto(); }
        }
      });

      var filmModeChange = function () {
        if (!canAutoFilm() && filmState === 'playing' && !filmUserPaused) {
          filmUserPaused = true;
          filmVideo.pause();
        }
        if (!filmReduced.matches && !filmSaveData() && filmState === 'idle' && filmInView) { filmScheduleAuto(); }
      };
      if (filmReduced.addEventListener) { filmReduced.addEventListener('change', filmModeChange); }
      else if (filmReduced.addListener) { filmReduced.addListener(filmModeChange); }

      // Reveal the play control immediately (reduced motion, Save-Data and blocked-autoplay fallbacks)
      setFilm('idle');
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

  // Contact form — validates required fields, builds a pre-filled email to the sales inbox
  var form = document.querySelector('#contact-form');
  if (form) {
    var params = new URLSearchParams(window.location.search);
    var product = params.get('product');
    var item = params.get('item');
    var intent = params.get('intent');
    var select = form.querySelector('#field-product');
    var message = form.querySelector('#field-message');

    if (product && select) {
      var hasOption = Array.prototype.some.call(select.options, function (opt) { return opt.value === product; });
      if (hasOption) { select.value = product; }
    }
    if (item && message && !message.value) {
      message.value = T('prefillItem', "Hello, I'd like to learn more about {item}. Please share specifications, sample availability and lead time.").replace('{item}', item);
    }
    if (intent && message && !message.value) {
      if (intent === 'sample') { message.value = T('prefillSample', "Hello, I'd like to request samples for evaluation. Please share sample availability and lead time."); }
      else if (intent === 'quote') { message.value = T('prefillQuote', "Hello, I'd like a quotation for the following items. Please share pricing and lead time."); }
    }

    var status = form.querySelector('.form-status');
    var messages = {
      name: T('msgName', 'Please enter your name.'),
      company: T('msgCompany', 'Please enter your company name.'),
      email: T('msgEmail', 'Please enter your email address.'),
      country: T('msgCountry', 'Please enter your country or region.'),
      phone: T('msgPhone', 'Please enter a valid phone number (6–15 digits; spaces, + and - allowed).'),
      product: T('msgProduct', 'Please choose a product series or service.'),
      message: T('msgMessage', 'Please tell us what you need (at least 10 characters).'),
      privacy: T('msgPrivacy', 'Please tick the box so we may respond to your inquiry.')
    };
    var checkField = function (field) {
      var msg = '';
      var name = field.name;
      var isCheck = field.type === 'checkbox';
      var val = isCheck ? field.checked : (field.value || '').trim();
      if (field.required && !val) {
        msg = messages[name] || T('msgRequired', 'This field is required.');
      } else if (field.id === 'field-email' && val && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val)) {
        msg = T('msgEmailInvalid', 'Please enter a valid email address, e.g. name@company.com.');
      } else if (field.id === 'field-phone' && val) {
        var digits = val.replace(/\D/g, '');
        if (!/^[0-9+()\-\s]+$/.test(val) || digits.length < 6 || digits.length > 15) {
          msg = messages.phone;
        }
      } else if (field.id === 'field-message' && val && val.length < 10) {
        msg = messages.message;
      }
      var wrap = field.closest ? field.closest('.form-field') : null;
      var err = wrap ? wrap.querySelector('.field-error') : null;
      if (wrap) { wrap.classList.toggle('form-field--invalid', !!msg); }
      if (err) { err.textContent = msg; }
      if (msg) { field.setAttribute('aria-invalid', 'true'); } else { field.removeAttribute('aria-invalid'); }
      return !msg;
    };
    var requiredFields = Array.prototype.slice.call(form.querySelectorAll('[required]'));
    requiredFields.forEach(function (f) {
      f.addEventListener('blur', function () { if ((f.value || '').trim() || f.type === 'checkbox') { checkField(f); } });
      f.addEventListener('input', function () { if (f.getAttribute('aria-invalid') === 'true') { checkField(f); } });
      f.addEventListener('change', function () { if (f.getAttribute('aria-invalid') === 'true' || f.type === 'checkbox') { checkField(f); } });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var firstInvalid = null;
      requiredFields.forEach(function (f) {
        if (!checkField(f) && !firstInvalid) { firstInvalid = f; }
      });
      if (firstInvalid) {
        if (status) {
          status.className = 'form-status is-visible is-error';
          status.textContent = T('formCheck', 'Please check the highlighted fields above, then try again.');
        }
        firstInvalid.focus();
        return;
      }
      var data = new FormData(form);
      var get = function (k) { return (data.get(k) || '').toString().trim(); };
      var chosen = select ? select.options[select.selectedIndex].text : get('product');
      var phoneFull = (get('phone_code') + ' ' + get('phone')).trim();
      var subject = 'Website inquiry: ' + (get('product') === 'general' || !get('product') ? 'General' : chosen) + ' — ' + (get('company') || get('name'));
      var bodyLines = [
        'Name: ' + get('name'),
        'Company: ' + get('company'),
        'Email: ' + get('email'),
        'Phone / WhatsApp: ' + phoneFull,
        'Country: ' + get('country'),
        'Product series / service: ' + chosen,
        'Quantity: ' + (get('quantity') || '-'),
        '',
        'Message:',
        get('message'),
        '',
        'Privacy consent: Yes — agreed that NENVI may use these details to respond to this inquiry.',
        '— Sent from the NENVI website inquiry form'
      ];
      var href = 'mailto:Lily@nenghuiclean.com?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(bodyLines.join('\n'));

      if (status) {
        status.className = 'form-status is-visible is-ok';
        status.textContent = T('formThanks', 'Thanks — your email app should now open with this inquiry ready to send. If nothing opens, please email Lily@nenghuiclean.com, call +86 512 6871 1500, or message us on WhatsApp at +86 138 1525 2522.');
      }
      window.location.href = href;
    });
  }

  // R9 site search — native <dialog> + prebuilt JSON index, loaded on first open
  var searchDialog = document.getElementById('site-search');
  var searchOpeners = Array.prototype.slice.call(document.querySelectorAll('[data-search-open]'));
  if (searchDialog && searchOpeners.length && typeof searchDialog.showModal === 'function') {
    var searchInput = searchDialog.querySelector('#site-search-input');
    var searchResults = searchDialog.querySelector('#site-search-results');
    var searchHint = searchDialog.querySelector('#site-search-hint');
    var searchStatus = searchDialog.querySelector('#site-search-status');
    var searchClose = searchDialog.querySelector('[data-search-close]');
    var searchBase = searchDialog.getAttribute('data-search-base') || '/';
    var searchIndexUrl = searchDialog.getAttribute('data-search-index');
    var searchData = null;
    var searchRequested = false;
    var searchLastFocus = null;
    var searchTimer = null;

    var loadSearchIndex = function () {
      if (searchData || searchRequested) { return; }
      searchRequested = true;
      fetch(searchIndexUrl).then(function (r) {
        if (!r.ok) { throw new Error('search index ' + r.status); }
        return r.json();
      }).then(function (data) {
        searchData = Array.isArray(data) ? data : [];
        if (searchInput && searchInput.value.trim().length >= 2) { runSearch(); }
      }).catch(function () {
        searchRequested = false;
        if (searchHint) {
          searchHint.hidden = false;
          searchHint.textContent = T('searchUnavailable', 'Search is not available right now. Browse Products from the menu, or email Lily@nenghuiclean.com.');
        }
      });
    };

    var escapeSearchRe = function (s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); };
    var highlightText = function (text, tokens) {
      var frag = document.createDocumentFragment();
      if (!tokens.length || !text) { frag.appendChild(document.createTextNode(text || '')); return frag; }
      var re = new RegExp('(' + tokens.map(escapeSearchRe).join('|') + ')', 'gi');
      var last = 0;
      var m;
      while ((m = re.exec(text)) !== null) {
        if (m.index > last) { frag.appendChild(document.createTextNode(text.slice(last, m.index))); }
        var mark = document.createElement('mark');
        mark.textContent = m[0];
        frag.appendChild(mark);
        last = m.index + m[0].length;
        if (m[0].length === 0) { re.lastIndex++; }
      }
      if (last < text.length) { frag.appendChild(document.createTextNode(text.slice(last))); }
      return frag;
    };

    var runSearch = function () {
      if (!searchData) { return; }
      var raw = (searchInput.value || '').trim();
      var q = raw.toLowerCase();
      searchResults.textContent = '';
      if (q.length < 2) {
        if (searchHint) { searchHint.hidden = false; }
        if (searchStatus) { searchStatus.textContent = ''; }
        return;
      }
      if (searchHint) { searchHint.hidden = true; }
      var tokens = q.split(/\s+/).filter(Boolean).slice(0, 5);
      var hits = [];
      searchData.forEach(function (item, i) {
        var title = (item.t || '').toLowerCase();
        var kind = (item.k || '').toLowerCase();
        var heads = (item.h || '').toLowerCase();
        var desc = (item.d || '').toLowerCase();
        var hay = title + ' ' + kind + ' ' + heads + ' ' + desc;
        var ok = tokens.every(function (t) { return hay.indexOf(t) !== -1; });
        if (!ok) { return; }
        var score = 0;
        tokens.forEach(function (t) {
          if (title.indexOf(t) !== -1) { score += 8; }
          if (kind.indexOf(t) !== -1) { score += 3; }
          if (heads.indexOf(t) !== -1) { score += 3; }
          if (desc.indexOf(t) !== -1) { score += 2; }
        });
        hits.push({ item: item, score: score, idx: i });
      });
      hits.sort(function (a, b) { return b.score - a.score || a.idx - b.idx; });
      hits = hits.slice(0, 8);
      if (searchStatus) {
        searchStatus.textContent = hits.length
          ? T('searchResults', '{n} results for {q}').replace('{n}', hits.length).replace('{q}', raw)
          : T('searchNoResults', 'No results for {q}').replace('{q}', raw);
      }
      if (!hits.length) {
        var empty = document.createElement('p');
        empty.className = 'search-dialog__empty';
        empty.appendChild(document.createTextNode(T('searchEmpty', 'No pages match “{q}”. Try “wipe”, “ESD”, “garment” — or email ').replace('{q}', raw)));
        var mail = document.createElement('a');
        mail.href = 'mailto:Lily@nenghuiclean.com';
        mail.textContent = 'Lily@nenghuiclean.com';
        empty.appendChild(mail);
        empty.appendChild(document.createTextNode('.'));
        searchResults.appendChild(empty);
        return;
      }
      var ul = document.createElement('ul');
      ul.className = 'search-results';
      hits.forEach(function (hit) {
        var li = document.createElement('li');
        var a = document.createElement('a');
        a.href = searchBase + (hit.item.u || '');
        var k = document.createElement('span');
        k.className = 'search-results__k';
        k.textContent = hit.item.k || T('page', 'Page');
        var t = document.createElement('span');
        t.className = 'search-results__t';
        t.appendChild(highlightText(hit.item.t || '', tokens));
        var d = document.createElement('span');
        d.className = 'search-results__d';
        d.appendChild(highlightText(hit.item.d || '', tokens));
        a.appendChild(k);
        a.appendChild(t);
        a.appendChild(d);
        li.appendChild(a);
        ul.appendChild(li);
      });
      searchResults.appendChild(ul);
    };

    var openSearch = function (opener) {
      searchLastFocus = opener || document.activeElement;
      if (document.body.classList.contains('nav-open') && toggle && typeof setNavState === 'function') {
        setNavState(false);
      }
      searchDialog.showModal();
      if (searchInput) {
        searchInput.focus();
        searchInput.select();
      }
      loadSearchIndex();
    };

    searchOpeners.forEach(function (btn) {
      btn.hidden = false;
      btn.addEventListener('click', function () { openSearch(btn); });
    });
    if (searchInput) {
      searchInput.addEventListener('input', function () {
        window.clearTimeout(searchTimer);
        searchTimer = window.setTimeout(runSearch, 70);
      });
      searchInput.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown') {
          var first = searchResults.querySelector('a');
          if (first) { e.preventDefault(); first.focus(); }
        } else if (e.key === 'Enter') {
          var go = searchResults.querySelector('a');
          if (go) { e.preventDefault(); window.location.href = go.href; }
        }
      });
    }
    searchResults.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') { return; }
      var links = Array.prototype.slice.call(searchResults.querySelectorAll('a'));
      var idx = links.indexOf(document.activeElement);
      if (idx === -1) { return; }
      e.preventDefault();
      if (e.key === 'ArrowDown' && idx < links.length - 1) { links[idx + 1].focus(); }
      if (e.key === 'ArrowUp') {
        if (idx === 0) { searchInput.focus(); } else { links[idx - 1].focus(); }
      }
    });
    if (searchClose) { searchClose.addEventListener('click', function () { searchDialog.close(); }); }
    searchDialog.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); searchDialog.close(); }
    });
    searchDialog.addEventListener('click', function (e) { if (e.target === searchDialog) { searchDialog.close(); } });
    searchDialog.addEventListener('close', function () {
      if (searchLastFocus && typeof searchLastFocus.focus === 'function') { searchLastFocus.focus(); }
    });
    document.addEventListener('keydown', function (e) {
      var tag = ((e.target && e.target.tagName) || '').toLowerCase();
      var typing = tag === 'input' || tag === 'textarea' || tag === 'select' || !!(e.target && e.target.isContentEditable);
      if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        if (searchDialog.open) { searchDialog.close(); } else { openSearch(searchOpeners[0]); }
      } else if (!searchDialog.open && !typing && !e.ctrlKey && !e.metaKey && !e.altKey && e.key === '/') {
        e.preventDefault();
        openSearch(searchOpeners[0]);
      }
    });
    // Deep link: /?q=wipe opens the search dialog with the query (matches the WebSite SearchAction)
    var initialQuery = new URLSearchParams(window.location.search).get('q');
    if (initialQuery && searchInput) {
      searchInput.value = initialQuery;
      openSearch(searchOpeners[0]);
    }
  }

  // R14 home hero carousel — 3 slides; desktop autoplay, no autoplay at <=960px
  var hc = document.querySelector('[data-hc-carousel]');
  if (hc) {
    var hcSlides = Array.prototype.slice.call(hc.querySelectorAll('[data-hc-slide]'));
    var hcGoButtons = Array.prototype.slice.call(hc.querySelectorAll('[data-hc-go]'));
    var hcTabs = Array.prototype.slice.call(hc.querySelectorAll('.hc-tab'));
    var hcDots = Array.prototype.slice.call(hc.querySelectorAll('.hc-dot'));
    var hcPrev = hc.querySelector('[data-hc-prev]');
    var hcNext = hc.querySelector('[data-hc-next]');
    var hcCount = hc.querySelector('[data-hc-count]');
    var hcIndex = 0;
    var hcTimer = null;
    var HC_DELAY = 6500;
    var hcSmall = window.matchMedia ? window.matchMedia('(max-width: 960px)') : { matches: false };
    var hcCanAutoplay = function () { return !reducedMotion && !hcSmall.matches && hcSlides.length > 1; };
    var hcStop = function () { if (hcTimer) { window.clearInterval(hcTimer); hcTimer = null; } };
    var hcStart = function () {
      hcStop();
      if (hcCanAutoplay()) { hcTimer = window.setInterval(function () { hcShow(hcIndex + 1, true); }, HC_DELAY); }
    };
    var hcShow = function (next, auto) {
      if (!hcSlides.length) { return; }
      hcIndex = (next + hcSlides.length) % hcSlides.length;
      hcSlides.forEach(function (slide, n) {
        var on = n === hcIndex;
        slide.classList.toggle('is-active', on);
        slide.setAttribute('aria-hidden', on ? 'false' : 'true');
      });
      hcTabs.forEach(function (tab, n) {
        var on = n === hcIndex;
        tab.classList.toggle('is-active', on);
        if (on) { tab.setAttribute('aria-current', 'true'); } else { tab.removeAttribute('aria-current'); }
      });
      hcDots.forEach(function (dot, n) { dot.classList.toggle('is-active', n === hcIndex); });
      if (hcCount) { hcCount.textContent = ('0' + (hcIndex + 1)).slice(-2) + ' / ' + ('0' + hcSlides.length).slice(-2); }
      if (!auto) { hcStart(); }
    };
    hcGoButtons.forEach(function (btn) {
      btn.addEventListener('click', function () { hcShow(parseInt(btn.getAttribute('data-hc-go'), 10) || 0); });
    });
    if (hcPrev) { hcPrev.addEventListener('click', function () { hcShow(hcIndex - 1); }); }
    if (hcNext) { hcNext.addEventListener('click', function () { hcShow(hcIndex + 1); }); }
    hc.addEventListener('mouseenter', hcStop);
    hc.addEventListener('mouseleave', hcStart);
    hc.addEventListener('focusin', hcStop);
    hc.addEventListener('focusout', hcStart);
    document.addEventListener('visibilitychange', function () { if (document.hidden) { hcStop(); } else { hcStart(); } });
    var hcTouchX = null;
    hc.addEventListener('touchstart', function (e) { hcTouchX = e.touches && e.touches[0] ? e.touches[0].clientX : null; }, { passive: true });
    hc.addEventListener('touchend', function (e) {
      if (hcTouchX === null || !e.changedTouches || !e.changedTouches[0]) { return; }
      var dx = e.changedTouches[0].clientX - hcTouchX;
      hcTouchX = null;
      if (Math.abs(dx) > 44) { hcShow(hcIndex + (dx < 0 ? 1 : -1)); }
    }, { passive: true });
    if (hcSmall.addEventListener) { hcSmall.addEventListener('change', hcStart); } else if (hcSmall.addListener) { hcSmall.addListener(hcStart); }
    hcShow(0, true);
    hcStart();
  }
})();