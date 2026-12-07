/**
 * Lawrence Chen Portfolio - Client-Side App
 * Coordinates modern APIs, fallbacks, and responsive menu behaviors.
 */

// ==========================================================================
// 1. Invoker Commands Local Fallback
// ==========================================================================
const initInvokerFallback = () => {
  if ('commandForElement' in HTMLButtonElement.prototype) return;

  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('button[commandfor][command]');
    if (!trigger) return;

    const targetId = trigger.getAttribute('commandfor');
    const command = trigger.getAttribute('command');
    const target = targetId ? document.getElementById(targetId) : null;
    if (!target || !(target instanceof HTMLDialogElement)) return;

    if (command === 'show-modal' && !target.open) {
      target.showModal();
    } else if (command === 'close' && target.open) {
      target.close();
    }
  });
};

// ==========================================================================
// 2. Dialog Light-Dismiss Fallback & Lazy Resume PDF Loading
// ==========================================================================
const initDialogs = () => {
  // Light-dismiss fallback when closedby="any" is unsupported
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    document.querySelectorAll('dialog[closedby="any"]').forEach((dialog) => {
      dialog.addEventListener('click', (e) => {
        if (e.target !== dialog || e.detail === 0) return;
        const rect = dialog.getBoundingClientRect();
        const clickedOutside =
          e.clientX < rect.left ||
          e.clientX > rect.right ||
          e.clientY < rect.top ||
          e.clientY > rect.bottom;
        if (clickedOutside) {
          dialog.close();
        }
      });
    });
  }

  // Defer loading Resume.pdf until #modal-resume is actually opened
  const resumeDialog = document.getElementById('modal-resume');
  if (resumeDialog) {
    const loadResumeIframe = () => {
      const iframe = resumeDialog.querySelector('iframe[data-src]');
      if (iframe && !iframe.getAttribute('src')) {
        iframe.setAttribute('src', iframe.dataset.src);
      }
    };

    const observer = new MutationObserver(() => {
      if (resumeDialog.open) {
        loadResumeIframe();
        observer.disconnect();
      }
    });

    observer.observe(resumeDialog, { attributes: true, attributeFilter: ['open'] });
    if (resumeDialog.open) {
      loadResumeIframe();
      observer.disconnect();
    }
  }
};

// ==========================================================================
// 3. Adaptive Theme Engine
// ==========================================================================
const initThemeEngine = () => {
  const themeToggle = document.getElementById('theme-toggle');
  if (!themeToggle) return;

  const darkMediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

  const getSavedTheme = () => {
    try {
      const saved = localStorage.getItem('theme');
      return saved === 'dark' || saved === 'light' ? saved : null;
    } catch {
      return null;
    }
  };

  const saveTheme = (theme) => {
    try {
      localStorage.setItem('theme', theme);
    } catch {
      // Ignore storage errors in restricted privacy contexts
    }
  };

  const isDarkActive = () => {
    const html = document.documentElement;
    if (html.classList.contains('dark-theme')) return true;
    if (html.classList.contains('light-theme')) return false;
    return darkMediaQuery.matches;
  };

  const syncToggleState = () => {
    themeToggle.setAttribute('aria-pressed', isDarkActive() ? 'true' : 'false');
  };

  const applyTheme = (theme) => {
    const html = document.documentElement;
    if (theme === 'dark') {
      html.classList.add('dark-theme');
      html.classList.remove('light-theme');
    } else {
      html.classList.add('light-theme');
      html.classList.remove('dark-theme');
    }
    syncToggleState();
  };

  // Apply only an explicitly saved preference; never overwrite OS default on load
  const savedTheme = getSavedTheme();
  if (savedTheme) {
    applyTheme(savedTheme);
  } else {
    syncToggleState();
  }

  darkMediaQuery.addEventListener('change', syncToggleState);

  themeToggle.addEventListener('click', () => {
    const nextTheme = isDarkActive() ? 'light' : 'dark';
    applyTheme(nextTheme);
    saveTheme(nextTheme);
  });
};

