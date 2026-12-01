(function () {
  var AREAS = [
    { name: "Computational biology", color: "var(--cat-1)" },
    { name: "Machine learning", color: "var(--cat-2)" },
    { name: "Computer vision", color: "var(--cat-3)" },
    { name: "Health", color: "var(--cat-4)" },
    { name: "Finance", color: "var(--cat-5)" },
    { name: "Software engineering", color: "var(--cat-6)" },
  ];
  var UNLABELED = { name: "No field matched", color: "var(--cat-none)" };
  var KINDS = [
    { key: "commits", label: "Commits", color: "var(--cat-1)" },
    { key: "pullRequests", label: "Pull requests", color: "var(--cat-2)" },
    { key: "reviews", label: "Reviews", color: "var(--cat-3)" },
    { key: "issues", label: "Issues", color: "var(--cat-4)" },
  ];
  var YEAR_KINDS = KINDS.concat([
    { key: "repositoriesCreated", label: "New repositories", color: "var(--cat-5)" },
    { key: "privateContributions", label: "Private, not itemized by GitHub", color: "var(--cat-none)" },
  ]);
  var GROUPS = [
    { key: "own", label: "Own repositories", color: "var(--cat-1)" },
    { key: "lab", label: "Kellis Lab", color: "var(--cat-2)" },
    { key: "team", label: "Other teams and open source", color: "var(--cat-3)" },
  ];
  var HEAT = ["var(--heat-0)", "var(--heat-1)", "var(--heat-2)", "var(--heat-3)", "var(--heat-4)"];
  var WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

  var number = d3.format(",");
  var parseDay = d3.utcParse("%Y-%m-%d");
  var parseMonth = d3.utcParse("%Y-%m");
  var dayLabel = d3.utcFormat("%A, %B %-d, %Y");
  var shortDay = d3.utcFormat("%B %-d, %Y");
  var monthLabel = d3.utcFormat("%B %Y");
  var tip = document.getElementById("tooltip");
  var status = document.getElementById("dash-status");
  var state = { model: null, focusMeasure: "repos", width: 0 };

  function percent(part, whole) {
    if (!whole) return "0%";
    var value = (100 * part) / whole;
    return (value >= 10 || value === 0 ? Math.round(value) : d3.format(".1f")(value)) + "%";
  }

  function plural(count, one, many) {
    return number(count) + " " + (count === 1 ? one : many);
  }

  function quarterOf(date) {
    return date.getUTCFullYear() + " Q" + (Math.floor(date.getUTCMonth() / 3) + 1);
  }

  function buildModel(data) {
    var login = data.login;
    var days = data.days.map(function (day) {
      return { key: day.date, date: parseDay(day.date), count: day.count };
    });
    var repos = data.work.repositories.map(function (repo) {
      var owner = repo.name.split("/")[0];
      var short = repo.name.split("/")[1];
      var months = repo.months || {};
      var keys = Object.keys(months).sort();
      var collab = repo.pullRequests + repo.reviews + repo.issues;
      return {
        name: repo.name,
        label: owner === login ? short : repo.name,
        owner: owner,
        private: repo.private,
        url: repo.url,
        commits: repo.commits,
        pullRequests: repo.pullRequests,
        reviews: repo.reviews,
        issues: repo.issues,
        collab: collab,
        total: repo.commits + collab,
        group: owner === login ? "own" : owner === "KellisLab" ? "lab" : "team",
        areas: AREAS.filter(function (area) { return repo.areas.indexOf(area.name) >= 0; }),
        months: months,
        monthKeys: keys,
      };
    });
    repos.forEach(function (repo) {
      repo.area = repo.areas[0] || UNLABELED;
    });
    repos.sort(function (a, b) { return b.total - a.total || d3.ascending(a.label, b.label); });
    var publicRepos = data.repositories
      .filter(function (repo) { return !repo.fork; })
      .map(function (repo) {
        return {
          name: repo.name,
          description: repo.description,
          created: new Date(repo.createdAt),
          language: repo.language,
          languages: repo.languages.map(function (lang) { return lang.name; }),
        };
      })
      .sort(function (a, b) { return a.created - b.created; });
    return {
      data: data,
      generated: new Date(data.generatedAt),
      days: days,
      years: data.years,
      repos: repos,
      publicRepos: publicRepos,
    };
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function legend(id, items) {
    var node = document.getElementById(id);
    node.replaceChildren();
    items.forEach(function (item) {
      var entry = el("span");
      var mark = el("span", "swatch" + (item.shape ? " swatch-" + item.shape : ""));
      if (item.shape === "line") mark.style.borderColor = item.color;
      else mark.style.background = item.color;
      entry.append(mark, document.createTextNode(item.label));
      node.appendChild(entry);
    });
    return node;
  }

  function caption(section, finding, guide) {
    var node = section.querySelector(".caption");
    if (!node) {
      node = el("p", "caption");
      section.appendChild(node);
    }
    node.replaceChildren(el("strong", "", finding), document.createTextNode(" " + guide));
  }

  function dataView(section, columns, rows) {
    var details = section.querySelector(".data-view");
    var open = details ? details.open : false;
    if (details) details.remove();
    details = el("details", "data-view");
    details.open = open;
    details.appendChild(el("summary", "", "Data table"));
    var scroll = el("div", "table-scroll");
    var table = el("table");
    var head = el("tr");
    columns.forEach(function (column) {
      head.appendChild(el("th", column.num ? "num" : "", column.label));
    });
    table.appendChild(el("thead")).appendChild(head);
    var body = table.appendChild(el("tbody"));
    rows.forEach(function (row) {
      var tr = el("tr");
      row.forEach(function (value, index) {
        var numeric = columns[index].num;
        tr.appendChild(el("td", numeric ? "num" : "", numeric ? number(value) : String(value)));
      });
      body.appendChild(tr);
    });
    scroll.appendChild(table);
    details.appendChild(scroll);
    section.appendChild(details);
  }

  function svgIn(id, width, height, label) {
    var host = d3.select("#" + id);
    host.selectAll("*").remove();
    return host
      .append("svg")
      .attr("class", "figure-svg")
      .attr("width", width)
      .attr("height", height)
      .attr("viewBox", "0 0 " + width + " " + height)
      .attr("role", "group")
      .attr("aria-label", label);
  }

  function hostWidth(id) {
    return document.getElementById(id).clientWidth || 720;
  }

  function hbar(x, y, w, h, r) {
    if (w <= 0) return "";
    r = Math.min(r, w, h / 2);
    return "M" + x + "," + y + "H" + (x + w - r) + "a" + r + "," + r + " 0 0 1 " + r + "," + r +
      "V" + (y + h - r) + "a" + r + "," + r + " 0 0 1 " + -r + "," + r + "H" + x + "Z";
  }

  function vbar(x, y, w, h, r) {
    if (h <= 0) return "";
    r = Math.min(r, h, w / 2);
    return "M" + x + "," + (y + h) + "V" + (y + r) + "a" + r + "," + r + " 0 0 1 " + r + "," + -r +
      "H" + (x + w - r) + "a" + r + "," + r + " 0 0 1 " + r + "," + r + "V" + (y + h) + "Z";
  }

  function stackedRow(group, items, scale, y, height, round) {
    var cumulative = 0;
    var last = -1;
    items.forEach(function (item, index) { if (item.value > 0) last = index; });
    items.forEach(function (item, index) {
      if (item.value <= 0) return;
      var x0 = scale(cumulative);
      cumulative += item.value;
      var x1 = scale(cumulative);
      var width = Math.max(1, x1 - x0 - (index === last ? 0 : 2));
      group
        .append("path")
        .attr("d", index === last && round ? hbar(x0, y, width, height, 4) : hbar(x0, y, width, height, 0))
        .style("fill", item.color);
    });
    return scale(cumulative);
  }

  function showTip(event, content) {
    tip.replaceChildren();
    if (content.title) tip.appendChild(el("div", "tooltip-title", content.title));
    (content.rows || []).forEach(function (row) {
      var line = el("div", "tooltip-row");
      if (row.color) {
        var key = el("span", "tooltip-key");
        key.style.background = row.color;
        line.appendChild(key);
      }
      line.append(el("b", "", row.value), document.createTextNode(row.label ? " " + row.label : ""));
      tip.appendChild(line);
    });
    if (content.note) tip.appendChild(el("div", "tooltip-note", content.note));
    tip.hidden = false;
    var x;
    var y;
    if (event && "clientX" in event) {
      x = event.clientX;
      y = event.clientY;
    } else {
      var box = event.target.getBoundingClientRect();
      x = box.left + box.width / 2;
      y = box.top;
    }
    var width = tip.offsetWidth;
    var height = tip.offsetHeight;
    var left = x + 14 + width > window.innerWidth - 8 ? x - 14 - width : x + 14;
    var top = y + 14 + height > window.innerHeight - 8 ? y - 14 - height : y + 14;
    tip.style.left = Math.max(8, left) + "px";
    tip.style.top = Math.max(8, top) + "px";
  }

  function hideTip() {
    tip.hidden = true;
  }

  function bindTip(selection, content, dim) {
    selection
      .on("pointerenter pointermove focus", function (event, d) {
        var target = this;
        if (dim) selection.style("opacity", function () { return this === target ? 1 : 0.4; });
        showTip(event, content(d));
      })
      .on("pointerleave blur", function () {
        if (dim) selection.style("opacity", null);
        hideTip();
      });
  }

  function heatScale(values) {
    var positive = values.filter(function (value) { return value > 0; }).sort(d3.ascending);
    var cuts = [0.25, 0.5, 0.75].map(function (p) { return Math.ceil(d3.quantileSorted(positive, p) || 1); });
    cuts = cuts.filter(function (cut, index) { return index === 0 || cut > cuts[index - 1]; });
    var bins = [{ min: 0, max: 0 }];
    var low = 1;
    cuts.concat([Infinity]).forEach(function (cut) {
      if (cut === Infinity || cut >= low) {
        bins.push({ min: low, max: cut });
        low = cut + 1;
      }
    });
    bins = bins.slice(0, 5);
    function level(value) {
      for (var i = 0; i < bins.length; i += 1) if (value <= bins[i].max) return i;
      return bins.length - 1;
    }
    return {
      color: function (value) { return HEAT[level(value)]; },
      legend: bins.map(function (bin, index) {
        var label = bin.max === Infinity ? bin.min + "+" : bin.min === bin.max ? String(bin.min) : bin.min + "–" + bin.max;
        return { label: label, color: HEAT[index] };
      }),
    };
  }

  function heatLegend(id, scale, unit) {
    var node = document.getElementById(id);
    node.replaceChildren();
    var lead = el("span", "", unit);
    node.appendChild(lead);
    scale.legend.forEach(function (bin) {
      var entry = el("span");
      var mark = el("span", "swatch");
      mark.style.background = bin.color;
      entry.append(mark, document.createTextNode(bin.label));
      node.appendChild(entry);
    });
  }

  function streaks(days) {
    var best = { length: 0, end: null };
    var run = 0;
    days.forEach(function (day) {
      run = day.count > 0 ? run + 1 : 0;
      if (run > best.length) best = { length: run, end: day.date };
    });
    return best;
  }

  function drawKeyFigures(model) {
    var days = model.days;
    var firstActive = days.find(function (day) { return day.count > 0; });
    var span = days.filter(function (day) { return day.date >= firstActive.date; });
    var active = span.filter(function (day) { return day.count > 0; }).length;
    var total = d3.sum(days, function (day) { return day.count; });
    var streak = streaks(days);
    var fields = AREAS.filter(function (area) {
      return model.repos.some(function (repo) { return repo.areas.indexOf(area) >= 0; });
    }).length;
    var owners = new Set(model.repos.map(function (repo) { return repo.owner; })).size;
    var items = [
      { label: "Contributions", value: number(total), unit: "since " + d3.utcFormat("%b %Y")(firstActive.date) },
      { label: "Active days", value: number(active), unit: percent(active, span.length) + " of days" },
      { label: "Longest streak", value: number(streak.length), unit: "days" },
      { label: "Repositories", value: number(model.repos.length), unit: plural(owners, "owner", "owners") },
      { label: "Fields", value: number(fields), unit: "of " + AREAS.length },
      { label: "Organizations", value: number(model.data.organizations.length), unit: "" },
    ];
    var list = document.getElementById("key-figures");
    list.replaceChildren();
    items.forEach(function (item) {
      var row = el("div");
      var value = el("dd", "", item.value);
      if (item.unit) value.appendChild(el("span", "", item.unit));
      row.append(el("dt", "", item.label), value);
      list.appendChild(row);
    });
    document.getElementById("dash-lede").textContent =
      "Drawn from the GitHub API on " + shortDay(model.generated) +
      ". Private repositories are counted but not linked, and GitHub search indexes only default branches, so every figure here is a lower bound.";
  }

  function drawCalendar(model) {
    var section = document.getElementById("fig-calendar");
    var days = model.days;
    var scale = heatScale(days.map(function (day) { return day.count; }));
    heatLegend("calendar-legend", scale, "Contributions per day");
    var byYear = d3.groups(days, function (day) { return day.date.getUTCFullYear(); });
    var step = 13;
    var cell = 11;
    var left = 34;
    var head = 18;
    var blockHeight = head + 7 * step + 14;
    var width = left + 54 * step;
    var svg = svgIn("calendar", width, byYear.length * blockHeight, "Daily contribution calendar");
    byYear.forEach(function (entry, index) {
      var year = entry[0];
      var start = d3.utcYear(entry[1][0].date);
      var block = svg.append("g").attr("transform", "translate(0," + index * blockHeight + ")");
      block.append("text").attr("class", "strong").attr("x", 0).attr("y", 12).text(year);
      d3.utcMonths(start, d3.utcYear.offset(start, 1)).forEach(function (month) {
        block
          .append("text")
          .attr("class", "small")
          .attr("x", left + d3.utcMonday.count(d3.utcMonday.floor(start), month) * step + (month.getUTCDay() === 1 ? 0 : step))
          .attr("y", 12)
          .text(d3.utcFormat("%b")(month));
      });
      [0, 2, 4].forEach(function (row) {
        block
          .append("text")
          .attr("class", "small")
          .attr("x", 0)
          .attr("y", head + row * step + cell - 1)
          .text(WEEKDAYS[row].slice(0, 3));
      });
      var cells = block
        .selectAll("rect")
        .data(entry[1])
        .join("rect")
        .attr("x", function (day) { return left + d3.utcMonday.count(d3.utcMonday.floor(start), day.date) * step; })
        .attr("y", function (day) { return head + ((day.date.getUTCDay() + 6) % 7) * step; })
        .attr("width", cell)
        .attr("height", cell)
        .attr("rx", 2)
        .style("fill", function (day) { return scale.color(day.count); });
      bindTip(cells, function (day) {
        return { title: dayLabel(day.date), rows: [{ value: number(day.count), label: day.count === 1 ? "contribution" : "contributions" }] };
      });
    });

    var weekday = WEEKDAYS.map(function (name, index) {
      var matching = days.filter(function (day) { return (day.date.getUTCDay() + 6) % 7 === index; });
      return { name: name, total: d3.sum(matching, function (day) { return day.count; }) };
    });
    var total = d3.sum(weekday, function (day) { return day.total; });
    var wWidth = Math.min(320, Math.max(240, hostWidth("weekday")));
    var wSvg = svgIn("weekday", wWidth, 7 * 26 + 30, "Share of contributions by weekday");
    wSvg.append("text").attr("class", "strong").attr("x", 0).attr("y", 12).text("Share by weekday");
    var x = d3.scaleLinear().domain([0, d3.max(weekday, function (day) { return day.total; })]).range([0, wWidth - 120]);
    var rows = wSvg
      .selectAll("g.row")
      .data(weekday)
      .join("g")
      .attr("class", "row")
      .attr("transform", function (day, index) { return "translate(0," + (30 + index * 26) + ")"; })
      .attr("tabindex", 0);
    rows.append("rect").attr("class", "hit").attr("width", wWidth).attr("height", 24).attr("y", -4).style("fill", "transparent");
    rows.append("text").attr("x", 0).attr("y", 11).text(function (day) { return day.name.slice(0, 3); });
    rows.append("path").attr("d", function (day) { return hbar(40, 0, x(day.total), 14, 4); }).style("fill", "var(--cat-1)");
    rows
      .append("text")
      .attr("class", "strong")
      .attr("x", function (day) { return 46 + x(day.total); })
      .attr("y", 11)
      .text(function (day) { return percent(day.total, total); });
    bindTip(rows, function (day) {
      return { title: day.name, rows: [{ value: number(day.total), label: "contributions, " + percent(day.total, total) }] };
    }, true);

    var streak = streaks(days);
    var busiest = days.reduce(function (best, day) { return day.count > best.count ? day : best; }, days[0]);
    var firstActive = days.find(function (day) { return day.count > 0; });
    var span = days.filter(function (day) { return day.date >= firstActive.date; });
    var active = span.filter(function (day) { return day.count > 0; }).length;
    var lead = weekday.slice().sort(function (a, b) { return b.total - a.total; })[0];
    var weekend = weekday[5].total + weekday[6].total;
    caption(
      section,
      "Active on " + number(active) + " of " + number(span.length) + " days. The longest streak ran " + plural(streak.length, "day", "days") + ", ending " + shortDay(streak.end) + ".",
      "The busiest single day was " + shortDay(busiest.date) + " with " + number(busiest.count) + " contributions. " +
        lead.name + " carries the most work, and weekends carry " + percent(weekend, total) + ". Each square is one day, and darker squares hold more contributions."
    );
    var monthly = d3.rollups(days, function (list) { return d3.sum(list, function (day) { return day.count; }); }, function (day) { return day.key.slice(0, 7); });
    dataView(section, [{ label: "Month" }, { label: "Contributions", num: true }], monthly.map(function (row) {
      return [monthLabel(parseMonth(row[0])), row[1]];
    }));
  }

  function drawYears(model) {
    var section = document.getElementById("fig-years");
    var years = model.years;
    var kinds = YEAR_KINDS.filter(function (kind) { return d3.sum(years, function (year) { return year[kind.key]; }) > 0; });
    legend("years-legend", kinds.map(function (kind) { return { label: kind.label, color: kind.color }; }));
    var width = hostWidth("years");
    var left = 48;
    var right = 64;
    var rowStep = 38;
    var totals = years.map(function (year) { return d3.sum(kinds, function (kind) { return year[kind.key]; }); });
    var x = d3.scaleLinear().domain([0, d3.max(totals)]).range([0, width - left - right]);
    var svg = svgIn("years", width, years.length * rowStep + 24, "Contributions by year and type");
    var axis = svg.append("g").attr("class", "axis").attr("transform", "translate(" + left + "," + (years.length * rowStep + 2) + ")");
    axis.call(d3.axisBottom(x).ticks(Math.max(2, Math.floor(width / 140))).tickFormat(number).tickSize(0).tickPadding(8)).select(".domain").remove();
    x.ticks(Math.max(2, Math.floor(width / 140))).forEach(function (tick) {
      svg.append("line").attr("class", "grid-line").attr("x1", left + x(tick)).attr("x2", left + x(tick)).attr("y1", 0).attr("y2", years.length * rowStep);
    });
    var rows = svg
      .selectAll("g.row")
      .data(years)
      .join("g")
      .attr("class", "row")
      .attr("transform", function (year, index) { return "translate(0," + (index * rowStep + 8) + ")"; })
      .attr("tabindex", 0);
    rows.append("rect").attr("class", "hit").attr("width", width).attr("height", rowStep - 4).attr("y", -8).style("fill", "transparent");
    rows.append("text").attr("class", "strong").attr("x", 0).attr("y", 16).text(function (year) { return year.year; });
    rows.each(function (year, index) {
      var group = d3.select(this).append("g").attr("transform", "translate(" + left + ",0)");
      var end = stackedRow(group, kinds.map(function (kind) { return { value: year[kind.key], color: kind.color }; }), x, 2, 20, true);
      group.append("text").attr("class", "strong").attr("x", end + 6).attr("y", 16).text(number(totals[index]));
    });
    bindTip(rows, function (year) {
      return {
        title: String(year.year) + (year.year === model.generated.getUTCFullYear() ? ", through " + shortDay(model.generated) : ""),
        rows: kinds.map(function (kind) { return { color: kind.color, value: number(year[kind.key]), label: kind.label }; }),
      };
    }, true);

    var first = years[0];
    var last = years[years.length - 1];
    caption(
      section,
      "The private share of contributions fell from " + percent(first.privateContributions, first.contributions) + " in " + first.year + " to " + percent(last.privateContributions, last.contributions) + " in " + last.year + ".",
      last.year + " brought " + plural(last.repositoriesCreated, "new repository", "new repositories") + " and " + plural(last.commits, "public commit", "public commits") +
        ". GitHub reports private contributions as one number, so the grey segment is not split by type. " + last.year + " runs through " + shortDay(model.generated) + "."
    );
    dataView(section, [{ label: "Year" }].concat(kinds.map(function (kind) { return { label: kind.label, num: true }; })).concat([{ label: "Total", num: true }]),
      years.map(function (year, index) {
        return [year.year].concat(kinds.map(function (kind) { return year[kind.key]; })).concat([totals[index]]);
      }));
  }

  function drawRepos(model) {
    var section = document.getElementById("fig-repos");
    legend("repos-legend", KINDS.map(function (kind) { return { label: kind.label, color: kind.color }; }));
    var shown = model.repos.slice(0, 15);
    var rest = model.repos.slice(15);
    var restRow = { label: plural(rest.length, "other repository", "other repositories"), rest: true, total: 0 };
    KINDS.forEach(function (kind) {
      restRow[kind.key] = d3.sum(rest, function (repo) { return repo[kind.key]; });
      restRow.total += restRow[kind.key];
    });
    var rows = shown.concat([restRow]);
    var width = hostWidth("repos");
    var narrow = width < 640;
    var labelWidth = narrow ? 0 : Math.min(260, 16 + d3.max(rows, function (row) { return (row.label.length + (row.private ? 9 : 0)) * 6.6; }));
    var rowStep = narrow ? 42 : 28;
    var barTop = narrow ? 20 : 4;
    var right = 56;
    var x = d3.scaleLinear().domain([0, d3.max(rows, function (row) { return row.total; })]).range([0, width - labelWidth - right]);
    var svg = svgIn("repos", width, rows.length * rowStep + 4, "Contributions by repository");
    var groups = svg
      .selectAll("g.row")
      .data(rows)
      .join("g")
      .attr("class", "row")
      .attr("transform", function (row, index) { return "translate(0," + index * rowStep + ")"; })
      .attr("tabindex", 0);
    groups.append("rect").attr("class", "hit").attr("width", width).attr("height", rowStep).style("fill", "transparent");
    var names = groups
      .append("text")
      .attr("class", function (row) { return row.rest ? "" : "strong"; })
      .attr("x", narrow ? 0 : labelWidth - 12)
      .attr("y", narrow ? 13 : 15)
      .attr("text-anchor", narrow ? "start" : "end");
    names.append("tspan").text(function (row) { return row.label; });
    names
      .filter(function (row) { return row.private; })
      .append("tspan")
      .attr("class", "small")
      .style("fill", "var(--muted)")
      .text("  private");
    groups.each(function (row) {
      var group = d3.select(this).append("g").attr("transform", "translate(" + labelWidth + ",0)");
      var end = stackedRow(group, KINDS.map(function (kind) { return { value: row[kind.key], color: kind.color }; }), x, barTop, 14, true);
      group.append("text").attr("class", "strong").attr("x", end + 6).attr("y", barTop + 11).text(number(row.total));
    });
    bindTip(groups, function (row) {
      return {
        title: row.label + (row.private ? " (private)" : ""),
        rows: KINDS.filter(function (kind) { return row[kind.key] > 0; }).map(function (kind) {
          return { color: kind.color, value: number(row[kind.key]), label: kind.label.toLowerCase() };
        }),
        note: row.rest ? "" : row.monthKeys.length ? "Active " + monthLabel(parseMonth(row.monthKeys[0])) + (row.monthKeys.length > 1 ? " to " + monthLabel(parseMonth(row.monthKeys[row.monthKeys.length - 1])) : "") : "",
      };
    }, true);

    var total = d3.sum(model.repos, function (repo) { return repo.total; });
    var top = model.repos[0];
    var topFive = d3.sum(model.repos.slice(0, 5), function (repo) { return repo.total; });
    var peakMonth = top.monthKeys.reduce(function (best, key) { return top.months[key] > top.months[best] ? key : best; }, top.monthKeys[0]);
    var burst = peakMonth && top.months[peakMonth] / top.commits > 0.8;
    caption(
      section,
      top.label + " holds " + percent(top.total, total) + " of indexed contributions, and the top five hold " + percent(topFive, total) + ".",
      (burst
        ? number(top.months[peakMonth]) + " of its " + number(top.commits) + " commits are dated " + monthLabel(parseMonth(peakMonth)) + ", which points to imported history more than a month of steady work. "
        : "") +
        "Each bar is split by contribution type, and the last row folds in the " + plural(rest.length, "remaining repository", "remaining repositories") + "."
    );
    dataView(section, [{ label: "Repository" }, { label: "Visibility" }].concat(KINDS.map(function (kind) { return { label: kind.label, num: true }; })).concat([{ label: "Total", num: true }]),
      model.repos.map(function (repo) {
        return [repo.name, repo.private ? "Private" : "Public"].concat(KINDS.map(function (kind) { return repo[kind.key]; })).concat([repo.total]);
      }));
  }

  function drawCollab(model) {
    var section = document.getElementById("fig-collab");
    legend("collab-legend", GROUPS.map(function (group) { return { label: group.label, color: group.color, shape: "dot" }; }));
    var repos = model.repos;
    var width = hostWidth("collab");
    var height = Math.min(420, Math.max(300, width * 0.5));
    var margin = { top: 16, right: 24, bottom: 48, left: 56 };
    var maxX = d3.max(repos, function (repo) { return repo.commits; });
    var maxY = d3.max(repos, function (repo) { return repo.collab; });
    var x = d3.scaleSymlog().constant(1).domain([0, maxX * 1.15]).range([margin.left, width - margin.right]);
    var y = d3.scaleSymlog().constant(1).domain([0, maxY * 1.3]).range([height - margin.bottom, margin.top]);
    var ticks = [0, 1, 3, 10, 30, 100, 300, 1000, 3000];
    var svg = svgIn("collab", width, height, "Commits against pull requests, reviews, and issues per repository");
    ticks.filter(function (tick) { return tick <= maxX * 1.15; }).forEach(function (tick) {
      svg.append("line").attr("class", "grid-line").attr("x1", x(tick)).attr("x2", x(tick)).attr("y1", margin.top).attr("y2", height - margin.bottom);
      svg.append("text").attr("class", "small").attr("x", x(tick)).attr("y", height - margin.bottom + 16).attr("text-anchor", "middle").text(number(tick));
    });
    ticks.filter(function (tick) { return tick <= maxY * 1.3; }).forEach(function (tick) {
      svg.append("line").attr("class", "grid-line").attr("x1", margin.left).attr("x2", width - margin.right).attr("y1", y(tick)).attr("y2", y(tick));
      svg.append("text").attr("class", "small").attr("x", margin.left - 8).attr("y", y(tick) + 4).attr("text-anchor", "end").text(number(tick));
    });
    svg.append("text").attr("x", (margin.left + width - margin.right) / 2).attr("y", height - 8).attr("text-anchor", "middle").text("Commits →");
    svg
      .append("text")
      .attr("transform", "translate(14," + (margin.top + height - margin.bottom) / 2 + ") rotate(-90)")
      .attr("text-anchor", "middle")
      .text("Pull requests, reviews, issues →");
    var colorOf = function (repo) { return GROUPS.find(function (group) { return group.key === repo.group; }).color; };
    var ordered = repos.slice().sort(function (a, b) { return a.total - b.total; });
    svg
      .append("g")
      .selectAll("circle")
      .data(ordered)
      .join("circle")
      .attr("cx", function (repo) { return x(repo.commits); })
      .attr("cy", function (repo) { return y(repo.collab); })
      .attr("r", 5)
      .style("fill", colorOf)
      .style("stroke", "var(--bg)")
      .style("stroke-width", 2);
    var labelled = repos.slice(0, 4).concat(repos.slice().sort(function (a, b) { return b.collab - a.collab; }).slice(0, 2));
    labelled = labelled.filter(function (repo, index) { return labelled.indexOf(repo) === index; });
    labelled.forEach(function (repo) {
      var px = x(repo.commits);
      var end = px > width * 0.72;
      svg
        .append("text")
        .attr("class", "strong small")
        .attr("x", px + (end ? -9 : 9))
        .attr("y", y(repo.collab) - 7)
        .attr("text-anchor", end ? "end" : "start")
        .text(repo.label.replace("KellisLab/", ""));
    });
    var focus = svg.append("circle").attr("r", 8).style("fill", "none").style("stroke", "var(--fg)").style("stroke-width", 1.5).attr("visibility", "hidden");
    var delaunay = d3.Delaunay.from(repos, function (repo) { return x(repo.commits); }, function (repo) { return y(repo.collab); });
    svg
      .append("rect")
      .attr("x", margin.left - 10)
      .attr("y", margin.top - 10)
      .attr("width", width - margin.left - margin.right + 20)
      .attr("height", height - margin.top - margin.bottom + 20)
      .style("fill", "transparent")
      .on("pointermove", function (event) {
        var point = d3.pointer(event);
        var repo = repos[delaunay.find(point[0], point[1])];
        var distance = Math.hypot(x(repo.commits) - point[0], y(repo.collab) - point[1]);
        if (distance > 40) {
          focus.attr("visibility", "hidden");
          hideTip();
          return;
        }
        var same = repos.filter(function (other) { return other.commits === repo.commits && other.collab === repo.collab; });
        focus.attr("visibility", "visible").attr("cx", x(repo.commits)).attr("cy", y(repo.collab));
        showTip(event, {
          title: same.length > 1 ? plural(same.length, "repository", "repositories") + " here" : repo.label,
          rows: [
            { value: number(repo.commits), label: repo.commits === 1 ? "commit" : "commits" },
            { value: number(repo.collab), label: "pull requests, reviews, and issues" },
          ],
          note: same.length > 1 ? same.slice(0, 6).map(function (other) { return other.label; }).join(", ") + (same.length > 6 ? ", and " + (same.length - 6) + " more" : "") : GROUPS.find(function (group) { return group.key === repo.group; }).label,
        });
      })
      .on("pointerleave", function () {
        focus.attr("visibility", "hidden");
        hideTip();
      });

    var collabTotal = d3.sum(repos, function (repo) { return repo.collab; });
    var labCollab = d3.sum(repos.filter(function (repo) { return repo.group === "lab"; }), function (repo) { return repo.collab; });
    var solo = repos.filter(function (repo) { return repo.collab === 0; });
    var commitsTotal = d3.sum(repos, function (repo) { return repo.commits; });
    var soloCommits = d3.sum(solo, function (repo) { return repo.commits; });
    caption(
      section,
      percent(labCollab, collabTotal) + " of pull requests, reviews, and issues happened in Kellis Lab repositories, while " + percent(soloCommits, commitsTotal) + " of commits went to repositories with none at all.",
      "Each dot is a repository. Further right means more commits, higher means more shared work through pull requests, reviews, and issues. Both axes are compressed so single contributions stay visible next to hundreds. Hover for repositories that share a spot."
    );
    dataView(section, [{ label: "Repository" }, { label: "Owner" }, { label: "Commits", num: true }, { label: "Pull requests, reviews, issues", num: true }],
      repos.map(function (repo) {
        return [repo.name, GROUPS.find(function (group) { return group.key === repo.group; }).label, repo.commits, repo.collab];
      }));
  }

  function drawFields(model) {
    var section = document.getElementById("fig-fields");
    var rows = model.repos
      .filter(function (repo) { return repo.areas.length; })
      .sort(function (a, b) {
        return AREAS.indexOf(a.area) - AREAS.indexOf(b.area) || b.total - a.total;
      });
    var width = Math.max(hostWidth("fields"), 760);
    var labelWidth = Math.min(270, 16 + d3.max(rows, function (row) { return row.label.length * 6.6; }));
    var barWidth = 150;
    var colWidth = Math.min(96, (width - labelWidth - barWidth - 60) / AREAS.length);
    var head = 62;
    var rowStep = 20;
    var gridRight = labelWidth + colWidth * AREAS.length;
    var svg = svgIn("fields", width, head + rows.length * rowStep + 8, "Fields each repository touches");
    var stats = AREAS.map(function (area) {
      var members = rows.filter(function (row) { return row.areas.indexOf(area) >= 0; });
      return { area: area, repos: members.length, total: d3.sum(members, function (row) { return row.total; }) };
    });
    stats.forEach(function (stat, index) {
      var cx = labelWidth + colWidth * (index + 0.5);
      var words = stat.area.name.split(" ");
      var text = svg.append("text").attr("class", "strong small").attr("text-anchor", "middle").attr("x", cx).attr("y", 14);
      words.forEach(function (word, wordIndex) {
        text.append("tspan").attr("x", cx).attr("dy", wordIndex ? "1.15em" : 0).text(word);
      });
      svg.append("text").attr("class", "small").attr("text-anchor", "middle").attr("x", cx).attr("y", head - 8).text(plural(stat.repos, "repo", "repos"));
    });
    var log = d3.scaleLog().domain([1, d3.max(rows, function (row) { return row.total; })]).range([0, barWidth]);
    svg.append("text").attr("class", "strong small").attr("x", gridRight + 24).attr("y", 14).text("Contributions");
    svg.append("text").attr("class", "small").attr("x", gridRight + 24).attr("y", head - 8).text("log scale");
    var groups = svg
      .selectAll("g.row")
      .data(rows)
      .join("g")
      .attr("class", "row")
      .attr("transform", function (row, index) { return "translate(0," + (head + index * rowStep) + ")"; })
      .attr("tabindex", 0);
    groups.append("rect").attr("class", "hit").attr("width", width).attr("height", rowStep).style("fill", "transparent");
    groups
      .append("line")
      .attr("x1", labelWidth)
      .attr("x2", gridRight)
      .attr("y1", rowStep / 2)
      .attr("y2", rowStep / 2)
      .style("stroke", "var(--line)");
    groups
      .append("text")
      .attr("class", "strong")
      .attr("x", labelWidth - 12)
      .attr("y", rowStep / 2 + 4)
      .attr("text-anchor", "end")
      .text(function (row) { return row.label; });
    groups.each(function (row) {
      var group = d3.select(this);
      var members = row.areas.map(function (area) { return AREAS.indexOf(area); });
      if (members.length > 1) {
        group
          .append("line")
          .attr("x1", labelWidth + colWidth * (d3.min(members) + 0.5))
          .attr("x2", labelWidth + colWidth * (d3.max(members) + 0.5))
          .attr("y1", rowStep / 2)
          .attr("y2", rowStep / 2)
          .style("stroke", "var(--fg)")
          .style("stroke-width", 1.5);
      }
      row.areas.forEach(function (area) {
        group
          .append("circle")
          .attr("cx", labelWidth + colWidth * (AREAS.indexOf(area) + 0.5))
          .attr("cy", rowStep / 2)
          .attr("r", 5.5)
          .style("fill", area.color)
          .style("stroke", "var(--bg)")
          .style("stroke-width", 2);
      });
      group
        .append("path")
        .attr("d", hbar(gridRight + 24, rowStep / 2 - 5, Math.max(2, log(Math.max(1, row.total))), 10, 3))
        .style("fill", "var(--muted)");
      group
        .append("text")
        .attr("class", "small")
        .attr("x", gridRight + 30 + Math.max(2, log(Math.max(1, row.total))))
        .attr("y", rowStep / 2 + 4)
        .text(number(row.total));
    });
    bindTip(groups, function (row) {
      return {
        title: row.label,
        rows: row.areas.map(function (area) { return { color: area.color, value: area.name, label: "" }; }),
        note: plural(row.total, "contribution", "contributions"),
      };
    }, true);

    var pairs = {};
    rows.forEach(function (row) {
      row.areas.forEach(function (a, i) {
        row.areas.slice(i + 1).forEach(function (b) {
          var key = a.name + " and " + b.name.toLowerCase();
          pairs[key] = (pairs[key] || 0) + 1;
        });
      });
    });
    var topPair = Object.keys(pairs).sort(function (a, b) { return pairs[b] - pairs[a]; })[0];
    var multi = rows.filter(function (row) { return row.areas.length > 1; });
    var unlabeled = model.repos.length - rows.length;
    var widest = stats.slice().sort(function (a, b) { return b.repos - a.repos; })[0];
    caption(
      section,
      multi.length + " of " + rows.length + " projects with a field span two or more, most often " + (topPair ? topPair + " (" + pairs[topPair] + ")" : "none") + ". " + widest.area.name + " reaches the most projects, " + widest.repos + ".",
      "Each row is a repository and each dot a field it touches, with a line joining fields in the same project. Fields are matched from repository names and descriptions, so they are approximate, and the " + plural(unlabeled, "repository", "repositories") + " that match none (coursework, tools, and demos) are left out."
    );
    dataView(section, [{ label: "Repository" }].concat(AREAS.map(function (area) { return { label: area.name }; })).concat([{ label: "Contributions", num: true }]),
      rows.map(function (row) {
        return [row.name].concat(AREAS.map(function (area) { return row.areas.indexOf(area) >= 0 ? "Yes" : ""; })).concat([row.total]);
      }));
  }

  function drawLanguages(model) {
    var section = document.getElementById("fig-languages");
    var repos = model.publicRepos;
    var counts = {};
    repos.forEach(function (repo) {
      repo.languages.forEach(function (lang) {
        if (!counts[lang]) counts[lang] = { name: lang, primary: 0, used: 0 };
        counts[lang].used += 1;
        if (repo.language === lang) counts[lang].primary += 1;
      });
    });
    var all = Object.keys(counts).map(function (key) { return counts[key]; }).sort(function (a, b) {
      return b.used - a.used || b.primary - a.primary || d3.ascending(a.name, b.name);
    });
    var rows = all.slice(0, 12);
    legend("languages-legend", [
      { label: "Main language of the repository", color: "var(--cat-1)" },
      { label: "Also used", color: "var(--soft-1)" },
    ]);
    var width = hostWidth("languages");
    var labelWidth = 128;
    var rowStep = 26;
    var x = d3.scaleLinear().domain([0, rows[0].used]).range([0, width - labelWidth - 48]);
    var svg = svgIn("languages", width, rows.length * rowStep, "Public repositories by language");
    var groups = svg
      .selectAll("g.row")
      .data(rows)
      .join("g")
      .attr("class", "row")
      .attr("transform", function (row, index) { return "translate(0," + index * rowStep + ")"; })
      .attr("tabindex", 0);
    groups.append("rect").attr("class", "hit").attr("width", width).attr("height", rowStep).style("fill", "transparent");
    groups.append("text").attr("class", "strong").attr("x", labelWidth - 12).attr("y", 15).attr("text-anchor", "end").text(function (row) { return row.name; });
    groups.each(function (row) {
      var group = d3.select(this).append("g").attr("transform", "translate(" + labelWidth + ",0)");
      var end = stackedRow(group, [
        { value: row.primary, color: "var(--cat-1)" },
        { value: row.used - row.primary, color: "var(--soft-1)" },
      ], x, 4, 14, true);
      group.append("text").attr("class", "strong").attr("x", end + 6).attr("y", 15).text(row.used);
    });
    bindTip(groups, function (row) {
      return {
        title: row.name,
        rows: [
          { color: "var(--cat-1)", value: number(row.primary), label: "as main language" },
          { color: "var(--soft-1)", value: number(row.used - row.primary), label: "also used" },
        ],
        note: "Out of " + plural(repos.length, "public repository", "public repositories"),
      };
    }, true);
    var byPrimary = all.slice().sort(function (a, b) { return b.primary - a.primary; });
    caption(
      section,
      plural(all.length, "language appears", "languages appear") + " across " + plural(repos.length, "public repository", "public repositories") + ". " + byPrimary[0].name + " is the main language of " + byPrimary[0].primary + " and " + byPrimary[1].name + " of " + byPrimary[1].primary + ".",
      "Bars count repositories rather than bytes, so one large notebook or vendored library does not swamp the picture. The " + plural(all.length - rows.length, "least used language is", "least used languages are") + " in the table."
    );
    dataView(section, [{ label: "Language" }, { label: "Main language", num: true }, { label: "Repositories using it", num: true }],
      all.map(function (row) { return [row.name, row.primary, row.used]; }));
  }

  function quarters(model) {
    var keys = [];
    model.repos.forEach(function (repo) { keys = keys.concat(repo.monthKeys); });
    var first = parseMonth(d3.min(keys));
    var list = d3.utcMonths(d3.utcMonth.offset(first, -(first.getUTCMonth() % 3)), d3.utcMonth.offset(d3.utcMonth.floor(model.generated), 1), 3).map(function (start) {
      return { key: quarterOf(start), start: start, repos: {}, contributions: {} };
    });
    var index = {};
    list.forEach(function (quarter) { index[quarter.key] = quarter; });
    model.repos.forEach(function (repo) {
      repo.monthKeys.forEach(function (key) {
        var quarter = index[quarterOf(parseMonth(key))];
        if (!quarter) return;
        var area = repo.area.name;
        quarter.repos[area] = quarter.repos[area] || new Set();
        quarter.repos[area].add(repo);
        quarter.contributions[area] = (quarter.contributions[area] || 0) + repo.months[key];
      });
    });
    return list;
  }

  function drawFocus(model) {
    var section = document.getElementById("fig-focus");
    var list = quarters(model);
    var series = AREAS.concat([UNLABELED]).filter(function (area) {
      return list.some(function (quarter) { return quarter.repos[area.name]; });
    });
    legend("focus-legend", series.map(function (area) { return { label: area.name, color: area.color }; }));
    var measure = state.focusMeasure;
    var value = function (quarter, area) {
      return measure === "repos" ? (quarter.repos[area.name] ? quarter.repos[area.name].size : 0) : quarter.contributions[area.name] || 0;
    };
    var width = hostWidth("focus");
    var height = 300;
    var margin = { top: 12, right: 8, bottom: 44, left: 44 };
    var x = d3.scaleBand().domain(list.map(function (quarter) { return quarter.key; })).range([margin.left, width - margin.right]).paddingInner(0.2);
    var totals = list.map(function (quarter) { return d3.sum(series, function (area) { return value(quarter, area); }); });
    var y = d3.scaleLinear().domain([0, d3.max(totals) || 1]).nice().range([height - margin.bottom, margin.top]);
    var svg = svgIn("focus", width, height, "Repositories or contributions per quarter by field");
    y.ticks(4).forEach(function (tick) {
      svg.append("line").attr("class", "grid-line").attr("x1", margin.left).attr("x2", width - margin.right).attr("y1", y(tick)).attr("y2", y(tick));
      svg.append("text").attr("class", "small").attr("x", margin.left - 8).attr("y", y(tick) + 4).attr("text-anchor", "end").text(number(tick));
    });
    var barWidth = Math.min(24, x.bandwidth());
    var columns = svg
      .selectAll("g.col")
      .data(list)
      .join("g")
      .attr("class", "col")
      .attr("transform", function (quarter) { return "translate(" + x(quarter.key) + ",0)"; })
      .attr("tabindex", 0);
    columns.append("rect").attr("class", "hit").attr("y", margin.top).attr("width", x.bandwidth()).attr("height", height - margin.top - margin.bottom).style("fill", "transparent");
    columns.each(function (quarter) {
      var group = d3.select(this);
      var cumulative = 0;
      var parts = series.filter(function (area) { return value(quarter, area) > 0; });
      parts.forEach(function (area, index) {
        var v = value(quarter, area);
        var y0 = y(cumulative);
        cumulative += v;
        var y1 = y(cumulative);
        var top = index === parts.length - 1;
        var h = Math.max(1, y0 - y1 - (index ? 2 : 0));
        group
          .append("path")
          .attr("d", top ? vbar((x.bandwidth() - barWidth) / 2, y1, barWidth, h, 4) : vbar((x.bandwidth() - barWidth) / 2, y1, barWidth, h, 0))
          .style("fill", area.color);
      });
    });
    list.forEach(function (quarter) {
      svg.append("text").attr("class", "small").attr("x", x(quarter.key) + x.bandwidth() / 2).attr("y", height - margin.bottom + 16).attr("text-anchor", "middle")
        .text(x.bandwidth() > 26 ? quarter.key.slice(5) : quarter.key.slice(6));
    });
    d3.groups(list, function (quarter) { return quarter.key.slice(0, 4); }).forEach(function (entry) {
      var firstX = x(entry[1][0].key);
      var lastX = x(entry[1][entry[1].length - 1].key) + x.bandwidth();
      svg.append("text").attr("class", "strong small").attr("x", (firstX + lastX) / 2).attr("y", height - margin.bottom + 34).attr("text-anchor", "middle").text(entry[0]);
      svg.append("line").attr("class", "grid-line").attr("x1", firstX).attr("x2", lastX).attr("y1", height - margin.bottom + 22).attr("y2", height - margin.bottom + 22);
    });
    bindTip(columns, function (quarter) {
      var active = [];
      Object.keys(quarter.repos).forEach(function (key) { active = active.concat(Array.from(quarter.repos[key])); });
      active.sort(function (a, b) {
        var ka = d3.sum(a.monthKeys.filter(function (k) { return quarterOf(parseMonth(k)) === quarter.key; }), function (k) { return a.months[k]; });
        var kb = d3.sum(b.monthKeys.filter(function (k) { return quarterOf(parseMonth(k)) === quarter.key; }), function (k) { return b.months[k]; });
        return kb - ka;
      });
      return {
        title: quarter.key,
        rows: series.filter(function (area) { return value(quarter, area) > 0; }).reverse().map(function (area) {
          return { color: area.color, value: number(value(quarter, area)), label: area.name };
        }),
        note: active.length ? "Most work: " + active.slice(0, 3).map(function (repo) { return repo.label; }).join(", ") : "No indexed work",
      };
    }, true);

    var recent = list.slice(-4);
    var recentRepos = new Set();
    var byArea = AREAS.map(function (area) {
      var set = new Set();
      recent.forEach(function (quarter) {
        if (quarter.repos[area.name]) quarter.repos[area.name].forEach(function (repo) { set.add(repo); });
      });
      return { area: area, count: set.size };
    });
    recent.forEach(function (quarter) {
      Object.keys(quarter.repos).forEach(function (key) { quarter.repos[key].forEach(function (repo) { recentRepos.add(repo); }); });
    });
    var leader = byArea.sort(function (a, b) { return b.count - a.count; })[0];
    var firstSeen = list.find(function (quarter) { return quarter.repos[leader.area.name]; });
    var busiest = list.reduce(function (best, quarter, index) { return totals[index] > best.total ? { quarter: quarter, total: totals[index] } : best; }, { quarter: list[0], total: -1 });
    caption(
      section,
      leader.area.name + " first appears in " + firstSeen.key + ". Over the last four quarters it holds the most active repositories, " + leader.count + " of " + recentRepos.size + ".",
      "Each column is a quarter, colored by each repository's main field. " +
        (measure === "repos"
          ? "Measured in repositories with any work that quarter, the busiest was " + busiest.quarter.key + " with " + busiest.total + ". Switch to contributions to weigh them by volume."
          : "Measured in contributions, the busiest quarter was " + busiest.quarter.key + " with " + number(busiest.total) + ". Switch back to see how many projects ran at once.")
    );
    dataView(section, [{ label: "Quarter" }].concat(series.map(function (area) { return { label: area.name, num: true }; })),
      list.map(function (quarter) { return [quarter.key].concat(series.map(function (area) { return value(quarter, area); })); }));
  }

  function drawTimeline(model) {
    var section = document.getElementById("fig-timeline");
    var rows = model.repos.filter(function (repo) { return repo.monthKeys.length; }).slice(0, 22);
    var allKeys = [];
    model.repos.forEach(function (repo) { allKeys = allKeys.concat(repo.monthKeys); });
    var months = d3.utcMonths(parseMonth(d3.min(allKeys)), d3.utcMonth.offset(d3.utcMonth.floor(model.generated), 1));
    var values = [];
    rows.forEach(function (repo) { repo.monthKeys.forEach(function (key) { values.push(repo.months[key]); }); });
    var scale = heatScale(values);
    heatLegend("timeline-legend", scale, "Contributions per month");
    var available = hostWidth("timeline");
    var labelWidth = Math.min(250, 28 + d3.max(rows, function (row) { return row.label.length * 6.6; }));
    var step = Math.max(12, Math.min(20, Math.floor((available - labelWidth - 8) / months.length)));
    var cell = step - 2;
    var head = 22;
    var rowStep = cell + 6;
    var width = labelWidth + months.length * step + 8;
    var svg = svgIn("timeline", width, head + rows.length * rowStep, "Monthly contributions per repository");
    months.forEach(function (month, index) {
      if (month.getUTCMonth() !== 0 && index !== 0) return;
      var mx = labelWidth + index * step;
      svg.append("text").attr("class", "strong small").attr("x", mx).attr("y", 12).text(month.getUTCFullYear());
      if (index) svg.append("line").attr("class", "grid-line").attr("x1", mx - 1).attr("x2", mx - 1).attr("y1", 16).attr("y2", head + rows.length * rowStep);
    });
    var groups = svg
      .selectAll("g.row")
      .data(rows)
      .join("g")
      .attr("class", "row")
      .attr("transform", function (row, index) { return "translate(0," + (head + index * rowStep) + ")"; });
    groups.append("circle").attr("cx", 5).attr("cy", cell / 2).attr("r", 4).style("fill", function (row) { return row.area.color; });
    groups
      .append("text")
      .attr("class", "strong")
      .attr("x", labelWidth - 10)
      .attr("y", cell / 2 + 4)
      .attr("text-anchor", "end")
      .text(function (row) { return row.label; });
    groups.each(function (row) {
      var cells = d3
        .select(this)
        .selectAll("rect")
        .data(months.map(function (month) {
          var key = d3.utcFormat("%Y-%m")(month);
          return { repo: row, month: month, count: row.months[key] || 0 };
        }))
        .join("rect")
        .attr("x", function (d, index) { return labelWidth + index * step; })
        .attr("width", cell)
        .attr("height", cell)
        .attr("rx", 2)
        .style("fill", function (d) { return scale.color(d.count); });
      bindTip(cells, function (d) {
        return {
          title: d.repo.label + ", " + monthLabel(d.month),
          rows: [{ value: number(d.count), label: d.count === 1 ? "contribution" : "contributions" }],
          note: d.repo.area.name,
        };
      });
    });

    var perMonth = months.map(function (month) {
      var key = d3.utcFormat("%Y-%m")(month);
      return { month: month, count: model.repos.filter(function (repo) { return repo.months[key]; }).length };
    });
    var widest = perMonth.reduce(function (best, item) { return item.count > best.count ? item : best; }, perMonth[0]);
    var spanOf = function (repo) {
      return d3.utcMonth.count(parseMonth(repo.monthKeys[0]), parseMonth(repo.monthKeys[repo.monthKeys.length - 1])) + 1;
    };
    var sustained = rows.map(function (repo) { return { repo: repo, active: repo.monthKeys.length, span: spanOf(repo) }; })
      .sort(function (a, b) { return b.active - a.active || b.span - a.span; })[0];
    caption(
      section,
      "Work ran on as many as " + widest.count + " repositories at once, in " + monthLabel(widest.month) + ". " + sustained.repo.label + " is the most sustained, with work in " + sustained.active + " separate months.",
      "One row per repository, the " + rows.length + " with the most contributions. Each square is a month, and darker squares hold more contributions. The dot at the left is the repository's main field, matching figure G."
    );
    dataView(section, [{ label: "Repository" }, { label: "First month" }, { label: "Last month" }, { label: "Active months", num: true }, { label: "Contributions", num: true }],
      model.repos.filter(function (repo) { return repo.monthKeys.length; }).map(function (repo) {
        return [repo.name, monthLabel(parseMonth(repo.monthKeys[0])), monthLabel(parseMonth(repo.monthKeys[repo.monthKeys.length - 1])), repo.monthKeys.length, repo.total];
      }));
  }

  function drawGrowth(model) {
    var section = document.getElementById("fig-growth");
    var repos = model.publicRepos.map(function (repo, index) { return Object.assign({ count: index + 1 }, repo); });
    var width = hostWidth("growth");
    var height = 280;
    var margin = { top: 16, right: 24, bottom: 32, left: 44 };
    var x = d3.scaleUtc().domain([d3.utcYear.floor(repos[0].created), model.generated]).range([margin.left, width - margin.right]);
    var y = d3.scaleLinear().domain([0, repos.length]).nice().range([height - margin.bottom, margin.top]);
    var svg = svgIn("growth", width, height, "Cumulative public repositories");
    y.ticks(4).forEach(function (tick) {
      svg.append("line").attr("class", "grid-line").attr("x1", margin.left).attr("x2", width - margin.right).attr("y1", y(tick)).attr("y2", y(tick));
      svg.append("text").attr("class", "small").attr("x", margin.left - 8).attr("y", y(tick) + 4).attr("text-anchor", "end").text(number(tick));
    });
    svg
      .append("g")
      .attr("class", "axis")
      .attr("transform", "translate(0," + (height - margin.bottom) + ")")
      .call(d3.axisBottom(x).ticks(d3.utcYear).tickFormat(d3.utcFormat("%Y")).tickSizeOuter(0));
    var points = [{ created: x.domain()[0], count: 0 }].concat(repos).concat([{ created: model.generated, count: repos.length }]);
    svg
      .append("path")
      .attr("d", d3.line().curve(d3.curveStepAfter).x(function (d) { return x(d.created); }).y(function (d) { return y(d.count); })(points))
      .style("fill", "none")
      .style("stroke", "var(--fg)")
      .style("stroke-width", 2)
      .style("stroke-linejoin", "round");
    svg
      .append("g")
      .selectAll("circle")
      .data(repos)
      .join("circle")
      .attr("cx", function (repo) { return x(repo.created); })
      .attr("cy", function (repo) { return y(repo.count); })
      .attr("r", 4)
      .style("fill", "var(--cat-1)")
      .style("stroke", "var(--bg)")
      .style("stroke-width", 2);
    svg
      .append("text")
      .attr("class", "strong")
      .attr("x", width - margin.right)
      .attr("y", y(repos.length) - 10)
      .attr("text-anchor", "end")
      .text(repos.length + " public repositories");
    var focus = svg.append("circle").attr("r", 8).style("fill", "none").style("stroke", "var(--fg)").style("stroke-width", 1.5).attr("visibility", "hidden");
    var delaunay = d3.Delaunay.from(repos, function (repo) { return x(repo.created); }, function (repo) { return y(repo.count); });
    svg
      .append("rect")
      .attr("x", margin.left)
      .attr("y", margin.top)
      .attr("width", width - margin.left - margin.right)
      .attr("height", height - margin.top - margin.bottom)
      .style("fill", "transparent")
      .on("pointermove", function (event) {
        var point = d3.pointer(event);
        var repo = repos[delaunay.find(point[0], point[1])];
        focus.attr("visibility", "visible").attr("cx", x(repo.created)).attr("cy", y(repo.count));
        showTip(event, {
          title: shortDay(repo.created),
          rows: [{ value: repo.name, label: "" }],
          note: (repo.description ? repo.description + " · " : "") + "Repository " + repo.count + " of " + repos.length + (repo.language ? " · " + repo.language : ""),
        });
      })
      .on("pointerleave", function () {
        focus.attr("visibility", "hidden");
        hideTip();
      });
    var perYear = d3.rollups(repos, function (list) { return list.length; }, function (repo) { return repo.created.getUTCFullYear(); });
    var peak = perYear.reduce(function (best, item) { return item[1] > best[1] ? item : best; }, perYear[0]);
    var half = repos[Math.floor(repos.length / 2)];
    caption(
      section,
      peak[1] + " of " + repos.length + " public repositories were created in " + peak[0] + ", and half of them after " + shortDay(half.created) + ".",
      "Each dot is a public repository on the day it was created, and the line counts them up. Forks are excluded. Hover a dot for its name and description."
    );
    dataView(section, [{ label: "Created" }, { label: "Repository" }, { label: "Language" }, { label: "Description" }],
      repos.slice().reverse().map(function (repo) { return [shortDay(repo.created), repo.name, repo.language || "", repo.description || ""]; }));
  }

  function drawFocusControls() {
    var node = document.getElementById("focus-measure");
    node.replaceChildren();
    [{ id: "repos", label: "Active repositories" }, { id: "contributions", label: "Contributions" }].forEach(function (item) {
      var button = el("button", "", item.label);
      button.type = "button";
      button.setAttribute("aria-pressed", String(state.focusMeasure === item.id));
      button.addEventListener("click", function () {
        state.focusMeasure = item.id;
        drawFocusControls();
        drawFocus(state.model);
      });
      node.appendChild(button);
    });
  }

  function render() {
    var model = state.model;
    hideTip();
    drawKeyFigures(model);
    drawCalendar(model);
    drawYears(model);
    drawRepos(model);
    drawCollab(model);
    drawFields(model);
    drawLanguages(model);
    drawFocusControls();
    drawFocus(model);
    drawTimeline(model);
    drawGrowth(model);
  }

  var resizeTimer = 0;
  window.addEventListener("resize", function () {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(function () {
      var width = document.querySelector(".dash").clientWidth;
      if (state.model && width !== state.width) {
        state.width = width;
        render();
      }
    }, 150);
  });
  window.addEventListener("scroll", hideTip, { passive: true });

  if (!window.d3) {
    status.hidden = false;
    status.textContent = "The chart library did not load.";
    return;
  }
  fetch("data/github.json")
    .then(function (response) {
      if (!response.ok) throw new Error("missing");
      return response.json();
    })
    .then(function (data) {
      if (!data.work) throw new Error("missing work");
      state.model = buildModel(data);
      state.width = document.querySelector(".dash").clientWidth;
      render();
    })
    .catch(function (error) {
      status.hidden = false;
      status.textContent = "GitHub statistics could not be loaded.";
      if (window.console) console.error(error);
    });
})();
