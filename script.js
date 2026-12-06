(function () {
  "use strict";

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

  const directory = $("[data-directory-grid]");
  if(directory){
    const filter = $(".gkl-directory-filters"), search=$("#directory-search"), division=$("#directory-division"), experience=$("#directory-experience"), count=$("#directory-count"), empty=$("#directory-empty");
    const cards=$("[data-product-id]",directory);
    if(filter && search && division && experience){
      filter.hidden=false;
      const query=new URLSearchParams(location.search);
      if(Array.from(division.options).some(o=>o.value===query.get("division")))division.value=query.get("division");
      if(Array.from(experience.options).some(o=>o.value===query.get("experience")))experience.value=query.get("experience");
      const update=()=>{
        const terms=search.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
        let shown=0;
        cards.forEach(card=>{
          const match=(division.value==="all"||card.dataset.division===division.value)&&(experience.value==="all"||card.dataset.experience===experience.value)&&terms.every(term=>card.dataset.search.toLowerCase().includes(term));
          card.hidden=!match;if(match)shown++;
        });
        count.textContent=shown+" of "+cards.length+" entries";empty.hidden=shown>0;
      };
      search.addEventListener("input",update);division.addEventListener("change",update);experience.addEventListener("change",update);
      $("#directory-reset").addEventListener("click",()=>{search.value="";division.value="all";experience.value="all";update();search.focus();});update();
    }
  }

  const year = $("#year");
  if (year) year.textContent = String(new Date().getFullYear());

  const header = $(".site-header");
  const menuButton = $(".menu-button");
  const nav = $(".nav");

  function closeMenu() {
    if (!menuButton || !nav) return;
    menuButton.setAttribute("aria-expanded", "false");
    nav.classList.remove("open");
  }

  if (menuButton && nav) {
    menuButton.addEventListener("click", () => {
      const open = menuButton.getAttribute("aria-expanded") === "true";
      menuButton.setAttribute("aria-expanded", String(!open));
      nav.classList.toggle("open", !open);
    });

    $$(".nav a").forEach((link) => link.addEventListener("click", closeMenu));
    // The responsive menu also closes by keyboard or a tap outside its header.
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && menuButton.getAttribute("aria-expanded") === "true") {
        closeMenu();
        menuButton.focus();
      }
    });
    document.addEventListener("pointerdown", (event) => {
      if (menuButton.getAttribute("aria-expanded") === "true" && header && !header.contains(event.target)) {
        closeMenu();
      }
    });
    window.addEventListener("resize", () => {
      if (window.innerWidth > 900) closeMenu();
    });
  }

  window.addEventListener("scroll", () => {
    if (header) header.classList.toggle("scrolled", window.scrollY > 12);
  }, { passive: true });

  const galleryImage = $("#galleryImage");
  const galleryCaption = $("#galleryCaption");

  if (galleryImage && galleryCaption) {
    $$(".gallery-tab").forEach((button) => {
      button.addEventListener("click", () => {
        $$(".gallery-tab").forEach((item) => {
          item.classList.toggle("active", item === button);
          item.setAttribute("aria-selected", String(item === button));
        });

        galleryImage.classList.add("switching");
        window.setTimeout(() => {
          galleryImage.src = button.dataset.image;
          galleryImage.alt = button.dataset.alt || "";
          galleryCaption.innerHTML =
            `<strong>${button.dataset.title || ""}</strong><span>${button.dataset.caption || ""}</span>`;
          galleryImage.classList.remove("switching");
        }, 120);
      });
    });
  }


  const gallery = $("[data-showcase]");
  if (gallery) {
    const slides = $$("[data-showcase-slide]", gallery);
    const tabs = $$("[data-showcase-tab]", gallery);
    const prev = $("[data-showcase-prev]", gallery);
    const next = $("[data-showcase-next]", gallery);
    const pause = $("[data-showcase-pause]", gallery);
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const categoryTabs = $$("[data-portfolio-category]", gallery);
    const panel = $("#portfolio-panel", gallery);
    const categories = categoryTabs.map(t => t.dataset.portfolioCategory);
    let category = "all", visible = slides.map((_,i) => i);
    let current = 0, paused = true, timer = null, interacting = false;
    const position = $(".gkl-showcase-position", gallery);
    function show(index) {
      const slot = (index + visible.length) % visible.length;
      current = slot;
      const activeIndex = visible[slot];
      slides.forEach((slide,i) => {
        const active = i === activeIndex;
        slide.classList.toggle("is-active", active);
        slide.setAttribute("aria-hidden", String(!active));
        slide.inert = !active;
        if (visible.includes(i)) slide.setAttribute("aria-label", (visible.indexOf(i)+1) + " of " + visible.length + ": " + (slide.dataset.slideName || "Featured project"));
      });
      tabs.forEach((tab,i) => {
        tab.hidden = !visible.includes(i);
        tab.classList.toggle("is-active", i === activeIndex);
        tab.setAttribute("aria-current", String(i === activeIndex));
      });
      const activeTab = tabs[activeIndex];
      if (activeTab && activeTab.parentElement) { const strip=activeTab.parentElement; const left=activeTab.offsetLeft-strip.offsetLeft; if(left<strip.scrollLeft||left+activeTab.offsetWidth>strip.scrollLeft+strip.clientWidth) strip.scrollLeft=Math.max(0,left-strip.clientWidth/2+activeTab.offsetWidth/2); }
      if (position) position.textContent = "Viewing " + (slot+1) + " of " + visible.length + " · " + slides[activeIndex].dataset.slideName;
    }
    slides.forEach(slide => { slide.dataset.slideName = slide.getAttribute("aria-label").split(": ").slice(1).join(": ") || "Featured project"; });
    // Use existing approved slide artwork for a scrollable, labelled filmstrip.
    tabs.forEach((tab,i) => {
      const source = slides[i]?.querySelector("img");
      if (!source) return;
      const thumb = document.createElement("img");
      thumb.alt = ""; thumb.loading = "lazy"; thumb.decoding = "async";
      thumb.src = source.getAttribute("src");
      const name = document.createElement("span");
      name.textContent = tab.getAttribute("aria-label").replace(/^Show /,"");
      tab.replaceChildren(thumb,name);
      tab.classList.add("gkl-showcase-thumb");
    });
    function controls() {
      if (!pause) return;
      pause.textContent = paused ? "Play" : "Pause";
      pause.setAttribute("aria-pressed", String(paused));
      pause.setAttribute("aria-label", paused ? "Resume automatic gallery rotation" : "Pause automatic gallery rotation");
    }
    function sync() {
      if (timer !== null) clearInterval(timer);
      timer = null;
      if (!paused && !document.hidden && !interacting && visible.length > 1)
        timer = setInterval(() => show(current + 1), 6500);
    }
    function navigate(index) { show(index); sync(); }
    function selectCategory(value, updateUrl) {
      if (!categories.includes(value)) value = "all";
      category = value;
      visible = slides.map((s,i) => i).filter(i => value === "all" || slides[i].dataset.category === value);
      if (!visible.length) { visible = slides.map((_,i) => i); category = "all"; }
      categoryTabs.forEach(t => { const active=t.dataset.portfolioCategory===category; t.setAttribute("aria-selected",String(active)); t.tabIndex=active?0:-1; });
      if (panel) panel.setAttribute("aria-labelledby","portfolio-tab-"+category);
      document.querySelectorAll("[data-portfolio-overview]").forEach(section => {
        const hide = category !== "all";
        if(hide && !section.hidden){
          section.querySelectorAll("video").forEach(video=>video.pause());
          section.querySelectorAll(".gkl-video-shell iframe").forEach(frame=>{
            const fallback=frame.previousElementSibling;
            if(fallback && fallback.matches("[data-video-id]"))fallback.hidden=false;
            frame.remove();
          });
        }
        section.hidden=hide;
      });
      document.querySelectorAll("[data-focused-catalog]").forEach(section => { section.hidden=section.dataset.focusedCatalog!==category; });

      show(0); sync();
      if (updateUrl) { const url=new URL(location.href); if(category==="all")url.searchParams.delete("portfolio");else url.searchParams.set("portfolio",category); history.replaceState(null,"",url); }
    }
    categoryTabs.forEach((tab,i) => {
      tab.addEventListener("click", () => { paused=true; controls(); selectCategory(tab.dataset.portfolioCategory,true); });
      tab.addEventListener("keydown", event => {
        const keys=["ArrowLeft","ArrowRight","Home","End"];
        if(!keys.includes(event.key))return;
        event.preventDefault(); event.stopPropagation();
        const nextIndex=event.key==="Home"?0:event.key==="End"?categoryTabs.length-1:(i+(event.key==="ArrowRight"?1:-1)+categoryTabs.length)%categoryTabs.length;
        const nextTab=categoryTabs[nextIndex]; nextTab.focus(); nextTab.click();
      });
    });
    prev.addEventListener("click", () => navigate(current - 1));
    next.addEventListener("click", () => navigate(current + 1));
    tabs.forEach((tab,i) => tab.addEventListener("click", () => { const index=visible.indexOf(i); if(index>=0)navigate(index); }));

    // Pause rotation while visitors read or operate the carousel.
    gallery.addEventListener("mouseenter", () => { interacting = true; sync(); });
    gallery.addEventListener("mouseleave", () => { interacting = false; sync(); });
    gallery.addEventListener("focusin", () => { interacting = true; sync(); });
    gallery.addEventListener("focusout", (event) => {
      if (!gallery.contains(event.relatedTarget)) { interacting = false; sync(); }
    });
    gallery.addEventListener("keydown", (event) => {
      if (!event.target.closest("[data-portfolio-category],select,input,textarea") && (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
        event.preventDefault();
        navigate(current + (event.key === "ArrowRight" ? 1 : -1));
      }
    });

    // Horizontal touch gestures navigate the featured projects; vertical scrolling stays native.
    const viewport = $(".gkl-showcase-viewport", gallery);
    if (viewport) {
      let touchStart = null;
      let suppressLinkClickUntil = 0;
      const swipeDistance = () => Math.max(44, Math.min(82, viewport.clientWidth * 0.12));

      viewport.addEventListener("touchstart", (event) => {
        if (event.touches.length !== 1) {
          touchStart = null;
          return;
        }
        const touch = event.touches[0];
        touchStart = { id: touch.identifier, x: touch.clientX, y: touch.clientY };
        // Prevent the auto-rotation timer from advancing mid-gesture.
        if (timer !== null) clearInterval(timer);
        timer = null;
      }, { passive: true });

      viewport.addEventListener("touchend", (event) => {
        if (!touchStart) return;
        const start = touchStart;
        touchStart = null;
        const touch = Array.from(event.changedTouches).find((t) => t.identifier === start.id);
        if (!touch) { sync(); return; }
        const dx = touch.clientX - start.x;
        const dy = touch.clientY - start.y;
        if (Math.abs(dx) >= swipeDistance() && Math.abs(dx) > Math.abs(dy) * 1.4) {
          // Swipes change slides but must not open the invisible full-slide project link.
          suppressLinkClickUntil = Date.now() + 500;
          navigate(current + (dx < 0 ? 1 : -1));
        } else {
          sync();
        }
      }, { passive: true });

      viewport.addEventListener("touchcancel", () => {
        touchStart = null;
        sync();
      }, { passive: true });

      viewport.addEventListener("click", (event) => {
        if (Date.now() <= suppressLinkClickUntil) {
          event.preventDefault();
          event.stopImmediatePropagation();
          suppressLinkClickUntil = 0;
        }
      }, true);
    }

    pause.addEventListener("click", () => { paused = !paused; controls(); sync(); });
    document.addEventListener("visibilitychange", sync);
    motion.addEventListener("change", () => {
      if (motion.matches) paused = true;
      controls(); sync();
    });
    if(categoryTabs.length) selectCategory(new URL(location.href).searchParams.get("portfolio") || "all",false); else show(0); controls(); sync();
  }

  // Studio film uses a same-origin MP4 when present; essays and unavailable assets retain the YouTube fallback.
  $$("[data-video-id]").forEach(link => link.addEventListener("click", event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
    const id = link.dataset.videoId;
    if (!/^[A-Za-z0-9_-]{11}$/.test(id)) return;
    event.preventDefault();
    if (link.hidden) return;
    const title = link.dataset.videoTitle || "GreenKappa Labs video";
    const showYouTube = () => {
      if (link.closest("[hidden]") && !link.hidden) return;
      const overview = link.closest("[data-portfolio-overview]");
      if (overview?.hidden) { link.hidden = false; return; }
      const frame = document.createElement("iframe");
      frame.src = "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1";
      frame.title = title;
      frame.allow = "accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; web-share";
      frame.allowFullscreen = true;
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      link.hidden = true; link.after(frame); frame.focus();
    };
    if (link.dataset.nativeVideo === "/assets/greenkappa-studio-intro.mp4") {
      const video = document.createElement("video");
      video.controls = true;
      video.playsInline = true;
      video.preload = "metadata";
      video.setAttribute("aria-label", title);
      video.addEventListener("error", () => {
        video.remove(); link.hidden = false;
        if (!link.closest("[data-portfolio-overview]")?.hidden) showYouTube();
      }, { once: true });
      link.hidden = true;
      link.after(video);
      video.src = link.dataset.nativeVideo;
      video.focus();
      video.play().catch(() => { /* Native controls remain available if autoplay is denied. */ });
    } else {
      showYouTube();
    }
  }));

  const copyButtons = $$("[data-copy]");
  copyButtons.forEach((button) => {
    button.addEventListener("click", async () => {
      const value = button.dataset.copy || "";
      try {
        await navigator.clipboard.writeText(value);
        const old = button.textContent;
        button.textContent = "Copied";
        window.setTimeout(() => button.textContent = old, 1400);
      } catch {
        window.location.href = `mailto:${value}`;
      }
    });
  });

  const observed = $$(".reveal");
  if ("IntersectionObserver" in window && observed.length) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.14 });

    observed.forEach((element) => observer.observe(element));
  } else {
    observed.forEach((element) => element.classList.add("visible"));
  }
}());
