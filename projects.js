(function () {
  var deck = document.getElementById("deck");
  if (!deck) return;

  var slides = Array.prototype.slice.call(deck.querySelectorAll(".slide"));
  var controls = document.getElementById("deck-controls");
  var tickRow = document.getElementById("deck-ticks");
  var ticks = Array.prototype.slice.call(tickRow.querySelectorAll(".deck-tick"));
  var count = document.getElementById("deck-count");
  var prev = document.getElementById("deck-prev");
  var next = document.getElementById("deck-next");
  var still = window.matchMedia("(prefers-reduced-motion: reduce)");
  var current = -1;
  var goal = 0;
  var settle = 0;

  function fromHash() {
    var slug = window.location.hash.slice(1);
    return slides.findIndex(function (slide) {
      return slide.getAttribute("data-slug") === slug;
    });
  }

  function pad(number) {
    return number < 10 ? "0" + number : String(number);
  }

  function setCurrent(index, updateHash) {
    if (index === current) return;
    current = index;

    slides.forEach(function (slide, position) {
      var active = position === index;
      slide.inert = !active;
    });

    ticks.forEach(function (tick, position) {
      if (position === index) tick.setAttribute("aria-current", "true");
      else tick.removeAttribute("aria-current");
    });

    count.textContent = pad(index + 1) + " / " + pad(slides.length);
    prev.disabled = index === 0;
    next.disabled = index === slides.length - 1;

    if (updateHash && window.history && history.replaceState) {
      history.replaceState(null, "", "#" + slides[index].getAttribute("data-slug"));
    }
  }

  function go(index, instant) {
    var target = Math.max(0, Math.min(slides.length - 1, index));
    goal = target;
    deck.scrollTo({
      left: slides[target].offsetLeft - deck.offsetLeft,
      behavior: instant || still.matches ? "auto" : "smooth",
    });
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

  document.addEventListener("keydown", function (event) {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
    var tag = event.target && event.target.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

    if (event.key === "ArrowRight") go(current + 1);
    else if (event.key === "ArrowLeft") go(current - 1);
    else if (event.key === "Home") go(0);
    else if (event.key === "End") go(slides.length - 1);
    else return;

    event.preventDefault();
  });

  window.addEventListener("resize", function () {
    go(goal, true);
  });

  window.addEventListener("hashchange", function () {
    var index = fromHash();
    if (index >= 0) go(index);
  });

  controls.hidden = false;
  tickRow.hidden = false;

  if ("IntersectionObserver" in window) {
    var reveal = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          entry.target.classList.toggle("is-shown", entry.intersectionRatio > 0.12);
        });
      },
      { root: deck, threshold: [0, 0.12, 0.5] }
    );
    slides.forEach(function (slide) {
      reveal.observe(slide);
    });
    deck.classList.add("is-live");
  }

  var start = fromHash();
  if (start > 0) go(start, true);
  setCurrent(start > 0 ? start : 0, false);
})();
