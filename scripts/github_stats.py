#!/usr/bin/env python3
"""Write data/github.json from the authenticated GitHub account.

Indexed commits, pull requests, reviews, and issues include private
repositories the authenticated account can see. Private repositories are
named and are not given a public URL.
"""

import json
import re
import subprocess
import time
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import quote

LOGIN = "6namdang"
EXCLUDED_REPOSITORIES = {"6namdang/GU-CSAIML"}
ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "data" / "github.json"
CACHE = ROOT / "data" / ".work-cache"
CACHE_TTL = 12 * 60 * 60

PROFILE_QUERY = """
query($login: String!) {
  user(login: $login) {
    login
    name
    url
    createdAt
    followers { totalCount }
    following { totalCount }
    organizations(first: 20) {
      nodes { login url }
    }
    repositories(
      first: 100
      privacy: PUBLIC
      ownerAffiliations: OWNER
      orderBy: { field: PUSHED_AT, direction: DESC }
    ) {
      nodes {
        name
        description
        url
        isFork
        stargazerCount
        forkCount
        createdAt
        pushedAt
        primaryLanguage { name }
        languages(first: 20, orderBy: { field: SIZE, direction: DESC }) {
          edges { size node { name } }
        }
      }
    }
  }
}
"""

YEAR_QUERY = """
query($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) {
    contributionsCollection(from: $from, to: $to) {
      totalCommitContributions
      totalIssueContributions
      totalPullRequestContributions
      totalPullRequestReviewContributions
      totalRepositoryContributions
      totalRepositoriesWithContributedCommits
      restrictedContributionsCount
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays { date contributionCount }
        }
      }
    }
  }
}
"""


def graphql(query, **variables):
    command = ["gh", "api", "graphql", "-f", f"query={query}"]
    for key, value in variables.items():
        command.extend(["-f", f"{key}={value}"])
    completed = subprocess.run(command, check=True, capture_output=True, text=True)
    payload = json.loads(completed.stdout)
    if payload.get("errors"):
        raise SystemExit(json.dumps(payload["errors"], indent=2))
    return payload["data"]


AREA_RULES = [
    (
        "Computational biology",
        [
            r"flybase",
            r"mantis",
            r"scrna",
            r"single[- ]cell",
            r"\brna\b",
            r"genome",
            r"protein",
            r"\bfold",
            r"connectome",
            r"neuroglancer",
            r"\bbio",
            r"\bkiki\b",
            r"schades",
            r"\bgene\b",
            r"\bcell\b",
        ],
    ),
    (
        "Machine learning",
        [
            r"machine learning",
            r"\bmnist\b",
            r"neural",
            r"\bllm\b",
            r"transformer",
            r"anomaly",
            r"classif",
            r"pytorch",
            r"sklearn",
            r"deep learning",
        ],
    ),
    (
        "Computer vision",
        [
            r"computer vision",
            r"opencv",
            r"\bpose\b",
            r"heart[- ]rate",
            r"\bemotion",
            r"\bcnn\b",
            r"\bvision\b",
        ],
    ),
    (
        "Health",
        [
            r"health",
            r"clinical",
            r"hospital",
            r"disease",
            r"epilepsy",
            r"\bmri\b",
            r"\bburn",
            r"heart[- ]rate",
            r"antibiotic",
            r"resis",
            r"patient",
            r"medical",
            r"\bdrug\b",
        ],
    ),
    (
        "Finance",
        [
            r"iron ?condor",
            r"\boptions\b",
            r"yfinance",
            r"\bstock",
            r"trading",
        ],
    ),
    (
        "Software engineering",
        [
            r"\bapi\b",
            r"backend",
            r"docker",
            r"dashboard",
            r"extension",
            r"pipeline",
            r"website",
            r"deploy",
            r"frontend",
        ],
    ),
]


def areas_for(name, description):
    text = f"{name} {description}".lower()
    matched = [
        label
        for label, patterns in AREA_RULES
        if any(re.search(pattern, text) for pattern in patterns)
    ]
    owner = name.split("/")[0].lower() if "/" in name else ""
    if owner == "kellislab" and "Computational biology" not in matched:
        matched.insert(0, "Computational biology")
    if owner == "panhealth" and "Health" not in matched:
        matched.append("Health")
    return matched


