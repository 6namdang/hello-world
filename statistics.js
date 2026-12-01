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
  var MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var SVG_NS = "http://www.w3.org/2000/svg";
  var numberFormat = new Intl.NumberFormat("en-US");
  var pushedFormat = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  var updatedFormat = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  var lede = document.getElementById("dash-lede");
  var ranges = document.getElementById("ranges");
  var activityMetrics = document.getElementById("activity-metrics");
  var accountMetrics = document.getElementById("account-metrics");
  var orgs = document.getElementById("orgs");
  var languageNote = document.getElementById("language-note");
  var languageList = document.getElementById("languages");
  var chart = document.getElementById("chart");
  var readout = document.getElementById("readout");
  var repoCount = document.getElementById("repo-count");
  var repoFilter = document.getElementById("repo-filter");
  var repoHead = document.getElementById("repo-head");
  var repoBody = document.getElementById("repo-body");

  var state = {
    data: null,
    range: "all",
    months: [],
    peak: 0,
    sortKey: "pushedAt",
    sortDirection: "desc",
    query: "",
  };

  chart.addEventListener("mouseleave", function () {
    if (state.months.length) highlightMonth(state.peak);
  });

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

  function sumActivity(years) {
    return years.reduce(
      function (total, year) {
        total.contributions += year.contributions;
        total.privateContributions += year.privateContributions;
        total.commits += year.commits;
        total.pullRequests += year.pullRequests;
        total.issues += year.issues;
        total.repositoriesCreated += year.repositoriesCreated;
        return total;
      },
      {
        contributions: 0,
        privateContributions: 0,
        commits: 0,
        pullRequests: 0,
        issues: 0,
        repositoriesCreated: 0,
      }
    );
  }

  function activityForRange(data, range) {
    var years = range === "all" ? data.years : data.years.filter(function (year) { return year.year === range; });
    return sumActivity(years);
  }

  function monthsForRange(days, range) {
    var totals = {};
    days.forEach(function (day) {
      if (range !== "all" && !day.date.startsWith(String(range))) return;
      var key = day.date.slice(0, 7);
      totals[key] = (totals[key] || 0) + day.count;
    });
    var keys = Object.keys(totals).sort();
    if (!keys.length) return [];
    var start = new Date(Date.UTC(Number(keys[0].slice(0, 4)), Number(keys[0].slice(5, 7)) - 1, 1));
    var end = new Date(Date.UTC(Number(keys[keys.length - 1].slice(0, 4)), Number(keys[keys.length - 1].slice(5, 7)) - 1, 1));
    var months = [];
    while (start <= end) {
      var key = start.toISOString().slice(0, 7);
      var month = start.getUTCMonth();
      var year = start.getUTCFullYear();
      months.push({
        key: key,
        count: totals[key] || 0,
        label: MONTHS[month] + " " + year,
        axis: range === "all" ? (month === 0 ? String(year) : "") : MONTHS_SHORT[month],
      });
      start.setUTCMonth(start.getUTCMonth() + 1);
    }
    return months;
  }

  function renderMetrics(container, items) {
    container.replaceChildren();
    items.forEach(function (item) {
      var block = document.createElement("div");
      block.className = "metric";
      var value = document.createElement("div");
      value.className = "metric-value";
      value.textContent = formatNumber(item.value);
      var label = document.createElement("div");
      label.className = "metric-label";
      label.textContent = item.label;
      block.append(value, label);
      container.appendChild(block);
    });
  }

  function svg(name, attributes) {
    var node = document.createElementNS(SVG_NS, name);
    Object.keys(attributes).forEach(function (key) {
      node.setAttribute(key, attributes[key]);
    });
    return node;
  }

  function setReadout(month) {
    if (!month) {
      readout.textContent = "No contributions in this period.";
      return;
    }
    var noun = month.count === 1 ? "contribution" : "contributions";
    readout.textContent = month.label + " · " + formatNumber(month.count) + " " + noun;
  }

  function highlightMonth(index) {
    var groups = chart.querySelectorAll("[role='button']");
    Array.prototype.forEach.call(groups, function (group, groupIndex) {
      group.setAttribute("tabindex", groupIndex === index ? "0" : "-1");
      var bar = group.querySelector(".bar");
      if (bar) bar.classList.toggle("is-dim", groupIndex !== index);
    });
    setReadout(state.months[index]);
  }

  function drawChart(months) {
    chart.replaceChildren();
    state.months = months;
    if (!months.length) {
      setReadout(null);
      return;
    }

    var width = 800;
    var height = 220;
    var padLeft = 36;
    var padRight = 4;
    var padTop = 12;
    var padBottom = 28;
    var innerWidth = width - padLeft - padRight;
    var innerHeight = height - padTop - padBottom;
    var maxCount = months.reduce(function (max, month) { return Math.max(max, month.count); }, 0);
    var max = niceMax(maxCount);
    var gap = months.length > 24 ? 3 : 8;
    var barWidth = (innerWidth - gap * (months.length - 1)) / months.length;
    var baseline = padTop + innerHeight;

    [max, max / 2, 0].forEach(function (tick) {
      var y = baseline - (tick / max) * innerHeight;
      chart.appendChild(svg("line", { class: "grid", x1: padLeft, x2: width - padRight, y1: y, y2: y }));
      if (tick !== 0) {
        var label = svg("text", { x: padLeft - 8, y: y + 4, "text-anchor": "end" });
        label.textContent = formatNumber(tick);
        chart.appendChild(label);
      }
    });

    var peak = 0;
    months.forEach(function (month, index) {
      if (month.count > months[peak].count) peak = index;
      var x = padLeft + index * (barWidth + gap);
      var barHeight = maxCount === 0 ? 0 : (month.count / max) * innerHeight;
      var group = svg("g", {
        tabindex: "-1",
        role: "button",
        "aria-label": month.label + ", " + formatNumber(month.count) + (month.count === 1 ? " contribution" : " contributions"),
      });
      group.addEventListener("keydown", function (event) {
        var next = index;
        if (event.key === "ArrowRight" || event.key === "ArrowDown") next = Math.min(months.length - 1, index + 1);
        else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = Math.max(0, index - 1);
        else if (event.key === "Home") next = 0;
        else if (event.key === "End") next = months.length - 1;
        else return;
        event.preventDefault();
        highlightMonth(next);
        var groups = chart.querySelectorAll("[role='button']");
        if (groups[next]) groups[next].focus();
      });
      var hit = svg("rect", {
        x: x,
        y: padTop,
        width: Math.max(barWidth, 1),
        height: innerHeight,
        fill: "transparent",
      });
      var bar = svg("rect", {
        class: "bar",
        x: x,
        y: baseline - barHeight,
        width: Math.max(barWidth, 1),
        height: barHeight,
      });
      group.append(hit, bar);
      group.addEventListener("mouseenter", function () { highlightMonth(index); });
      group.addEventListener("focus", function () { highlightMonth(index); });
      chart.appendChild(group);

      if (month.axis) {
        var axis = svg("text", { x: x + barWidth / 2, y: height - 8, "text-anchor": "middle" });
        axis.textContent = month.axis;
        chart.appendChild(axis);
      }
    });

    state.peak = peak;
    highlightMonth(peak);
  }

  function renderLanguages(repositories) {
    var counts = {};
    var missing = 0;
    repositories.forEach(function (repo) {
      if (repo.fork) return;
      if (!repo.language) {
        missing += 1;
        return;
      }
      counts[repo.language] = (counts[repo.language] || 0) + 1;
    });
    var entries = Object.keys(counts)
      .map(function (name) { return { name: name, count: counts[name] }; })
      .sort(function (a, b) { return b.count - a.count || a.name.localeCompare(b.name); });
    var total = entries.reduce(function (sum, entry) { return sum + entry.count; }, 0);
    languageList.replaceChildren();
    var original = repositories.filter(function (repo) { return !repo.fork; }).length;
    languageNote.textContent =
      "Primary language of " +
      formatNumber(original) +
      " public repositories, excluding forks." +
      (missing ? " " + formatNumber(missing) + " have no language detected." : "");
    entries.forEach(function (entry) {
      var item = document.createElement("li");
      item.className = "lang-row";
      var name = document.createElement("span");
      name.textContent = entry.name;
      var track = document.createElement("span");
      track.className = "lang-track";
      var fill = document.createElement("span");
      fill.className = "lang-fill";
      fill.style.width = total ? (entry.count / total) * 100 + "%" : "0";
      track.appendChild(fill);
      var count = document.createElement("span");
      count.className = "lang-count";
      count.textContent = formatNumber(entry.count);
      item.append(name, track, count);
      languageList.appendChild(item);
    });
  }

  function renderOrganizations(organizations) {
    orgs.replaceChildren();
    organizations
      .slice()
      .sort(function (a, b) { return a.login.localeCompare(b.login); })
      .forEach(function (org) {
        var link = document.createElement("a");
        link.href = org.url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = org.login;
        orgs.appendChild(link);
      });
  }

  function compareRepos(a, b) {
    var direction = state.sortDirection === "asc" ? 1 : -1;
    var key = state.sortKey;
    if (key === "name" || key === "language") {
      return a[key].localeCompare(b[key]) * direction;
    }
    if (key === "pushedAt") {
      return (new Date(a.pushedAt) - new Date(b.pushedAt)) * direction;
    }
    return (a[key] - b[key]) * direction;
  }

  function renderRepoHead() {
    var columns = [
      { key: "name", label: "Repository" },
      { key: "language", label: "Language" },
      { key: "stars", label: "Stars", numeric: true },
      { key: "forks", label: "Forks", numeric: true },
      { key: "pushedAt", label: "Pushed", numeric: true },
    ];
    repoHead.replaceChildren();
    columns.forEach(function (column) {
      var cell = document.createElement("th");
      cell.scope = "col";
      if (column.numeric) cell.className = "num";
      if (column.key === state.sortKey) {
        cell.setAttribute("aria-sort", state.sortDirection === "asc" ? "ascending" : "descending");
      } else {
        cell.setAttribute("aria-sort", "none");
      }
      var button = document.createElement("button");
      button.type = "button";
      button.textContent = column.label;
      button.addEventListener("click", function () {
        if (state.sortKey === column.key) {
          state.sortDirection = state.sortDirection === "asc" ? "desc" : "asc";
        } else {
          state.sortKey = column.key;
          state.sortDirection = column.key === "name" || column.key === "language" ? "asc" : "desc";
        }
        renderRepoHead();
        renderRepoBody();
      });
      cell.appendChild(button);
      repoHead.appendChild(cell);
    });
  }

  function renderRepoBody() {
    var query = state.query.trim().toLowerCase();
    var rows = state.data.repositories.filter(function (repo) {
      if (!query) return true;
      return (repo.name + " " + repo.language + " " + repo.description).toLowerCase().indexOf(query) !== -1;
    });
    rows.sort(compareRepos);
    var noun = rows.length === 1 ? "repository" : "repositories";
    repoCount.textContent = formatNumber(rows.length) + " " + noun;
    repoBody.replaceChildren();
    if (!rows.length) {
      var empty = document.createElement("tr");
      var cell = document.createElement("td");
      cell.colSpan = 5;
      cell.className = "empty-row";
      cell.textContent = "No repositories match.";
      empty.appendChild(cell);
      repoBody.appendChild(empty);
      return;
    }
    rows.forEach(function (repo) {
      var row = document.createElement("tr");
      var nameCell = document.createElement("td");
      var link = document.createElement("a");
      link.className = "repo-name";
      link.href = repo.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = repo.name;
      nameCell.appendChild(link);
      if (repo.fork) {
        var mark = document.createElement("span");
        mark.className = "fork-mark";
        mark.textContent = "Fork";
        nameCell.appendChild(mark);
      }
      if (repo.description) {
        var description = document.createElement("p");
        description.className = "repo-desc";
        description.textContent = repo.description;
        nameCell.appendChild(description);
      }
      var language = document.createElement("td");
      language.textContent = repo.language || "—";
      var stars = document.createElement("td");
      stars.className = "num";
      stars.textContent = formatNumber(repo.stars);
      var forks = document.createElement("td");
      forks.className = "num";
      forks.textContent = formatNumber(repo.forks);
      var pushed = document.createElement("td");
      pushed.className = "num";
      pushed.textContent = pushedFormat.format(new Date(repo.pushedAt));
      row.append(nameCell, language, stars, forks, pushed);
      repoBody.appendChild(row);
    });
  }

  function renderRange(data) {
    var activity = activityForRange(data, state.range);
    renderMetrics(activityMetrics, [
      { value: activity.contributions, label: "Contributions" },
      { value: activity.privateContributions, label: "Private contributions" },
      { value: activity.commits, label: "Commits" },
      { value: activity.pullRequests, label: "Pull requests" },
      { value: activity.issues, label: "Issues" },
      { value: activity.repositoriesCreated, label: "Repositories created" },
    ]);
    drawChart(monthsForRange(data.days, state.range));
  }

  function selectRange(range) {
    state.range = range;
    Array.prototype.forEach.call(ranges.querySelectorAll("button"), function (button) {
      button.setAttribute("aria-pressed", String(button.dataset.range === String(range)));
    });
    renderRange(state.data);
  }

  function render(data) {
    state.data = data;
    var joined = new Date(data.createdAt);
    lede.textContent =
      "GitHub activity since " +
      MONTHS[joined.getUTCMonth()] +
      " " +
      joined.getUTCFullYear() +
      ". Contribution counts include private contributions already shown on the profile. Updated " +
      updatedFormat.format(new Date(data.generatedAt)) +
      ".";

    ranges.replaceChildren();
    [{ id: "all", label: "All" }].concat(data.years.slice().reverse().map(function (year) {
      return { id: String(year.year), label: String(year.year) };
    })).forEach(function (item) {
      var button = document.createElement("button");
      button.type = "button";
      button.dataset.range = item.id;
      button.textContent = item.label;
      button.setAttribute("aria-pressed", String(item.id === "all"));
      button.addEventListener("click", function () {
        selectRange(item.id === "all" ? "all" : Number(item.id));
      });
      ranges.appendChild(button);
    });

    var stars = data.repositories.reduce(function (sum, repo) { return sum + repo.stars; }, 0);
    renderMetrics(accountMetrics, [
      { value: data.repositories.length, label: "Public repositories" },
      { value: stars, label: "Stars" },
      { value: data.followers, label: "Followers" },
      { value: data.following, label: "Following" },
    ]);
    renderOrganizations(data.organizations);
    renderLanguages(data.repositories);
    renderRepoHead();
    renderRepoBody();
    selectRange("all");
  }

  repoFilter.addEventListener("input", function () {
    state.query = repoFilter.value;
    renderRepoBody();
  });

  fetch("data/github.json")
    .then(function (response) {
      if (!response.ok) throw new Error("GitHub statistics could not be loaded.");
      return response.json();
    })
    .then(render)
    .catch(function () {
      lede.textContent = "GitHub statistics could not be loaded.";
    });
})();
