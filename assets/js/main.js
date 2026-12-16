/* NENVI overseas site — lightweight interactions (no dependencies) */
(function () {
  'use strict';

  // Header shadow on scroll
  var header = document.querySelector('.site-header');
  if (header) {
    var onScroll = function () {
      header.classList.toggle('is-scrolled', window.scrollY > 8);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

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

  // Reveal on scroll
  var revealEls = document.querySelectorAll('.reveal');
  if (revealEls.length) {
    if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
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