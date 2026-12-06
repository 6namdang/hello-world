(function () {
  var deck = document.getElementById("deck");
  if (!deck) return;

  var slides = Array.prototype.slice.call(deck.querySelectorAll(".slide"));
  var bar = document.getElementById("deck-bar");
  var ticks = Array.prototype.slice.call(bar.querySelectorAll(".deck-tick"));
  var tabs = Array.prototype.slice.call(bar.querySelectorAll(".deck-tab"));
  var jump = document.getElementById("deck-jump");
  var count = document.getElementById("deck-count");
  var prev = document.getElementById("deck-prev");
  var next = document.getElementById("deck-next");
  var map = document.getElementById("kmap");
  var chips = map ? Array.prototype.slice.call(map.querySelectorAll("a[data-map-go]")) : [];
  var edges = map ? Array.prototype.slice.call(map.querySelectorAll(".kg-edge")) : [];
  var still = window.matchMedia("(prefers-reduced-motion: reduce)");
  var current = -1;
  var goal = 0;
  var settle = 0;
  var sizer = null;

  function fromHash() {
    var slug = window.location.hash.slice(1);
    return slides.findIndex(function (slide) {
      return slide.getAttribute("data-slug") === slug;
    });
  }

  function pad(number) {
    return number < 10 ? "0" + number : String(number);
  }

  // The deck is as tall as the slide on screen, so a short slide is not followed by blank space.
  function fit() {
    if (current < 0) return;
    deck.style.height = slides[current].offsetHeight + "px";
  }

  // Bring the top of the deck back under the sticky bar when a slide change happens further down.
  // The map sits above the deck, so a jump from it scrolls down to the deck as well (always).
  function toTop(always) {
    var header = document.querySelector(".site-header");
    var offset = (header ? header.offsetHeight : 0) + bar.offsetHeight;
    var top = deck.getBoundingClientRect().top + window.pageYOffset - offset;
    if (always || window.pageYOffset > top + 1) {
      window.scrollTo({ top: top, behavior: still.matches ? "auto" : "smooth" });
    }
  }

  function setCurrent(index, updateHash) {
    if (index === current) return;
    current = index;
    var group = slides[index].getAttribute("data-group");

    slides.forEach(function (slide, position) {
      var active = position === index;
      slide.inert = !active;
      slide.classList.toggle("is-shown", active);
    });

    ticks.forEach(function (tick, position) {
      if (position === index) tick.setAttribute("aria-current", "true");
      else tick.removeAttribute("aria-current");
    });

    tabs.forEach(function (tab) {
      if (tab.getAttribute("data-group-go") === group) tab.setAttribute("aria-current", "true");
      else tab.removeAttribute("aria-current");
    });

    var slug = slides[index].getAttribute("data-slug");
    chips.forEach(function (chip) {
      if (chip.getAttribute("data-map-go") === slug) chip.setAttribute("aria-current", "true");
      else chip.removeAttribute("aria-current");
    });

    edges.forEach(function (edge) {
      var on = edge.getAttribute("data-node") === slug || edge.getAttribute("data-node-2") === slug;
      edge.classList.toggle("is-on", on);
    });

    jump.value = String(index);
    count.textContent = pad(index + 1) + " / " + pad(slides.length);
    prev.disabled = index === 0;
    next.disabled = index === slides.length - 1;

    if (sizer) {
      sizer.disconnect();
      sizer.observe(slides[index]);
    }
    fit();

    if (updateHash && window.history && history.replaceState) {
      history.replaceState(null, "", "#" + slides[index].getAttribute("data-slug"));
    }
  }

  function go(index, instant, always) {
    var target = Math.max(0, Math.min(slides.length - 1, index));
    goal = target;
    deck.scrollTo({
      left: slides[target].offsetLeft - deck.offsetLeft,
      behavior: instant || still.matches ? "auto" : "smooth",
    });
    if (!instant) toTop(always);
  }

  function nearest() {
    var best = 0;
    var distance = Infinity;
    slides.forEach(function (slide, position) {
      var offset = Math.abs(slide.offsetLeft - deck.offsetLeft - deck.scrollLeft);
      if (offset < distance) {
        distance = offset;
        best = position;
      }
    });
    return best;
  }

  var frame = 0;
  deck.addEventListener("scroll", function () {
    window.clearTimeout(settle);
    settle = window.setTimeout(function () {
      if (goal !== current) toTop();
      goal = current;
    }, 200);
    if (frame) return;
    frame = window.requestAnimationFrame(function () {
      frame = 0;
      setCurrent(nearest(), true);
    });
  });

  prev.addEventListener("click", function () {
    go(current - 1);
  });

  next.addEventListener("click", function () {
    go(current + 1);
  });

  ticks.forEach(function (tick, position) {
    tick.addEventListener("click", function () {
      go(position);
    });
  });

  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      var group = tab.getAttribute("data-group-go");
      var first = slides.findIndex(function (slide) {
        return slide.getAttribute("data-group") === group;
      });
      if (first >= 0) go(first);
    });
  });

  chips.forEach(function (chip) {
    chip.addEventListener("click", function (event) {
      var slug = chip.getAttribute("data-map-go");
      var index = slides.findIndex(function (slide) {
        return slide.getAttribute("data-slug") === slug;
      });
      if (index < 0) return;
      event.preventDefault();
      go(index, false, true);
    });
  });

  jump.addEventListener("change", function () {
    go(Number(jump.value));
  });

  document.addEventListener("keydown", function (event) {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
    var tag = event.target && event.target.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

    if (event.key === "ArrowRight") go(current + 1);
    else if (event.key === "ArrowLeft") go(current - 1);
    else return;

    event.preventDefault();
  });

  window.addEventListener("resize", function () {
    go(goal, true);
    fit();
  });

  window.addEventListener("hashchange", function () {
    var index = fromHash();
    if (index >= 0) go(index);
  });

  if ("ResizeObserver" in window) sizer = new ResizeObserver(fit);

  // On a phone the open map would push the first slide far down, so it starts folded there.
  if (map && window.matchMedia("(max-width: 699px)").matches) map.open = false;

  bar.hidden = false;
  deck.classList.add("is-live");

  var start = fromHash();
  if (start > 0) go(start, true);
  setCurrent(start > 0 ? start : 0, false);
})();
