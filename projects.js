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
  var graph = null;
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

    if (graph) graph.setCurrent(slug);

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
    if (graph) graph.resize();
    else buildGraph();
  });

  window.addEventListener("hashchange", function () {
    var index = fromHash();
    if (index >= 0) go(index);
  });

  if ("ResizeObserver" in window) sizer = new ResizeObserver(fit);

  // The knowledge graph. D3 lays the nodes out with a force simulation, and any node can be dragged.
  // Without D3, or on a narrow screen, the grouped chips stay in its place.
  var graphFailed = false;

  function buildGraph() {
    var host = document.getElementById("kmap-graph");
    if (graph || graphFailed || !window.d3 || !map || !host || !map.open) return;
    if (!window.matchMedia("(min-width: 760px)").matches) return;
    try {
      map.classList.add("has-graph");
      graph = makeGraph(window.d3, host);
      if (current >= 0) graph.setCurrent(slides[current].getAttribute("data-slug"));
    } catch (error) {
      graphFailed = true;
      map.classList.remove("has-graph");
      host.textContent = "";
    }
    fit();
  }

  function makeGraph(d3, host) {
    var info = document.getElementById("kmap-info");
    var data = JSON.parse(document.getElementById("kmap-data").textContent);
    var rest = info.textContent;
    var width = host.clientWidth;
    var height = 0;
    var words = { about: "about", uses: "uses", at: "built at", related: "related to" };
    var kinds = { research: "research project", hackathons: "hackathon project", apps: "app or tool" };
    var types = { field: "field", method: "method", org: "organization" };
    // How far a node's box reaches above and below its centre: marks carry their label underneath.
    var above = { project: 10, field: 14, method: 15, org: 8 };
    var below = { project: 30, field: 14, method: 15, org: 27 };
    var byId = {};
    var near = {};
    var hover = null;
    var picked = null;

    var nodes = data.nodes.map(function (item) {
      var node = { id: item.id, type: item.type, group: item.group, label: item.label, w: item.label.length * 8 + 12 };
      byId[node.id] = node;
      near[node.id] = {};
      return node;
    });

    var links = data.links.map(function (item) {
      near[item.source][item.target] = item.rel;
      near[item.target][item.source] = item.rel;
      return { source: item.source, target: item.target, rel: item.rel };
    });

    function list(names) {
      if (names.length < 2) return names.join("");
      return names.slice(0, -1).join(", ") + " and " + names[names.length - 1];
    }

    function describe(id) {
      var node = byId[id];
      var by = { about: [], uses: [], at: [], related: [] };
      Object.keys(near[id]).forEach(function (other) {
        by[near[id][other]].push(byId[other].label);
      });
      if (node.type !== "project") {
        var all = by.about.concat(by.uses, by.at);
        return node.label + " is " + (node.type === "org" ? "an " : "a ") + types[node.type] + " linking " + all.length +
          (all.length === 1 ? " project: " : " projects: ") + list(all) + ".";
      }
      var text = node.label + " is " + (node.group === "apps" ? "an " : "a ") + kinds[node.group] + ".";
      if (by.about.length) text += " About " + list(by.about) + ".";
      if (by.uses.length) text += " Uses " + list(by.uses) + ".";
      if (by.at.length) text += " Built at " + list(by.at) + ".";
      if (by.related.length) text += " Related to " + list(by.related) + ".";
      return text;
    }

    var svg = d3.select(host).append("svg")
      .attr("role", "group")
      .attr("aria-label", "Knowledge graph of the projects, their fields, methods and organizations");

    var edge = svg.append("g").selectAll("line").data(links).join("line")
      .attr("class", function (d) { return "kg-edge is-" + d.rel; });

    var rel = svg.append("g").selectAll("text").data(links).join("text")
      .attr("class", "kg-rel")
      .attr("text-anchor", "middle")
      .attr("dominant-baseline", "central")
      .text(function (d) { return words[d.rel]; });

    var node = svg.append("g").selectAll(".kg-node").data(nodes).join(function (enter) {
      return enter.append(function (d) {
        return document.createElementNS("http://www.w3.org/2000/svg", d.type === "project" ? "a" : "g");
      });
    }).attr("class", function (d) { return "kg-node is-" + d.type; });

    node.each(function (d) {
      var el = d3.select(this);
      var text = el.append("text").attr("text-anchor", "middle").text(d.label);
      if (d.type === "project") text.attr("y", 22);
      else if (d.type === "org") text.attr("y", 20);
      else text.attr("dominant-baseline", "central");
      if (d.type === "field") text.append("tspan").attr("class", "kg-count").attr("dx", 7).text(Object.keys(near[d.id]).length);
      var measured = text.node().getComputedTextLength();
      if (measured) d.w = measured + (d.type === "method" ? 26 : 10);

      if (d.type === "project") el.attr("href", "#" + d.id);
      else el.attr("tabindex", 0).attr("role", "button");

      if (d.type === "method") {
        el.insert("rect", "text").attr("class", "kg-pill").attr("x", -d.w / 2).attr("y", -13).attr("width", d.w).attr("height", 26).attr("rx", 13);
        return;
      }
      el.insert("rect", "text").attr("class", "kg-hit").attr("x", -d.w / 2).attr("y", -above[d.type])
        .attr("width", d.w).attr("height", above[d.type] + below[d.type]);
      if (d.type === "org") el.insert("circle", "text").attr("class", "kg-dot").attr("r", 3.5);
      else if (d.group === "research") el.insert("circle", "text").attr("class", "kg-mark").attr("r", 4.5);
      else if (d.group === "hackathons") el.insert("path", "text").attr("class", "kg-mark").attr("d", "M0 -6L6 0L0 6L-6 0Z");
      else if (d.group === "apps") el.insert("rect", "text").attr("class", "kg-mark").attr("x", -4.5).attr("y", -4.5).attr("width", 9).attr("height", 9);
    });

    // Where a line leaves a node: at the edge of a text label, or just outside a small mark.
    function gap(d, ux, uy) {
      if (d.type !== "field" && d.type !== "method") return 9;
      var rx = d.w / 2 + 6;
      var ry = 17;
      return 1 / Math.sqrt((ux * ux) / (rx * rx) + (uy * uy) / (ry * ry));
    }

    function bound() {
      nodes.forEach(function (d) {
        var side = Math.min(d.w / 2 + 4, width / 2);
        d.x = Math.max(side, Math.min(width - side, d.x));
        d.y = Math.max(above[d.type] + 6, Math.min(height - below[d.type] - 6, d.y));
      });
    }

    function draw() {
      bound();
      node.attr("transform", function (d) { return "translate(" + d.x.toFixed(1) + "," + d.y.toFixed(1) + ")"; });
      edge.each(function (d) {
        var dx = d.target.x - d.source.x;
        var dy = d.target.y - d.source.y;
        var length = Math.sqrt(dx * dx + dy * dy) || 1;
        var ux = dx / length;
        var uy = dy / length;
        var from = gap(d.source, ux, uy);
        var to = gap(d.target, ux, uy);
        if (from + to > length) from = to = length / 2;
        d.x1 = d.source.x + ux * from;
        d.y1 = d.source.y + uy * from;
        d.x2 = d.target.x - ux * to;
        d.y2 = d.target.y - uy * to;
      }).attr("x1", function (d) { return d.x1.toFixed(1); })
        .attr("y1", function (d) { return d.y1.toFixed(1); })
        .attr("x2", function (d) { return d.x2.toFixed(1); })
        .attr("y2", function (d) { return d.y2.toFixed(1); });
      rel.attr("x", function (d) { return ((d.x1 + d.x2) / 2).toFixed(1); })
        .attr("y", function (d) { return ((d.y1 + d.y2) / 2).toFixed(1); });
    }

    // Labels are wide and short, so nodes are kept apart as boxes rather than circles.
    function apart() {
      var pad = 9;
      for (var i = 0; i < nodes.length; i += 1) {
        for (var j = i + 1; j < nodes.length; j += 1) {
          var a = nodes[i];
          var b = nodes[j];
          var ox = (a.w + b.w) / 2 + pad - Math.abs(a.x - b.x);
          if (ox <= 0) continue;
          var ay = a.y + (below[a.type] - above[a.type]) / 2;
          var by = b.y + (below[b.type] - above[b.type]) / 2;
          var oy = (above[a.type] + below[a.type] + above[b.type] + below[b.type]) / 2 + pad - Math.abs(ay - by);
          if (oy <= 0) continue;
          if (ox < oy) {
            var sx = (ox / 2) * 0.7 * (a.x < b.x ? -1 : 1);
            a.x += sx;
            b.x -= sx;
          } else {
            var sy = (oy / 2) * 0.7 * (ay < by ? -1 : 1);
            a.y += sy;
            b.y -= sy;
          }
        }
      }
    }

    function size() {
      height = width >= 1000 ? 720 : 860;
      svg.attr("width", width).attr("height", height).attr("viewBox", "0 0 " + width + " " + height);
    }

    // Fields start on a ring, with neighbouring fields side by side, and every other node starts
    // between the things it links to. The simulation settles the rest.
    function seed() {
      var ring = ["f-bio", "f-tools", "f-sec", "f-edu", "f-life", "f-brain", "f-clin"];
      ring.forEach(function (id, i) {
        var angle = (i / ring.length) * 2 * Math.PI - Math.PI * 0.8;
        if (!byId[id]) return;
        byId[id].x = width / 2 + Math.cos(angle) * width * 0.36;
        byId[id].y = height / 2 + Math.sin(angle) * height * 0.34;
      });
      ["project", "method", "org"].forEach(function (type) {
        nodes.forEach(function (d, i) {
          if (d.type !== type) return;
          var x = 0;
          var y = 0;
          var n = 0;
          Object.keys(near[d.id]).forEach(function (other) {
            if (byId[other].x === undefined) return;
            x += byId[other].x;
            y += byId[other].y;
            n += 1;
          });
          d.x = (n ? x / n : width / 2) + Math.cos(i * 2.4) * 30;
          d.y = (n ? y / n : height / 2) + Math.sin(i * 2.4) * 30;
        });
      });
    }

    size();
    seed();

    var sim = d3.forceSimulation(nodes)
      .force("link", d3.forceLink(links).id(function (d) { return d.id; })
        .distance(function (d) { return d.rel === "about" ? 125 : d.rel === "uses" ? 170 : 95; })
        .strength(function (d) { return d.rel === "about" ? 0.5 : d.rel === "uses" ? 0.07 : d.rel === "at" ? 0.22 : 0.1; }))
      .force("charge", d3.forceManyBody().distanceMax(460)
        .strength(function (d) { return d.type === "project" ? -340 : -620; }))
      .force("x", d3.forceX(width / 2).strength(0.02))
      .force("y", d3.forceY(height / 2).strength(0.05))
      .force("bound", bound)
      .force("apart", apart)
      .stop();

    // What is in focus: the node under the pointer, or else the hub that was clicked.
    function focus() {
      var on = hover || picked;
      node.classed("is-dim", function (d) { return !!on && d.id !== on && !near[on][d.id]; })
        .classed("is-picked", function (d) { return d.id === picked; });
      edge.classed("is-on", function (d) { return !!on && (d.source.id === on || d.target.id === on); })
        .classed("is-dim", function (d) { return !!on && d.source.id !== on && d.target.id !== on; });
      rel.classed("is-on", function (d) { return !!on && (d.source.id === on || d.target.id === on); });
      info.textContent = on ? describe(on) : rest;
    }

    function act(event, d) {
      if (event.defaultPrevented) return;
      if (d.type === "project") {
        var index = slides.findIndex(function (slide) { return slide.getAttribute("data-slug") === d.id; });
        event.preventDefault();
        if (index >= 0) go(index, false, true);
        return;
      }
      picked = picked === d.id ? null : d.id;
      focus();
    }

    node.on("mouseenter", function (event, d) { hover = d.id; focus(); })
      .on("mouseleave", function () { hover = null; focus(); })
      .on("focus", function (event, d) { hover = d.id; focus(); })
      .on("blur", function () { hover = null; focus(); })
      .on("click", act)
      .on("keydown", function (event, d) {
        if (d.type === "project" || (event.key !== "Enter" && event.key !== " ")) return;
        act(event, d);
        event.preventDefault();
      })
      .on("dblclick", function (event, d) {
        d.fx = null;
        d.fy = null;
        if (!still.matches) sim.alpha(0.3).restart();
      });

    svg.on("click", function (event) {
      if (event.target !== svg.node() || !picked) return;
      picked = null;
      focus();
    });

    // A dragged node stays where it is dropped. Double-click lets it float again.
    node.call(d3.drag()
      .on("start", function (event, d) {
        if (!event.active && !still.matches) sim.alphaTarget(0.25).restart();
        d.fx = d.x;
        d.fy = d.y;
      })
      .on("drag", function (event, d) {
        d.fx = d.x = event.x;
        d.fy = d.y = event.y;
        draw();
      })
      .on("end", function (event) {
        if (event.active || still.matches) return;
        sim.alphaTarget(0).alpha(Math.max(sim.alpha(), 0.12)).restart();
      }));

    sim.tick(400);
    sim.on("tick", draw);
    draw();

    return {
      setCurrent: function (slug) {
        node.classed("is-current", function (d) { return d.id === slug; })
          .attr("aria-current", function (d) { return d.id === slug ? "true" : null; });
      },
      resize: function () {
        var next = host.clientWidth;
        if (!next || next === width) return;
        nodes.forEach(function (d) { d.x *= next / width; });
        width = next;
        size();
        sim.force("x", d3.forceX(width / 2).strength(0.02));
        sim.force("y", d3.forceY(height / 2).strength(0.05));
        if (still.matches) {
          sim.alpha(0.3).tick(120);
          draw();
        } else {
          sim.alpha(0.3).restart();
        }
      },
    };
  }

  if (map) {
    map.addEventListener("toggle", buildGraph);
    var lib = document.getElementById("d3-lib");
    if (lib && !window.d3) lib.addEventListener("load", buildGraph);
  }

  // On a phone the open map would push the first slide far down, so it starts folded there.
  if (map && window.matchMedia("(max-width: 699px)").matches) map.open = false;

  bar.hidden = false;
  deck.classList.add("is-live");

  var start = fromHash();
  if (start > 0) go(start, true);
  setCurrent(start > 0 ? start : 0, false);
  buildGraph();
})();