def cache_file(name):
    safe = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")
    return CACHE / f"{safe}.json"


def fresh(path):
    return path.exists() and time.time() - path.stat().st_mtime < CACHE_TTL


def gh_get(endpoint, fields):
    query = "&".join(
        f"{key}={quote(str(value), safe=':')}" for key, value in fields.items()
    )
    header = (
        "Accept: application/vnd.github.cloak-preview+json"
        if endpoint == "search/commits"
        else "Accept: application/vnd.github+json"
    )
    command = ["gh", "api", f"{endpoint}?{query}", "-H", header]
    error = ""
    for attempt in range(8):
        completed = subprocess.run(command, capture_output=True, text=True)
        if completed.returncode == 0:
            try:
                return json.loads(completed.stdout)
            except json.JSONDecodeError:
                error = completed.stdout.strip()[:400]
        else:
            error = (completed.stderr or completed.stdout).strip()
        lowered = error.lower()
        if "not found" in lowered and "rate limit" not in lowered:
            raise SystemExit(error or f"GitHub search failed for {fields.get('q', endpoint)}")
        if "secondary rate limit" in lowered or "abuse detection" in lowered:
            wait = 90
        elif "rate limit" in lowered:
            wait = 75
        else:
            wait = 8 + attempt * 8
        detail = error.splitlines()[-1] if error else "request failed"
        print(f"Retrying in {wait}s: {detail}", flush=True)
        time.sleep(wait)
    raise SystemExit(error or f"GitHub search failed for {fields.get('q', endpoint)}")


def slim_payload(endpoint, payload):
    items = []
    for item in payload.get("items") or []:
        if endpoint == "search/commits":
            repository = item.get("repository") or {}
            items.append(
                {
                    "date": ((item.get("commit") or {}).get("author") or {}).get("date", "")[:10],
                    "repository": {
                        "full_name": repository.get("full_name") or "",
                        "private": repository.get("private"),
                        "html_url": repository.get("html_url"),
                        "description": repository.get("description") or "",
                    },
                }
            )
        else:
            items.append(
                {
                    "date": (item.get("created_at") or "")[:10],
                    "repository_url": item.get("repository_url") or "",
                }
            )
    return {"total_count": payload.get("total_count") or 0, "items": items}


def search_request(endpoint, query, page, per_page):
    key = f"dated-{endpoint}-{query}-p{page}-n{per_page}"
    path = cache_file(key)
    if fresh(path):
        return json.loads(path.read_text(encoding="utf-8"))
    fields = {"q": query, "per_page": str(per_page), "page": str(page)}
    if endpoint == "search/commits":
        fields["sort"] = "author-date"
        fields["order"] = "asc"
    payload = slim_payload(endpoint, gh_get(endpoint, fields))
    CACHE.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(payload), encoding="utf-8")
    time.sleep(2.4)
    return payload


def search_count(endpoint, query):
    return search_request(endpoint, query, 1, 1).get("total_count") or 0


def search_pages(endpoint, query):
    items = []
    page = 1
    total = None
    while page <= 10:
        payload = search_request(endpoint, query, page, 100)
        if total is None:
            total = payload.get("total_count") or 0
        batch = payload.get("items") or []
        items.extend(batch)
        print(f"{query}: {len(items)}/{total}", flush=True)
        if not batch or len(items) >= total:
            break
        page += 1
    return items