// ==========================================================================
// 4. Responsive Mobile Drawer
// ==========================================================================
const initMobileNavigation = () => {
  const mobileToggle = document.querySelector('.mobile-menu-toggle');
  const mainNav = document.getElementById('main-nav');
  if (!mobileToggle || !mainNav) return;

  const mobileMedia = window.matchMedia('(max-width: 992px)');

  const setMenuOpen = (open) => {
    mobileToggle.setAttribute('aria-expanded', String(open));
    mainNav.classList.toggle('active', open);
    mainNav.inert = mobileMedia.matches && !open;
  };

  // Initialize inert state cleanly for current viewport
  setMenuOpen(false);

  mobileMedia.addEventListener('change', (e) => {
    if (!e.matches) {
      setMenuOpen(false);
      mainNav.inert = false;
    } else {
      const isOpen = mobileToggle.getAttribute('aria-expanded') === 'true';
      mainNav.inert = !isOpen;
    }
  });

  mobileToggle.addEventListener('click', () => {
    const isExpanded = mobileToggle.getAttribute('aria-expanded') === 'true';
    setMenuOpen(!isExpanded);
  });

  // Dismiss drawer when clicking any link
  mainNav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      if (mobileMedia.matches) {
        setMenuOpen(false);
      }
    });
  });

  // Dismiss drawer on Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && mobileToggle.getAttribute('aria-expanded') === 'true') {
      setMenuOpen(false);
      mobileToggle.focus();
    }
  });

  // Dismiss drawer on outside click
  document.addEventListener('click', (e) => {
    if (
      mobileMedia.matches &&
      mobileToggle.getAttribute('aria-expanded') === 'true' &&
      !mainNav.contains(e.target) &&
      !mobileToggle.contains(e.target)
    ) {
      setMenuOpen(false);
    }
  });
};

// ==========================================================================
// 5. Scroll-Driven Animation Fallbacks
// ==========================================================================
const initScrollFallbacks = () => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const supportsScrollDrivenAnimations = CSS.supports('(animation-timeline: scroll())');
  if (supportsScrollDrivenAnimations) return;

  // A. Scroll Progress Bar
  const progressFill = document.getElementById('scroll-progress');
  if (progressFill) {
    const updateScrollProgress = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight > 0) {
        const scrollPercent = Math.max(0, Math.min(1, window.scrollY / docHeight));
        progressFill.style.transform = `scaleX(${scrollPercent})`;
      }
    };
    window.addEventListener('scroll', updateScrollProgress, { passive: true });
    updateScrollProgress();
  }

  // B. Timeline Progress Fill Bar (composited scaleY)
  const timelineFill = document.querySelector('.timeline-progress-fill');
  const timelineContainer = document.querySelector('.timeline-container');
  if (timelineFill && timelineContainer) {
    const updateTimelineFill = () => {
      const rect = timelineContainer.getBoundingClientRect();
      const viewHeight = window.innerHeight;
      const containerHeight = rect.height;

      const startOffset = viewHeight * 0.75;
      const totalRange = containerHeight + viewHeight * 0.25;
      const relativeProgress =
        totalRange > 0 ? Math.max(0, Math.min(1, (startOffset - rect.top) / totalRange)) : 0;

      timelineFill.style.transform = `scaleY(${relativeProgress})`;
    };

    window.addEventListener('scroll', updateTimelineFill, { passive: true });
    updateTimelineFill();
  }

  // C. Timeline Cards Fade-In Reveals (using IntersectionObserver)
  const timelineItems = document.querySelectorAll('.timeline-item');
  if (timelineItems.length > 0) {
    const itemObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.style.opacity = '1';
            entry.target.style.transform = 'translateY(0) scale(1)';
            entry.target.style.transition =
              'opacity 0.6s ease-out, transform 0.6s cubic-bezier(0.16, 1, 0.3, 1)';
            itemObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15 }
    );

    timelineItems.forEach((item) => {
      item.style.opacity = '0';
      item.style.transform = 'translateY(30px) scale(0.95)';
      itemObserver.observe(item);
    });
  }
};

