(function () {
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var SVG_NS = "http://www.w3.org/2000/svg";
  var numberFormat = new Intl.NumberFormat("en-US");
  var ranges = document.getElementById("ranges");
  var status = document.getElementById("dash-status");
  var languages = document.getElementById("languages");
  var accountMetrics = document.getElementById("account-metrics");
  var charts = {};

  var state = { data: null, range: "all" };

  function formatNumber(value) {
    return numberFormat.format(value);
  }

  function niceMax(value) {
    if (value <= 1) return 1;
    var power = Math.pow(10, Math.floor(Math.log10(value)));
    var fraction = value / power;
    var nice = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 5 ? 5 : 10;
    return nice * power;
  }

  function svg(name, attributes) {
    var node = document.createElementNS(SVG_NS, name);
    Object.keys(attributes).forEach(function (key) {
      node.setAttribute(key, attributes[key]);
    });
    return node;
  }

  function focusChart(id, index) {
    var chart = charts[id];
    if (!chart || !chart.items.length) return;
    var item = chart.items[index];
    chart.readout.textContent = chart.caption(item);
    Array.prototype.forEach.call(chart.host.querySelectorAll("[role='button']"), function (group, groupIndex) {
      group.setAttribute("tabindex", groupIndex === index ? "0" : "-1");
    });
  }

  function drawChart(id, items, options) {
    var host = document.getElementById(id);
    var readout = document.getElementById(options.readout);
    var width = options.width;
    var height = options.height;
    var padLeft = 36;
    var padRight = 8;
    var padTop = 12;
    var padBottom = 28;
    var innerWidth = width - padLeft - padRight;
    var innerHeight = height - padTop - padBottom;
    var maxCount = items.reduce(function (max, item) {
      return Math.max(max, item.total);
    }, 0);
    var max = niceMax(maxCount);
    var gap = items.length > 18 ? 3 : 8;
    var barWidth = items.length ? (innerWidth - gap * Math.max(items.length - 1, 0)) / items.length : innerWidth;
    var baseline = padTop + innerHeight;
    var peak = 0;

    host.setAttribute("viewBox", "0 0 " + width + " " + height);
    host.replaceChildren();
    if (!items.length) {
      if (readout) readout.textContent = "";
      charts[id] = { host: host, readout: readout, items: [], caption: options.caption, peak: 0, prefer: null };
      return;
    }
    charts[id] = {
      host: host,
      readout: readout,
      items: items,
      caption: options.caption,
      peak: 0,
      prefer: options.prefer || null,
    };

    [max, max / 2, 0].forEach(function (tick) {
      var y = baseline - (tick / max) * innerHeight;
      host.appendChild(svg("line", { class: "grid", x1: padLeft, x2: width - padRight, y1: y, y2: y }));
      if (tick !== 0) {
        var tickLabel = svg("text", { x: padLeft - 8, y: y + 4, "text-anchor": "end" });
        tickLabel.textContent = formatNumber(tick);
        host.appendChild(tickLabel);
      }
    });

    items.forEach(function (item, index) {
      if (item.total > items[peak].total) peak = index;
      var x = padLeft + index * (barWidth + gap);
      var group = svg("g", {
        tabindex: "-1",
        role: "button",
        "aria-label": options.caption(item),
      });
      group.appendChild(svg("rect", {
        x: x,
        y: padTop,
        width: Math.max(barWidth, 1),
        height: innerHeight,
        fill: "transparent",
      }));
      var stacked = 0;
      item.parts.forEach(function (part) {
        var partHeight = maxCount === 0 ? 0 : (part.count / max) * innerHeight;
        var classes = part.className;
        if (options.dim && options.dim(item)) classes += " is-dim";
        group.appendChild(svg("rect", {
          class: classes,
          x: x,
          y: baseline - stacked - partHeight,
          width: Math.max(barWidth, 1),
          height: Math.max(partHeight, 0),
        }));
        stacked += partHeight;
      });
      group.addEventListener("mouseenter", function () { focusChart(id, index); });
      group.addEventListener("focus", function () { focusChart(id, index); });
      group.addEventListener("keydown", function (event) {
        var next = index;
        if (event.key === "ArrowRight" || event.key === "ArrowDown") next = Math.min(items.length - 1, index + 1);
        else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = Math.max(0, index - 1);
        else if (event.key === "Home") next = 0;
        else if (event.key === "End") next = items.length - 1;
        else return;
        event.preventDefault();
        focusChart(id, next);
        var groups = host.querySelectorAll("[role='button']");
        if (groups[next]) groups[next].focus();
      });
      host.appendChild(group);
      if (item.axis) {
        var axis = svg("text", { x: x + barWidth / 2, y: height - 8, "text-anchor": "middle" });
        axis.textContent = item.axis;
        host.appendChild(axis);
      }
    });

    charts[id].peak = peak;
    if (!host.dataset.bound) {
      host.dataset.bound = "true";
      host.addEventListener("mouseleave", function () {
        var chart = charts[id];
        if (!chart || !chart.items.length) return;
        var selected = chart.prefer ? chart.items.findIndex(chart.prefer) : -1;
        focusChart(id, selected >= 0 ? selected : chart.peak);
      });
    }
    var selected = options.prefer ? items.findIndex(options.prefer) : -1;
    focusChart(id, selected >= 0 ? selected : peak);
  }

  function monthItems(days, range) {
    var totals = {};
    days.forEach(function (day) {
      if (range !== "all" && !day.date.startsWith(String(range))) return;
      var key = day.date.slice(0, 7);
      totals[key] = (totals[key] || 0) + day.count;
    });
    var keys = Object.keys(totals).sort();
    if (!keys.length) return [];
    var cursor = new Date(Date.UTC(Number(keys[0].slice(0, 4)), Number(keys[0].slice(5, 7)) - 1, 1));
    var end = new Date(Date.UTC(Number(keys[keys.length - 1].slice(0, 4)), Number(keys[keys.length - 1].slice(5, 7)) - 1, 1));
    var items = [];
    while (cursor <= end) {
      var key = cursor.toISOString().slice(0, 7);
      var count = totals[key] || 0;
      var month = cursor.getUTCMonth();
      var year = cursor.getUTCFullYear();
      items.push({
        axis: range === "all" ? (month === 0 ? String(year) : "") : MONTHS[month],
        label: MONTHS[month] + " " + year,
        total: count,
        parts: [{ count: count, className: "bar" }],
      });
      cursor.setUTCMonth(cursor.getUTCMonth() + 1);
    }
    return items;
  }

  function repositoryItems(repositories, range, years) {
    var owned = repositories.filter(function (repo) { return !repo.fork; });
    if (range === "all") {
      return years.map(function (year) {
        var count = owned.filter(function (repo) {
          return repo.createdAt.slice(0, 4) === String(year.year);
        }).length;
        return {
          axis: String(year.year),
          label: String(year.year),
          total: count,
          parts: [{ count: count, className: "bar" }],
        };
      });
    }
    return MONTHS.map(function (month, index) {
      var key = String(range) + "-" + String(index + 1).padStart(2, "0");
      var count = owned.filter(function (repo) { return repo.createdAt.slice(0, 7) === key; }).length;
      return {
        axis: month,
        label: month + " " + range,
        total: count,
        parts: [{ count: count, className: "bar" }],
      };
    });
  }

  function renderLanguages(repositories) {
    var counts = {};
    repositories.forEach(function (repo) {
      if (repo.fork || !repo.language) return;
      counts[repo.language] = (counts[repo.language] || 0) + 1;
    });
    var entries = Object.keys(counts)
      .map(function (name) { return { name: name, count: counts[name] }; })
      .sort(function (a, b) { return b.count - a.count || a.name.localeCompare(b.name); });
    var max = entries.reduce(function (highest, entry) { return Math.max(highest, entry.count); }, 0);
    languages.replaceChildren();
    entries.forEach(function (entry) {
      var item = document.createElement("li");
      item.className = "lang-row";
      var name = document.createElement("span");
      name.textContent = entry.name;
      var track = document.createElement("span");
      track.className = "lang-track";
      var fill = document.createElement("span");
      fill.className = "lang-fill";
      fill.style.width = max ? (entry.count / max) * 100 + "%" : "0";
      track.appendChild(fill);
      var count = document.createElement("span");
      count.className = "lang-count";
      count.textContent = formatNumber(entry.count);
      item.append(name, track, count);
      languages.appendChild(item);
    });
  }

  function renderAccount(data) {
    var stars = data.repositories.reduce(function (sum, repo) { return sum + repo.stars; }, 0);
    accountMetrics.replaceChildren();
    [
      { value: stars, label: "Stars" },
      { value: data.followers, label: "Followers" },
      { value: data.following, label: "Following" },
    ].forEach(function (item) {
      var block = document.createElement("div");
      block.className = "metric";
      var value = document.createElement("div");
      value.className = "metric-value";
      value.textContent = formatNumber(item.value);
      var label = document.createElement("div");
      label.className = "metric-label";
      label.textContent = item.label;
      block.append(value, label);
      accountMetrics.appendChild(block);
    });
  }

  function valueCaption(item) {
    return item.label + " · " + formatNumber(item.total);
  }

  function selectRange(range) {
    state.range = range;
    var data = state.data;
    Array.prototype.forEach.call(ranges.querySelectorAll("button"), function (button) {
      button.setAttribute("aria-pressed", String(button.dataset.range === String(range)));
    });
    var selectedYear = range === "all" ? null : range;

    drawChart("contribution-chart", monthItems(data.days, range), {
      readout: "contribution-readout",
      width: 800,
      height: 220,
      caption: valueCaption,
    });

    drawChart("mix-chart", data.years.map(function (year) {
      var publicCount = Math.max(year.contributions - year.privateContributions, 0);
      return {
        axis: String(year.year),
        label: String(year.year),
        total: year.contributions,
        publicCount: publicCount,
        privateCount: year.privateContributions,
        parts: [
          { count: publicCount, className: "bar" },
          { count: year.privateContributions, className: "bar bar-private" },
        ],
      };
    }), {
      readout: "mix-readout",
      width: 800,
      height: 180,
      caption: function (item) {
        return item.label + " · " + formatNumber(item.publicCount) + " + " + formatNumber(item.privateCount);
      },
      dim: function (item) { return selectedYear !== null && item.label !== String(selectedYear); },
      prefer: function (item) { return selectedYear !== null && item.label === String(selectedYear); },
    });

    drawChart("commit-chart", data.years.map(function (year) {
      return {
        axis: String(year.year),
        label: String(year.year),
        total: year.commits,
        parts: [{ count: year.commits, className: "bar" }],
      };
    }), {
      readout: "commit-readout",
      width: 320,
      height: 180,
      caption: valueCaption,
      dim: function (item) { return selectedYear !== null && item.label !== String(selectedYear); },
      prefer: function (item) { return selectedYear !== null && item.label === String(selectedYear); },
    });

    drawChart("pull-chart", data.years.map(function (year) {
      return {
        axis: String(year.year),
        label: String(year.year),
        total: year.pullRequests,
        parts: [{ count: year.pullRequests, className: "bar" }],
      };
    }), {
      readout: "pull-readout",
      width: 320,
      height: 180,
      caption: valueCaption,
      dim: function (item) { return selectedYear !== null && item.label !== String(selectedYear); },
      prefer: function (item) { return selectedYear !== null && item.label === String(selectedYear); },
    });

    drawChart("repo-chart", repositoryItems(data.repositories, range, data.years), {
      readout: "repo-readout",
      width: 480,
      height: 180,
      caption: valueCaption,
    });
  }

  function render(data) {
    state.data = data;
    ranges.replaceChildren();
    [{ id: "all", label: "All" }].concat(data.years.slice().reverse().map(function (year) {
      return { id: String(year.year), label: String(year.year) };
    })).forEach(function (item) {
      var button = document.createElement("button");
      button.type = "button";
      button.dataset.range = item.id;
      button.textContent = item.label;
      button.setAttribute("aria-pressed", "false");
      button.addEventListener("click", function () {
        selectRange(item.id === "all" ? "all" : Number(item.id));
      });
      ranges.appendChild(button);
    });
    renderAccount(data);
    renderLanguages(data.repositories);
    selectRange("all");
  }

  fetch("data/github.json")
    .then(function (response) {
      if (!response.ok) throw new Error("missing");
      return response.json();
    })
    .then(render)
    .catch(function () {
      status.hidden = false;
      status.textContent = "GitHub statistics could not be loaded.";
    });
})();