def search_split(endpoint, build_query, start, end):
    start_day = datetime.fromisoformat(start).date()
    end_day = datetime.fromisoformat(end).date()
    query = build_query(start_day.isoformat(), end_day.isoformat())
    count = search_count(endpoint, query)
    if count == 0:
        return []
    span = (end_day - start_day).days
    if count > 1000 and span >= 1:
        middle = start_day + timedelta(days=span // 2)
        right = middle + timedelta(days=1)
        print(f"Splitting {count} results at {middle.isoformat()}", flush=True)
        return search_split(endpoint, build_query, start_day.isoformat(), middle.isoformat()) + search_split(
            endpoint, build_query, right.isoformat(), end_day.isoformat()
        )
    if count > 1000:
        print(f"Search kept the first 1000 of {count} for {query}", flush=True)
    return search_pages(endpoint, query)


def repository_of(item):
    repository = item.get("repository")
    if isinstance(repository, dict) and repository.get("full_name"):
        return repository
    url = item.get("repository_url") or ""
    marker = "/repos/"
    if marker not in url:
        return None
    full_name = url.split(marker, 1)[1].strip("/")
    return {
        "full_name": full_name,
        "private": None,
        "html_url": f"https://github.com/{full_name}",
        "description": "",
    }


def resolve_privacy(names):
    resolved = {}
    pending = list(names)
    while pending:
        batch = pending[:20]
        pending = pending[20:]
        query = ["query("]
        variables = {}
        body = []
        for index, name in enumerate(batch):
            owner, repo = name.split("/", 1)
            query.append(f"$owner{index}: String!, $name{index}: String!, ")
            variables[f"owner{index}"] = owner
            variables[f"name{index}"] = repo
            body.append(
                f"r{index}: repository(owner: $owner{index}, name: $name{index}) "
                "{ isPrivate url description }"
            )
        document = "".join(query).rstrip(", ") + ") { " + " ".join(body) + " }"
        payload = graphql(document, **variables)
        for index, name in enumerate(batch):
            resolved[name] = payload.get(f"r{index}")
        time.sleep(1)
    return resolved


def collect_work(descriptions, start, end):
    commits = search_split(
        "search/commits",
        lambda first, last: f"author:{LOGIN} author-date:{first}..{last}",
        start,
        end,
    )
    pull_requests = search_pages("search/issues", f"author:{LOGIN} is:pr")
    reviews = search_pages("search/issues", f"reviewed-by:{LOGIN}")
    issues = search_pages("search/issues", f"author:{LOGIN} is:issue")
    grouped = {}
    found_descriptions = {}

    def row_for(repository):
        name = repository["full_name"]
        if name in EXCLUDED_REPOSITORIES:
            return None
        private = repository.get("private")
        if name not in grouped:
            grouped[name] = {
                "name": name,
                "private": private,
                "url": None
                if private is not False
                else repository.get("html_url") or f"https://github.com/{name}",
                "commits": 0,
                "pullRequests": 0,
                "reviews": 0,
                "issues": 0,
                "months": defaultdict(int),
            }
        elif private is not None and grouped[name]["private"] is None:
            grouped[name]["private"] = private
            grouped[name]["url"] = (
                None if private else repository.get("html_url") or f"https://github.com/{name}"
            )
        description = repository.get("description") or ""
        if description:
            found_descriptions[name] = description
        return grouped[name]

    for kind, items in (
        ("commits", commits),
        ("pullRequests", pull_requests),
        ("reviews", reviews),
        ("issues", issues),
    ):
        for item in items:
            repository = repository_of(item)
            row = row_for(repository) if repository else None
            if row:
                row[kind] += 1
                if item.get("date"):
                    row["months"][item["date"][:7]] += 1

    unknown = [name for name, row in grouped.items() if row["private"] is None]
    if unknown:
        for name, info in resolve_privacy(unknown).items():
            row = grouped[name]
            private = True if not info else bool(info.get("isPrivate"))
            row["private"] = private
            row["url"] = None if private or not info else info.get("url")
            if info and info.get("description"):
                found_descriptions[name] = info["description"]

    repositories = []
    for name, row in grouped.items():
        row["private"] = bool(row["private"])
        if row["private"]:
            row["url"] = None
        row["areas"] = areas_for(name, descriptions.get(name) or found_descriptions.get(name, ""))
        row["months"] = {month: row["months"][month] for month in sorted(row["months"])}
        repositories.append(row)
    repositories.sort(
        key=lambda row: (
            -(row["commits"] + row["pullRequests"] + row["reviews"] + row["issues"]),
            row["name"],
        )
    )
    return {
        "totals": {
            "commits": sum(row["commits"] for row in repositories),
            "pullRequests": sum(row["pullRequests"] for row in repositories),
            "reviews": sum(row["reviews"] for row in repositories),
            "issues": sum(row["issues"] for row in repositories),
        },
        "repositories": repositories,
    }


def clean_text(value, limit):
    if not value:
        return ""
    text = " ".join(value.split())
    if len(text) <= limit:
        return text
    return text[: limit - 1].rstrip() + "…"


def main():
    profile = graphql(PROFILE_QUERY, login=LOGIN)["user"]
    created = datetime.fromisoformat(profile["createdAt"].replace("Z", "+00:00"))
    now = datetime.now(timezone.utc)
    first_year = created.year
    last_year = now.year

    years = []
    days = {}
    for year in range(first_year, last_year + 1):
        start = datetime(year, 1, 1, tzinfo=timezone.utc)
        end = datetime(year, 12, 31, 23, 59, 59, tzinfo=timezone.utc)
        if end > now:
            end = now
        if start > now:
            continue
        collection = graphql(
            YEAR_QUERY,
            login=LOGIN,
            **{
                "from": start.strftime("%Y-%m-%dT%H:%M:%SZ"),
                "to": end.strftime("%Y-%m-%dT%H:%M:%SZ"),
            },
        )["user"]["contributionsCollection"]
        calendar = collection["contributionCalendar"]
        for week in calendar["weeks"]:
            for day in week["contributionDays"]:
                if day["date"].startswith(str(year)):
                    days[day["date"]] = day["contributionCount"]
        years.append(
            {
                "year": year,
                "contributions": calendar["totalContributions"],
                "commits": collection["totalCommitContributions"],
                "pullRequests": collection["totalPullRequestContributions"],
                "reviews": collection["totalPullRequestReviewContributions"],
                "issues": collection["totalIssueContributions"],
                "repositoriesCreated": collection["totalRepositoryContributions"],
                "repositoriesCommitted": collection["totalRepositoriesWithContributedCommits"],
                "privateContributions": collection["restrictedContributionsCount"],
            }
        )

    language_bytes = defaultdict(int)
    repositories = []
    for repo in profile["repositories"]["nodes"]:
        languages = []
        for edge in repo["languages"]["edges"]:
            languages.append({"name": edge["node"]["name"], "bytes": edge["size"]})
            if not repo["isFork"]:
                language_bytes[edge["node"]["name"]] += edge["size"]
        repositories.append(
            {
                "name": repo["name"],
                "description": clean_text(repo["description"], 140),
                "url": repo["url"],
                "fork": repo["isFork"],
                "stars": repo["stargazerCount"],
                "forks": repo["forkCount"],
                "language": (repo["primaryLanguage"] or {}).get("name") or "",
                "createdAt": repo["createdAt"],
                "pushedAt": repo["pushedAt"],
                "languages": languages,
            }
        )

    descriptions = {
        f"{LOGIN}/{repo['name']}": repo["description"] for repo in repositories
    }
    work = collect_work(descriptions, created.date().isoformat(), now.date().isoformat())

    document = {
        "login": profile["login"],
        "name": profile["name"],
        "url": profile["url"],
        "createdAt": profile["createdAt"],
        "generatedAt": now.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "followers": profile["followers"]["totalCount"],
        "following": profile["following"]["totalCount"],
        "organizations": [
            {"login": org["login"], "url": org["url"]}
            for org in profile["organizations"]["nodes"]
        ],
        "years": years,
        "days": [{"date": date, "count": days[date]} for date in sorted(days)],
        "repositories": repositories,
        "languages": [
            {"name": name, "bytes": language_bytes[name]}
            for name in sorted(language_bytes, key=lambda name: (-language_bytes[name], name))
        ],
        "work": work,
    }

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    if OUTPUT.exists():
        previous = json.loads(OUTPUT.read_text(encoding="utf-8"))
        previous_stamp = previous.get("generatedAt")
        previous["generatedAt"] = document["generatedAt"]
        if previous == document:
            document["generatedAt"] = previous_stamp
    OUTPUT.write_text(json.dumps(document, indent=2) + "\n", encoding="utf-8")
    contributions = sum(year["contributions"] for year in years)
    top = ", ".join(row["name"] for row in work["repositories"][:3])
    print(
        f"Wrote {OUTPUT.relative_to(ROOT)} "
        f"({contributions} contributions, {len(repositories)} repositories, {len(days)} days, "
        f"{work['totals']['commits']} indexed commits; leading {top})"
    )


if __name__ == "__main__":
    main()
