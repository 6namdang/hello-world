#!/usr/bin/env python3
"""Write data/github.json from the authenticated GitHub account.

Private repositories are never named. Contribution counts include private
contributions only when GitHub already shares those counts on the profile.
"""

import json
import subprocess
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path

LOGIN = "6namdang"
ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "data" / "github.json"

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
    print(
        f"Wrote {OUTPUT.relative_to(ROOT)} "
        f"({contributions} contributions, {len(repositories)} repositories, {len(days)} days)"
    )


if __name__ == "__main__":
    main()
