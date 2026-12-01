(function () {
  var MONTHS = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];
  var KINDS = [
    { key: "commits", label: "Commits", color: "var(--mark)" },
    { key: "pullRequests", label: "Pull requests", color: "var(--mark-2)" },
    { key: "reviews", label: "Code review", color: "var(--mark-3)" },
    { key: "issues", label: "Issues", color: "var(--mark-4)" },
  ];
  var AREA_ORDER = [
    "Computational biology",
    "Machine learning",
    "Computer vision",
    "Health",
    "Finance",
    "Software engineering",
  ];

  var status = document.getElementById("dash-status");
  var ranges = document.getElementById("ranges");
  var state = { data: null, range: "all" };

  function number(value) {
    return d3.format(",")(value);
  }

  function percent(part, whole) {
    if (!whole) return "0";
    var value = (100 * part) / whole;
    return value >= 10 ? String(Math.round(value)) : d3.format(".1f")(value);
  }

  function totalOf(repo) {
    return repo.commits + repo.pullRequests + repo.reviews + repo.issues;
  }

  function joinNames(repos) {
    var head = repos.slice(0, 3);
    var rest = repos.length - head.length;
    var names = head.map(function (repo) { return repo.name; });
    if (!names.length) return "no indexed repositories";
    if (rest === 0 && names.length === 1) return names[0];
    if (rest === 0 && names.length === 2) return names[0] + " and " + names[1];
    if (rest === 0) return names.slice(0, -1).join(", ") + ", and " + names[names.length - 1];
    return names.join(", ") + ", and " + number(rest) + (rest === 1 ? " other repository" : " other repositories");
  }

  function finding(node, text) {
    node.textContent = text;
    return {
      show: function (value) { node.textContent = value; },
      reset: function () { node.textContent = text; },
    };
  }

  function legend(node, items) {
    node.replaceChildren();
    items.forEach(function (item) {
      var entry = document.createElement("span");
      var mark = document.createElement("span");
      mark.className = item.className || "swatch";
      if (item.color) mark.style.background = item.color;
      entry.append(mark, document.createTextNode(item.label));
      node.appendChild(entry);
    });
  }

  function areaModel(repos) {
    var map = {};
    repos.forEach(function (repo) {
      repo.areas.forEach(function (name) {
        if (!map[name]) map[name] = { name: name, commits: 0, repositories: [] };
        map[name].commits += repo.commits;
        map[name].repositories.push(repo);
      });
    });
    return AREA_ORDER.filter(function (name) { return map[name]; }).map(function (name) { return map[name]; });
  }

  function drawActivity(data) {
    var totals = data.work.totals;
    var whole = KINDS.reduce(function (sum, kind) { return sum + totals[kind.key]; }, 0);
    var repos = data.work.repositories.slice().sort(function (a, b) { return totalOf(b) - totalOf(a); });
    var shown = repos.slice(0, 12);
    var mix = KINDS.filter(function (kind) { return totals[kind.key] > 0; })
      .map(function (kind) {
        return kind.label.toLowerCase() + " " + percent(totals[kind.key], whole) + " percent";
      })
      .join(", ");
    var caption = finding(
      document.getElementById("activity-caption"),
      "Contributed to " + joinNames(repos) + ". Of " + number(whole) + " indexed contributions, " + mix + ". Each bar is that repository's mix, and the number is its count."
    );

    var ring = d3.select("#activity-ring");
    ring.selectAll("*").remove();
    var size = 250;
    var radius = 92;
    var svg = ring.append("svg").attr("class", "figure-svg").attr("viewBox", "0 0 " + size + " " + size).attr("width", size).attr("height", size);
    var pie = d3.pie().sort(null).value(function (d) { return totals[d.key]; });
    var arc = d3.arc().innerRadius(radius * 0.62).outerRadius(radius);
    var arcs = pie(KINDS.filter(function (kind) { return totals[kind.key] > 0; }));
    var group = svg.append("g").attr("transform", "translate(" + size / 2 + "," + size / 2 + ")");
    group
      .selectAll("path")
      .data(arcs)
      .join("path")
      .attr("d", arc)
      .attr("fill", function (d) { return d.data.color; })
      .attr("tabindex", "0")
      .attr("role", "button")
      .attr("aria-label", function (d) {
        return d.data.label + ", " + number(totals[d.data.key]) + ", " + percent(totals[d.data.key], whole) + " percent";
      })
      .on("mouseenter focus", function (event, d) {
        centerValue.text(percent(totals[d.data.key], whole) + "%");
        centerLabel.text(d.data.label);
        caption.show(d.data.label + ": " + number(totals[d.data.key]) + " of " + number(whole) + " indexed contributions, " + percent(totals[d.data.key], whole) + " percent.");
      })
      .on("mouseleave blur", function () {
        centerValue.text(percent(totals.commits, whole) + "%");
        centerLabel.text("Commits");
        caption.reset();
      });
    var centerValue = group
      .append("text")
      .attr("class", "strong")
      .attr("text-anchor", "middle")
      .attr("dy", "0.35em")
      .attr("font-size", "20px")
      .text(percent(totals.commits, whole) + "%");
    var centerLabel = group
      .append("text")
      .attr("text-anchor", "middle")
      .attr("dy", "1.7em")
      .text("Commits");

    var host = d3.select("#activity-bars");
    host.selectAll("*").remove();
    var hostWidth = host.node().clientWidth || 640;
    var stacked = hostWidth < 720;
    var rowHeight = stacked ? 46 : 28;
    var labelWidth = stacked ? hostWidth : Math.max(180, d3.max(shown, function (repo) { return repo.name.length * 7.15; }));
    var barWidth = stacked ? hostWidth : 220;
    var width = stacked ? hostWidth : labelWidth + barWidth + 56;
    var height = shown.length * rowHeight + 8;
    var plot = host.append("svg").attr("class", "figure-svg").attr("width", width).attr("height", height).attr("viewBox", "0 0 " + width + " " + height);
    var rows = plot
      .selectAll("g")
      .data(shown)
      .join("g")
      .attr("transform", function (d, i) { return "translate(0," + i * rowHeight + ")"; })
      .attr("tabindex", "0")
      .attr("role", "button")
      .attr("aria-label", function (repo) {
        return repo.name + ", " + KINDS.map(function (kind) { return repo[kind.key] + " " + kind.label.toLowerCase(); }).join(", ");
      });
    rows
      .append("text")
      .attr("x", stacked ? 0 : labelWidth - 10)
      .attr("y", stacked ? 14 : 18)
      .attr("class", "strong")
      .attr("text-anchor", stacked ? "start" : "end")
      .text(function (repo) { return repo.name; });
    KINDS.forEach(function (kind, index) {
      rows
        .append("rect")
        .attr("x", function (repo) {
          var total = totalOf(repo) || 1;
          var offset = 0;
          for (var i = 0; i < index; i += 1) offset += barWidth * (repo[KINDS[i].key] / total);
          return (stacked ? 0 : labelWidth) + offset;
        })
        .attr("y", stacked ? 22 : 6)
        .attr("width", function (repo) {
          var total = totalOf(repo) || 1;
          return barWidth * (repo[kind.key] / total);
        })
        .attr("height", stacked ? 12 : 14)
        .attr("fill", kind.color);
    });
    rows
      .append("text")
      .attr("x", stacked ? hostWidth : labelWidth + barWidth + 8)
      .attr("y", stacked ? 14 : 18)
      .attr("text-anchor", stacked ? "end" : "start")
      .text(function (repo) { return number(totalOf(repo)); });
    rows
      .on("mouseenter focus", function (event, repo) {
        var parts = KINDS.filter(function (kind) { return repo[kind.key] > 0; })
          .map(function (kind) { return number(repo[kind.key]) + " " + kind.label.toLowerCase(); });
        caption.show(repo.name + " · " + parts.join(", ") + ".");
      })
      .on("mouseleave blur", function () { caption.reset(); });

    var activityLegend = document.querySelector(".activity-layout");
    if (!document.getElementById("activity-legend")) {
      var row = document.createElement("p");
      row.className = "legend";
      row.id = "activity-legend";
      activityLegend.insertAdjacentElement("afterend", row);
    }
    legend(
      document.getElementById("activity-legend"),
      KINDS.map(function (kind) { return { label: kind.label, color: kind.color }; })
    );
  }

  function drawAreas(data) {
    var areas = areaModel(data.work.repositories);
    var mostCommits = d3.max(areas, function (area) { return area.commits; }) || 0;
    var mostRepos = d3.max(areas, function (area) { return area.repositories.length; }) || 0;
    var commitLeaders = areas.filter(function (area) { return area.commits === mostCommits; });
    var repoLeaders = areas.filter(function (area) { return area.repositories.length === mostRepos; });
    var areaFinding = "No areas are indexed.";
    if (commitLeaders.length && repoLeaders.length) {
      var sameLeader = commitLeaders.length === 1 && repoLeaders.length === 1 && commitLeaders[0] === repoLeaders[0];
      areaFinding = sameLeader
        ? commitLeaders[0].name + " leads both commit volume (" + number(mostCommits) + ") and repository count (" + number(mostRepos) + ")."
        : (commitLeaders.length === 1
          ? commitLeaders[0].name + " accounts for the most commits (" + number(mostCommits) + ")."
          : joinNames(commitLeaders.map(function (area) { return { name: area.name }; })) + " share the most commits (" + number(mostCommits) + ").")
        + " "
        + (repoLeaders.length === 1
          ? repoLeaders[0].name + " covers the most repositories (" + number(mostRepos) + ")."
          : joinNames(repoLeaders.map(function (area) { return { name: area.name }; })) + " each cover " + number(mostRepos) + " repositories.");
      areaFinding += " Each polygon is scaled to its own largest axis, and a repository is counted on every area it matches.";
    }
    var caption = finding(document.getElementById("area-caption"), areaFinding);
    legend(document.getElementById("area-legend"), [
      { label: "Commits", className: "swatch-line" },
      { label: "Repositories", className: "swatch", color: "var(--mark-2)" },
    ]);
    var host = d3.select("#area-radar");
    host.selectAll("*").remove();
    if (areas.length < 3) return;
    var size = Math.max(600, Math.min(host.node().clientWidth || 640, 720));
    var svg = host.append("svg").attr("class", "figure-svg").attr("width", size).attr("height", size).attr("viewBox", "0 0 " + size + " " + size);
    var center = size / 2;
    var outer = size / 2 - 150;
    var maxCommits = d3.max(areas, function (area) { return area.commits; }) || 1;
    var maxRepos = d3.max(areas, function (area) { return area.repositories.length; }) || 1;
    var angle = function (index) { return (index / areas.length) * Math.PI * 2; };
    function point(index, distance) {
      return [Math.sin(angle(index)) * distance, -Math.cos(angle(index)) * distance];
    }
    var radial = d3.lineRadial().angle(function (d) { return d.angle; }).radius(function (d) { return d.radius; }).curve(d3.curveLinearClosed);
    var plot = svg.append("g").attr("transform", "translate(" + center + "," + center + ")");
    d3.range(1, 5).forEach(function (level) {
      plot
        .append("path")
        .attr("class", "grid-line")
        .attr("d", radial(areas.map(function (area, index) {
          return { angle: angle(index), radius: (outer * level) / 4 };
        })));
    });
    areas.forEach(function (area, index) {
      var end = point(index, outer);
      plot.append("line").attr("class", "grid-line").attr("x1", 0).attr("y1", 0).attr("x2", end[0]).attr("y2", end[1]);
      var label = point(index, outer + 34);
      var labelText = plot
        .append("text")
        .attr("class", "strong")
        .attr("x", label[0])
        .attr("y", label[1])
        .attr("text-anchor", label[0] > 12 ? "start" : label[0] < -12 ? "end" : "middle")
        .attr("dominant-baseline", "middle")
        .style("cursor", "pointer")
        .on("mouseenter focus", function () { showArea(area); })
        .on("mouseleave blur", function () { caption.reset(); });
      var words = area.name.split(" ");
      words.forEach(function (word, wordIndex) {
        labelText
          .append("tspan")
          .attr("x", label[0])
          .attr("dy", wordIndex === 0 ? -0.55 * (words.length - 1) + "em" : "1.15em")
          .text(word);
      });
    });
    function series(value, color, dash) {
      plot
        .append("path")
        .attr("d", radial(areas.map(function (area, index) {
          return { angle: angle(index), radius: outer * value(area) };
        })))
        .attr("fill", color)
        .attr("fill-opacity", 0.14)
        .attr("stroke", color)
        .attr("stroke-width", 1.5)
        .attr("stroke-dasharray", dash || null);
    }
    series(function (area) { return area.commits / maxCommits; }, "var(--mark)", null);
    series(function (area) { return area.repositories.length / maxRepos; }, "var(--mark-2)", "4 3");
    function showArea(area) {
      var names = area.repositories
        .slice()
        .sort(function (a, b) { return b.commits - a.commits; })
        .map(function (repo) { return repo.name; });
      caption.show(area.name + " · " + number(area.repositories.length) + " repositories · " + number(area.commits) + " commits. " + names.join(", ") + ".");
    }
    areas.forEach(function (area, index) {
      var dot = point(index, outer * (area.commits / maxCommits));
      plot
        .append("circle")
        .attr("cx", dot[0])
        .attr("cy", dot[1])
        .attr("r", 10)
        .attr("fill", "transparent")
        .attr("tabindex", "0")
        .attr("role", "button")
        .attr("aria-label", area.name + ", " + number(area.commits) + " commits, " + area.repositories.length + " repositories")
        .on("mouseenter focus", function () { showArea(area); })
        .on("mouseleave blur", function () { caption.reset(); });
    });
  }

  function growthMonths(data, range) {
    var totals = {};
    data.days.forEach(function (day) {
      var key = day.date.slice(0, 7);
      totals[key] = (totals[key] || 0) + day.count;
    });
    var created = {};
    data.repositories.forEach(function (repo) {
      if (repo.fork) return;
      var key = repo.createdAt.slice(0, 7);
      created[key] = (created[key] || 0) + 1;
    });
    var keys = Object.keys(totals).concat(Object.keys(created)).sort();
    if (!keys.length) return [];
    var cursor = new Date(Date.UTC(+keys[0].slice(0, 4), +keys[0].slice(5) - 1, 1));
    var end = new Date(Date.UTC(+keys[keys.length - 1].slice(0, 4), +keys[keys.length - 1].slice(5) - 1, 1));
    var running = 0;
    var months = [];
    while (cursor <= end) {
      var key = cursor.toISOString().slice(0, 7);
      running += created[key] || 0;
      months.push({
        key: key,
        year: cursor.getUTCFullYear(),
        label: MONTHS[cursor.getUTCMonth()] + " " + cursor.getUTCFullYear(),
        contributions: totals[key] || 0,
        cumulative: running,
      });
      cursor.setUTCMonth(cursor.getUTCMonth() + 1);
    }
    return range === "all" ? months : months.filter(function (month) { return month.year === range; });
  }

  function drawGrowth(data) {
    var months = growthMonths(data, state.range);
    var host = d3.select("#growth-chart");
    host.selectAll("*").remove();
    var node = host.node();
    if (!months.length) return;
    var tickCount = months.filter(function (month) {
      return months.length <= 12 || month.key.slice(5) === "01";
    }).length;
    var width = Math.max(node.clientWidth || 640, tickCount * 92);
    var height = 360;
    var margin = { top: 16, right: 72, bottom: 84, left: 72 };
    var peak = months.reduce(function (best, month) { return month.contributions > best.contributions ? month : best; }, months[0]);
    var caption = finding(
      document.getElementById("growth-caption"),
      (months[0].cumulative === 0
        ? "Public repositories reach " + number(months[months.length - 1].cumulative) + "."
        : "Public repositories grow from " + number(months[0].cumulative) + " to " + number(months[months.length - 1].cumulative) + ".")
      + " Contributions per month are highest in " + peak.label + "."
    );
    legend(document.getElementById("growth-legend"), [
      { label: "Cumulative public repositories", className: "swatch-line" },
      { label: "Contributions per month", className: "swatch-area" },
    ]);
    var svg = host.append("svg").attr("class", "figure-svg").attr("width", width).attr("height", height).attr("viewBox", "0 0 " + width + " " + height);
    var gradient = svg.append("defs").append("linearGradient").attr("id", "contribution-fade").attr("x1", "0").attr("y1", "0").attr("x2", "0").attr("y2", "1");
    gradient.append("stop").attr("offset", "0%").attr("stop-color", "var(--mark-2)").attr("stop-opacity", 0.42);
    gradient.append("stop").attr("offset", "100%").attr("stop-color", "var(--mark-2)").attr("stop-opacity", 0);
    var x = d3.scalePoint().domain(months.map(function (month) { return month.key; })).range([margin.left, width - margin.right]);
    var yRepo = d3.scaleLinear().domain([0, d3.max(months, function (month) { return month.cumulative; }) || 1]).nice().range([height - margin.bottom, margin.top]);
    var yWork = d3.scaleLinear().domain([0, d3.max(months, function (month) { return month.contributions; }) || 1]).nice().range([height - margin.bottom, margin.top]);
    var area = d3.area().x(function (month) { return x(month.key); }).y0(yWork(0)).y1(function (month) { return yWork(month.contributions); });
    var line = d3.line().x(function (month) { return x(month.key); }).y(function (month) { return yRepo(month.cumulative); });
    svg.append("g").attr("class", "axis").attr("transform", "translate(0," + (height - margin.bottom) + ")").call(
      d3.axisBottom(x).tickValues(months.filter(function (month) {
        return months.length <= 12 || month.key.slice(5) === "01";
      }).map(function (month) { return month.key; })).tickFormat(function (key) {
        var month = months.find(function (item) { return item.key === key; });
        return month.label;
      })
    ).selectAll("text").attr("transform", "rotate(-32)").style("text-anchor", "end");
    svg.append("g").attr("class", "axis").attr("transform", "translate(" + margin.left + ",0)").call(d3.axisLeft(yRepo).ticks(4).tickFormat(d3.format(",")));
    svg.append("g").attr("class", "axis").attr("transform", "translate(" + (width - margin.right) + ",0)").call(d3.axisRight(yWork).ticks(4).tickFormat(d3.format(",")));
    svg
      .append("text")
      .attr("class", "strong")
      .attr("transform", "rotate(-90)")
      .attr("x", -(margin.top + (height - margin.bottom)) / 2)
      .attr("y", 16)
      .attr("text-anchor", "middle")
      .text("Public repositories");
    svg
      .append("text")
      .attr("class", "strong")
      .attr("text-anchor", "middle")
      .attr("transform", "translate(" + (width - 18) + "," + ((margin.top + height - margin.bottom) / 2) + ") rotate(90)")
      .text("Contributions");
    svg.append("path").attr("d", area(months)).attr("fill", "url(#contribution-fade)");
    svg.append("path").attr("d", line(months)).attr("fill", "none").attr("stroke", "var(--mark)").attr("stroke-width", 1.6);
    var rule = svg.append("line").attr("class", "grid-line").attr("y1", margin.top).attr("y2", height - margin.bottom).attr("visibility", "hidden");
    svg
      .append("rect")
      .attr("x", margin.left)
      .attr("y", margin.top)
      .attr("width", width - margin.left - margin.right)
      .attr("height", height - margin.top - margin.bottom)
      .attr("fill", "transparent")
      .on("mousemove", function (event) {
        var pointer = d3.pointer(event);
        var nearest = months.reduce(function (best, month) {
          var distance = Math.abs(x(month.key) - pointer[0]);
          return !best || distance < best.distance ? { month: month, distance: distance } : best;
        }, null);
        rule.attr("visibility", "visible").attr("x1", x(nearest.month.key)).attr("x2", x(nearest.month.key));
        caption.show(nearest.month.label + " · " + number(nearest.month.cumulative) + " cumulative public repositories · " + number(nearest.month.contributions) + " contributions.");
      })
      .on("mouseleave", function () {
        rule.attr("visibility", "hidden");
        caption.reset();
      });
  }

  function render(data) {
    state.data = data;
    drawActivity(data);
    drawAreas(data);
    var years = data.years.map(function (year) { return year.year; });
    ranges.replaceChildren();
    [{ id: "all", label: "All" }].concat(years.slice().reverse().map(function (year) {
      return { id: String(year), label: String(year) };
    })).forEach(function (item) {
      var button = document.createElement("button");
      button.type = "button";
      button.textContent = item.label;
      button.setAttribute("aria-pressed", String((item.id === "all" && state.range === "all") || Number(item.id) === state.range));
      button.addEventListener("click", function () {
        state.range = item.id === "all" ? "all" : Number(item.id);
        Array.prototype.forEach.call(ranges.children, function (child) {
          child.setAttribute("aria-pressed", String(child === button));
        });
        drawGrowth(data);
      });
      ranges.appendChild(button);
    });
    drawGrowth(data);
  }

  var resizeTimer = 0;
  window.addEventListener("resize", function () {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(function () {
      if (state.data) {
        drawActivity(state.data);
        drawAreas(state.data);
        drawGrowth(state.data);
      }
    }, 150);
  });

  if (!window.d3) {
    status.hidden = false;
    status.textContent = "The chart library did not load.";
  } else {
    fetch("data/github.json")
      .then(function (response) {
        if (!response.ok) throw new Error("missing");
        return response.json();
      })
      .then(function (data) {
        if (!data.work) throw new Error("missing work");
        render(data);
      })
      .catch(function () {
        status.hidden = false;
        status.textContent = "GitHub statistics could not be loaded.";
      });
  }
})();
