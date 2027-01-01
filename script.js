(() => {
  const header = document.getElementById("site-header");
  const menuToggle = document.getElementById("menu-toggle");
  const mobileNav = document.getElementById("mobile-nav");
  const mobileLinks = mobileNav ? mobileNav.querySelectorAll("a") : [];

  const updateHeader = () => {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 40);
  };

  window.addEventListener("scroll", updateHeader, { passive: true });
  updateHeader();

  const toggleMobileMenu = (forceClose = false) => {
    if (!menuToggle || !mobileNav) return;
    const shouldOpen = forceClose ? false : !mobileNav.classList.contains("is-open");
    mobileNav.classList.toggle("is-open", shouldOpen);
    menuToggle.classList.toggle("is-open", shouldOpen);
    menuToggle.setAttribute("aria-expanded", String(shouldOpen));
    mobileNav.setAttribute("aria-hidden", String(!shouldOpen));
    document.body.style.overflow = shouldOpen ? "hidden" : "";
  };

  if (menuToggle) {
    menuToggle.addEventListener("click", () => toggleMobileMenu());
  }

  mobileLinks.forEach((link) => {
    link.addEventListener("click", () => toggleMobileMenu(true));
  });

  // Smooth scroll reveal observer
  const revealElements = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14, rootMargin: "0px 0px -40px 0px" }
    );

    revealElements.forEach((el) => observer.observe(el));
  } else {
    revealElements.forEach((el) => el.classList.add("is-visible"));
  }

  // Category filter tabs + sticky stacking deck indexes
  const filterTabs = document.querySelectorAll(".filter-tab");
  const galleryItems = Array.from(document.querySelectorAll(".gallery-item"));
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const updateStackIndices = () => {
    const visible = galleryItems.filter((item) => !item.classList.contains("is-hidden"));
    visible.forEach((item, index) => {
      item.style.setProperty("--stack-index", String(index));
      item.style.transform = "";
    });
  };

  let ticking = false;
  const updateStackDepth = () => {
    ticking = false;
    if (prefersReducedMotion) return;

    const visible = galleryItems.filter((item) => !item.classList.contains("is-hidden"));
    visible.forEach((item, index) => {
      const next = visible[index + 1];
      if (!next) {
        item.style.transform = "";
        return;
      }

      const itemRect = item.getBoundingClientRect();
      const nextRect = next.getBoundingClientRect();
      const overlap = Math.max(0, itemRect.bottom - nextRect.top);
      const progress = Math.min(1, overlap / Math.max(1, itemRect.height * 0.85));
      const scale = 1 - progress * 0.045;
      item.style.transform = progress > 0.01 ? `scale(${scale.toFixed(4)})` : "";
    });
  };

  const requestStackUpdate = () => {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(updateStackDepth);
    }
  };

  window.addEventListener("scroll", requestStackUpdate, { passive: true });
  window.addEventListener("resize", requestStackUpdate, { passive: true });
  updateStackIndices();
  updateStackDepth();

  filterTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const selected = tab.dataset.filter;
      filterTabs.forEach((t) => {
        const isActive = t === tab;
        t.classList.toggle("is-active", isActive);
        t.setAttribute("aria-selected", String(isActive));
      });

      galleryItems.forEach((item) => {
        const matches = selected === "all" || item.dataset.category === selected;
        item.classList.toggle("is-hidden", !matches);
        if (matches) {
          item.classList.add("is-visible");
        }
      });

      updateStackIndices();
      requestStackUpdate();
    });
  });

  // Scroll-progress variable font-weight (300 -> 800)
  const weightTargets = Array.from(document.querySelectorAll("[data-scroll-weight]"));
  let weightTicking = false;

  const updateScrollWeights = () => {
    weightTicking = false;
    if (prefersReducedMotion || !weightTargets.length) return;

    const vh = window.innerHeight || 1;
    weightTargets.forEach((el) => {
      const container = el.closest("section") || el;
      const rect = container.getBoundingClientRect();
      // 0 as section enters bottom of viewport, 1 as it approaches top
      const start = vh * 0.92;
      const end = vh * 0.18;
      const raw = (start - rect.top) / Math.max(1, start - end);
      const progress = Math.max(0, Math.min(1, raw));
      const weight = Math.round(300 + progress * 500);
      el.style.setProperty("--scroll-weight", String(weight));
      el.style.fontWeight = String(weight);
    });
  };

  const requestWeightUpdate = () => {
    if (!weightTicking) {
      weightTicking = true;
      window.requestAnimationFrame(updateScrollWeights);
    }
  };

  if (weightTargets.length) {
    window.addEventListener("scroll", requestWeightUpdate, { passive: true });
    window.addEventListener("resize", requestWeightUpdate, { passive: true });
    updateScrollWeights();
  }

  // Lightbox viewer
  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightbox-img");
  const lightboxTitle = document.getElementById("lightbox-title");
  const lightboxMeta = document.getElementById("lightbox-meta");
  const lightboxClose = document.getElementById("lightbox-close");
  const lightboxPrev = document.getElementById("lightbox-prev");
  const lightboxNext = document.getElementById("lightbox-next");
  const triggers = Array.from(document.querySelectorAll(".gallery-trigger"));

  let currentIndex = 0;

  const getVisibleTriggers = () =>
    triggers.filter((trigger) => {
      const card = trigger.closest(".gallery-item");
      return card && !card.classList.contains("is-hidden");
    });

  const renderLightbox = (trigger) => {
    if (!trigger || !lightboxImg || !lightboxTitle || !lightboxMeta) return;
    lightboxImg.src = trigger.dataset.src || "";
    lightboxImg.alt = trigger.dataset.title || "";
    lightboxTitle.textContent = trigger.dataset.title || "";
    lightboxMeta.textContent = trigger.dataset.meta || "";
  };

  const openLightbox = (trigger) => {
    const visible = getVisibleTriggers();
    currentIndex = Math.max(0, visible.indexOf(trigger));
    renderLightbox(visible[currentIndex]);
    lightbox.classList.add("is-open");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  };

  const closeLightbox = () => {
    if (!lightbox) return;
    lightbox.classList.remove("is-open");
    lightbox.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  };

  const stepLightbox = (delta) => {
    const visible = getVisibleTriggers();
    if (!visible.length) return;
    currentIndex = (currentIndex + delta + visible.length) % visible.length;
    renderLightbox(visible[currentIndex]);
  };

  triggers.forEach((trigger) => {
    trigger.addEventListener("click", () => openLightbox(trigger));
  });

  if (lightboxClose) lightboxClose.addEventListener("click", closeLightbox);
  if (lightboxPrev) lightboxPrev.addEventListener("click", () => stepLightbox(-1));
  if (lightboxNext) lightboxNext.addEventListener("click", () => stepLightbox(1));

  if (lightbox) {
    lightbox.addEventListener("click", (event) => {
      if (event.target === lightbox) closeLightbox();
    });
  }

  document.addEventListener("keydown", (event) => {
    if (!lightbox || !lightbox.classList.contains("is-open")) return;
    if (event.key === "Escape") closeLightbox();
    if (event.key === "ArrowLeft") stepLightbox(-1);
    if (event.key === "ArrowRight") stepLightbox(1);
  });

  // Contact form mailto handoff with clean confirmation state
  const form = document.getElementById("contact-form");
  const status = document.getElementById("form-status");

  if (form && status) {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const data = new FormData(form);
      const name = String(data.get("name") || "").trim();
      const email = String(data.get("email") || "").trim();
      const service = String(data.get("service") || "").trim();
      const message = String(data.get("message") || "").trim();

      const subject = encodeURIComponent(`ASFIYA Inquiry: ${service} (${name})`);
      const body = encodeURIComponent(
        `Name: ${name}\nEmail: ${email}\nSession: ${service}\n\n${message}`
      );

      status.textContent = "Opening your email client with your inquiry ready to send.";
      window.location.href = `mailto:swafiyahilal@gmail.com?subject=${subject}&body=${body}`;
      form.reset();
    });
  }
})();
