// ============================================================
// SOLARKIT CENTRAL — SITE INTERACTIONS
// ============================================================

document.addEventListener('DOMContentLoaded', function () {

  /* ---------------------------------------------------- navbar state */
  const navbar = document.querySelector('.navbar');
  if (navbar) {
    const onScroll = () => navbar.classList.toggle('scrolled', window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* --------------------------------------------------- mobile menu */
  const mobileToggle = document.querySelector('.mobile-toggle');
  const navLinks = document.getElementById('navLinks');

  if (mobileToggle && navLinks) {
    const setMenu = (open) => {
      navLinks.classList.toggle('active', open);
      mobileToggle.classList.toggle('is-open', open);
      mobileToggle.setAttribute('aria-expanded', String(open));
    };

    mobileToggle.addEventListener('click', function () {
      setMenu(this.getAttribute('aria-expanded') !== 'true');
    });

    navLinks.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () { setMenu(false); });
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setMenu(false);
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 860) setMenu(false);
    });
  }

  /* ------------------------------------------------ sticky mobile CTA */
  if (!document.querySelector('.sticky-cta') && !document.querySelector('.contact-form')) {
    const bar = document.createElement('div');
    bar.className = 'sticky-cta';
    bar.innerHTML =
      '<a class="btn btn-secondary" href="mailto:sales@solarkitcentral.com">' +
        '<span class="icon icon--mail" aria-hidden="true"></span>Email us' +
      '</a>' +
      '<a class="btn btn-primary" href="contact.html">Get a quote</a>';
    document.body.appendChild(bar);
    document.body.classList.add('has-sticky-cta');
  }

  /* --------------------------------------------------------------- FAQ */
  const faqItems = Array.prototype.slice.call(document.querySelectorAll('.faq-item'));

  faqItems.forEach(function (item, index) {
    const question = item.querySelector('.faq-question');
    const answer = item.querySelector('.faq-answer');
    if (!question || !answer) return;

    if (!answer.id) answer.id = 'faq-answer-' + (index + 1);
    question.setAttribute('role', 'button');
    question.setAttribute('tabindex', '0');
    question.setAttribute('aria-controls', answer.id);

    const setOpen = function (open) {
      item.classList.toggle('active', open);
      question.setAttribute('aria-expanded', String(open));
      answer.style.maxHeight = open ? answer.scrollHeight + 'px' : '';
    };

    setOpen(item.classList.contains('active'));

    const toggleItem = function () {
      const wasOpen = item.classList.contains('active');
      faqItems.forEach(function (other) {
        const otherQuestion = other.querySelector('.faq-question');
        const otherAnswer = other.querySelector('.faq-answer');
        other.classList.remove('active');
        if (otherQuestion) otherQuestion.setAttribute('aria-expanded', 'false');
        if (otherAnswer) otherAnswer.style.maxHeight = '';
      });
      if (!wasOpen) setOpen(true);
    };

    question.addEventListener('click', toggleItem);
    question.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggleItem();
      }
    });
  });

  window.addEventListener('resize', function () {
    document.querySelectorAll('.faq-item.active .faq-answer').forEach(function (answer) {
      answer.style.maxHeight = answer.scrollHeight + 'px';
    });
  });

  /* ---------------------------------------------------------- reveals */
  const revealElements = document.querySelectorAll('.fade-in');
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!prefersReducedMotion && 'IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

    revealElements.forEach(function (el) { revealObserver.observe(el); });
  } else {
    revealElements.forEach(function (el) { el.classList.add('visible'); });
  }

  /* --------------------------------------------------------- counters */
  const formatNumber = function (value, decimals) {
    return value.toLocaleString('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
  };

  const animateCounter = function (el) {
    const target = parseFloat(el.getAttribute('data-count'));
    if (!isFinite(target)) return;

    const decimals = parseInt(el.getAttribute('data-decimals') || '0', 10);

    if (prefersReducedMotion) {
      el.textContent = formatNumber(target, decimals);
      return;
    }

    const duration = 1400;
    const startTime = performance.now();

    const step = function (now) {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = formatNumber(target * eased, decimals);
      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        el.textContent = formatNumber(target, decimals);
      }
    };

    requestAnimationFrame(step);
  };

  const runCounter = function (el) {
    if (el.dataset.counted) return;
    el.dataset.counted = 'true';
    animateCounter(el);
  };

  const counters = document.querySelectorAll('[data-count]');
  if ('IntersectionObserver' in window) {
    const counterObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          runCounter(entry.target);
          counterObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.4 });

    counters.forEach(function (counter) { counterObserver.observe(counter); });
  } else {
    counters.forEach(runCounter);
  }

  /* ------------------------------------------- preselect kit from URL */
  const kitSelect = document.getElementById('kit');
  if (kitSelect) {
    const requested = new URLSearchParams(window.location.search).get('kit');
    if (requested) {
      const match = Array.prototype.find.call(kitSelect.options, function (option) {
        return option.value === requested;
      });
      if (match) kitSelect.value = requested;
    }
  }

  /* ------------------------------------------------------------- form */
  const form = document.querySelector('.contact-form form');
  if (form) {
    const note = form.querySelector('.form-note');
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    const isLocalPreview = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(window.location.hostname);

    const setNote = function (message, state) {
      if (!note) return;
      note.textContent = message;
      note.classList.remove('is-error', 'is-success');
      if (state) note.classList.add(state);
    };

    form.addEventListener('submit', function (event) {
      event.preventDefault();

      let valid = true;

      form.querySelectorAll('[required]').forEach(function (field) {
        const value = field.value.trim();
        const fieldValid = value !== '' && (field.type !== 'email' || emailPattern.test(value));
        field.setAttribute('aria-invalid', String(!fieldValid));
        if (!fieldValid) valid = false;
      });

      if (!valid) {
        setNote('Please complete the required fields with a valid email address.', 'is-error');
        const firstInvalid = form.querySelector('[aria-invalid="true"]');
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      const button = form.querySelector('button[type="submit"]');
      const originalLabel = button ? button.innerHTML : '';

      if (button) {
        button.disabled = true;
        button.textContent = 'Sending\u2026';
      }
      setNote('', null);

      const finish = function (ok) {
        if (ok) {
          if (button) button.textContent = 'Request received';
          setNote('Thank you \u2014 a solar advisor will reply within 2 business hours.', 'is-success');
          form.reset();
          document.dispatchEvent(new CustomEvent('sk:quote-sent'));
          window.setTimeout(function () {
            if (button) {
              button.innerHTML = originalLabel;
              button.disabled = false;
            }
          }, 4000);
        } else {
          if (button) {
            button.innerHTML = originalLabel;
            button.disabled = false;
          }
          setNote('We could not send that automatically. Please email sales@solarkitcentral.com and we will pick it up from there.', 'is-error');
        }
      };

      // Local preview has no form endpoint; simulate success so the flow can be reviewed.
      if (isLocalPreview) {
        window.setTimeout(function () { finish(true); }, 900);
        return;
      }

      fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(new FormData(form)).toString()
      })
        .then(function (response) { finish(response.ok); })
        .catch(function () { finish(false); });
    });
  }

  /* --------------------------------------------------- smooth anchors */
  document.querySelectorAll('a[href^="#"]:not([href="#"])').forEach(function (link) {
    link.addEventListener('click', function (event) {
      const target = document.getElementById(this.getAttribute('href').slice(1));
      if (target) {
        event.preventDefault();
        target.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
      }
    });
  });

});
