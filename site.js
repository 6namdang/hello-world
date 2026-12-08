(function () {
  var toggle = document.getElementById("theme-switch");
  var meta = document.getElementById("theme-color");
  var navToggle = document.getElementById("nav-toggle");
  var nav = document.getElementById("site-nav");
  var navLabel = navToggle.querySelector(".nav-toggle-label");
  var desktop = window.matchMedia("(min-width: 1100px)");

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    toggle.setAttribute("aria-checked", String(theme === "dark"));
    if (meta) meta.setAttribute("content", theme === "dark" ? "#101114" : "#f3f4f6");
  }

  applyTheme(document.documentElement.getAttribute("data-theme") || "dark");

  toggle.addEventListener("click", function () {
    var next = toggle.getAttribute("aria-checked") === "true" ? "light" : "dark";
    try {
      localStorage.setItem("theme", next);
    } catch (error) {}
    applyTheme(next);
  });

  function closeMenu() {
    navToggle.setAttribute("aria-expanded", "false");
    nav.classList.remove("is-open");
    navLabel.textContent = "Menu";
  }

  navToggle.addEventListener("click", function () {
    var open = navToggle.getAttribute("aria-expanded") === "true";
    navToggle.setAttribute("aria-expanded", String(!open));
    nav.classList.toggle("is-open", !open);
    navLabel.textContent = open ? "Menu" : "Close";
  });

  nav.addEventListener("click", function (event) {
    if (event.target.closest("a")) closeMenu();
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") closeMenu();
  });

  desktop.addEventListener("change", function (event) {
    if (event.matches) closeMenu();
  });

  var links = Array.prototype.slice.call(nav.querySelectorAll('a[href^="#"]'));
  var sections = links
    .map(function (link) {
      return {
        link: link,
        section: document.getElementById(link.getAttribute("href").slice(1)),
      };
    })
    .filter(function (item) {
      return item.section;
    });

  if (!("IntersectionObserver" in window) || sections.length === 0) return;

  var visible = new Set();
  var observer = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) visible.add(entry.target.id);
        else visible.delete(entry.target.id);
      });

      var current = sections.find(function (item) {
        return visible.has(item.section.id);
      });

      links.forEach(function (link) {
        if (current && link === current.link) link.setAttribute("aria-current", "true");
        else link.removeAttribute("aria-current");
      });
    },
    {
      rootMargin: "-30% 0px -55% 0px",
    }
  );

  sections.forEach(function (item) {
    observer.observe(item.section);
  });
})();
