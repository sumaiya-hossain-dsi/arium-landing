(function ($) {
  "use strict";

  // Direct links into a service must open the corresponding disclosure.
  function openTarget(hash) {
    const target = document.getElementById(hash.slice(1));
    if (target instanceof HTMLDetailsElement) target.open = true;
    return target;
  }

  window.addEventListener("hashchange", () => openTarget(location.hash));
  document.addEventListener("click", function (event) {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    // The hash may be unchanged if the visitor has closed the row since arriving.
    openTarget(link.hash);
  });

  // Replace each fallback in place so network order never changes reading order.
  // Without jQuery or if a request fails, contact and booking remain available.
  if ($) {
    const sections = document.querySelectorAll("[data-section]");
    let pending = sections.length;
    sections.forEach(function (slot) {
      $.ajax({
        url: "sections/" + slot.id + "/index.html",
        dataType: "html",
        timeout: 10000,
      })
        .done(function (html) {
          const content = new DOMParser().parseFromString(html, "text/html");
          const article = content.querySelector("article");
          if (article && article.id === slot.id) slot.replaceWith(article);
        })
        .always(function () {
          if (--pending !== 0) return;
          $(window).trigger("sectionsLoaded");
          // The browser may have followed a fragment before its content arrived.
          const target = openTarget(location.hash);
          if (target) target.scrollIntoView({ behavior: "instant" });
        });
    });
  }

  // Keep real booking links usable without the embedded calendar. Only load
  // Calendly when requested, and reuse the same calendar if it is reopened.
  const modal = document.getElementById("calendly-modal");
  if (typeof modal.showModal !== "function") return;

  const widget = document.getElementById("calendly-inline-widget");
  const status = document.getElementById("calendar-status");
  const direct = document.getElementById("calendar-link");
  let requested = false;

  function calendarUnavailable() {
    status.textContent =
      "The calendar couldn’t load here. Open it in Calendly or email info@ariumimmigration.ca.";
    widget.hidden = true;
    direct.focus();
  }

  document.addEventListener("click", function (event) {
    const link = event.target.closest("a[data-calendly]");
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;

    event.preventDefault();
    modal.showModal();
    if (requested) return;
    requested = true;
    direct.href = link.href;
    status.textContent = "Loading available times…";
    const script = document.createElement("script");
    script.src = "https://assets.calendly.com/assets/external/widget.js";
    script.onerror = calendarUnavailable;
    script.onload = function () {
      try {
        window.Calendly.initInlineWidget({ url: link.href, parentElement: widget });
        status.textContent = "";
      } catch {
        calendarUnavailable();
      }
    };
    document.head.append(script);
  });

  modal.addEventListener("click", function (event) {
    if (event.target !== modal) return;
    const { left, right, top, bottom } = modal.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) {
      modal.close();
    }
  });
})(window.jQuery);