// ==========================================================================
// 6. Input Validation States & ARIA Sync
// ==========================================================================
const initFormValidation = () => {
  const contactForm = document.getElementById('contactForm');
  const formFeedback = document.getElementById('form-feedback');
  if (!contactForm) return;

  const fieldSelector = 'input:not([type="hidden"]):not([type="checkbox"]), textarea';
  const isFormField = (el) => el instanceof HTMLElement && el.matches(fieldSelector);
  const supportsUserInvalid = CSS.supports('selector(:user-invalid)');
  const dirtyState = new WeakMap();

  const updateFallbackState = (input) => {
    const isValid = input.checkValidity();
    input.classList.toggle('user-invalid-fallback', !isValid);
    input.classList.toggle('user-valid-fallback', isValid);
    input.setAttribute('aria-invalid', isValid ? 'false' : 'true');
  };

  // A. Keep aria-invalid in sync scoped strictly to contactForm fields
  const syncAria = (el) => {
    if (!isFormField(el)) return;
    if (el.classList.contains('user-invalid-fallback') || el.classList.contains('user-valid-fallback')) {
      updateFallbackState(el);
      return;
    }
    const isInvalid = supportsUserInvalid && el.matches(':user-invalid');
    el.setAttribute('aria-invalid', isInvalid ? 'true' : 'false');
  };

  contactForm.addEventListener('blur', (e) => syncAria(e.target), true);
  contactForm.addEventListener('input', (e) => {
    const target = e.target;
    if (!isFormField(target)) return;
    if (
      target.hasAttribute('aria-invalid') ||
      target.classList.contains('user-invalid-fallback') ||
      target.classList.contains('user-valid-fallback')
    ) {
      syncAria(target);
    }
  });

  // B. Polyfilling :user-invalid for older browsers
  if (!supportsUserInvalid) {
    const handleValidationEvents = (e) => {
      if (e.type === 'reset') {
        const controls = contactForm.querySelectorAll(fieldSelector);
        controls.forEach((control) => {
          dirtyState.delete(control);
          control.classList.remove('user-invalid-fallback', 'user-valid-fallback');
          control.removeAttribute('aria-invalid');
        });
        return;
      }

      const input = e.target;
      if (!isFormField(input)) return;

      if (e.type === 'input' || e.type === 'change') {
        const state = dirtyState.get(input) || { hasInteracted: false, hasBlurred: false };
        state.hasInteracted = true;
        dirtyState.set(input, state);
        if (state.hasBlurred) {
          updateFallbackState(input);
        }
      } else if (e.type === 'blur') {
        const state = dirtyState.get(input) || { hasInteracted: false, hasBlurred: false };
        state.hasBlurred = true;
        dirtyState.set(input, state);
        if (state.hasInteracted) {
          updateFallbackState(input);
        }
      }
    };

    contactForm.addEventListener('blur', handleValidationEvents, true);
    contactForm.addEventListener('input', handleValidationEvents);
    contactForm.addEventListener('change', handleValidationEvents);
    contactForm.addEventListener('reset', handleValidationEvents, true);
  }

  // C. Intercept Submit Actions
  contactForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Always sync visual fallback & aria-invalid on submit regardless of :user-invalid support
    const fields = contactForm.querySelectorAll(fieldSelector);
    fields.forEach((field) => updateFallbackState(field));

    if (!contactForm.checkValidity()) {
      const firstInvalid = contactForm.querySelector(':invalid');
      if (firstInvalid) firstInvalid.focus();

      if (formFeedback) {
        formFeedback.textContent = '❌ Please correct the errors in the form before sending.';
        formFeedback.className = 'form-feedback error';
      }
      return;
    }

    const submitBtn = contactForm.querySelector('.btn-submit');
    if (submitBtn && submitBtn.disabled) return;

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.setAttribute('aria-busy', 'true');
    }

    if (formFeedback) {
      formFeedback.textContent = '⌛ Sending message...';
      formFeedback.className = 'form-feedback';
    }

    const formData = new FormData(contactForm);
    const payload = JSON.stringify(Object.fromEntries(formData));

    try {
      const response = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: payload,
      });

      let result = null;
      try {
        result = await response.json();
      } catch {
        result = null;
      }

      if (response.ok && (!result || result.success !== false)) {
        if (formFeedback) {
          formFeedback.textContent = '🎉 Thank you! Your message has been sent successfully.';
          formFeedback.className = 'form-feedback success';
        }
        contactForm.reset();

        fields.forEach((field) => {
          dirtyState.delete(field);
          field.classList.remove('user-invalid-fallback', 'user-valid-fallback');
          field.removeAttribute('aria-invalid');
        });
      } else if (formFeedback) {
        formFeedback.textContent =
          '❌ ' + ((result && result.message) || 'Failed to send message. Please try again later.');
        formFeedback.className = 'form-feedback error';
      }
    } catch {
      if (formFeedback) {
        formFeedback.textContent = '❌ Something went wrong. Please try again later.';
        formFeedback.className = 'form-feedback error';
      }
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.removeAttribute('aria-busy');
      }
    }
  });
};

// ==========================================================================
// 7. Application Bootstrap
// ==========================================================================
const bootstrap = () => {
  initInvokerFallback();
  initDialogs();
  initThemeEngine();
  initMobileNavigation();
  initScrollFallbacks();
  initFormValidation();
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
