#!/usr/bin/env python3
"""Build the Publications, News and Blog pages, and the news block on the home page.

Usage: python3 scripts/build_pages.py

Edit PUBLICATIONS, NEWS and POSTS below, then run the script. It rewrites
publications.html, news.html, blog.html and blog/<slug>.html, keeps the
navigation of the hand-written pages in step, and refreshes the latest news
on the home page. The head, header and footer are taken from photos.html so
every page stays identical.
"""

import html
import re
from pathlib import Path

repo = Path(__file__).resolve().parent.parent
ME = "Hoang Nam Dang"
HOME_NEWS = 5

NAV = [
    ("index.html#summary", "Summary"),
    ("index.html#experience", "Experience"),
    ("index.html#contact", "Contact"),
    ("projects.html", "Projects"),
    ("publications.html", "Publications"),
    ("news.html", "News"),
    ("blog.html", "Blog"),
    ("statistics.html", "Statistics"),
    ("photos.html", "Photos"),
]

# --------------------------------------------------------------------------
# Publications. Authors are listed in publication order.
# --------------------------------------------------------------------------

PUBLICATIONS = [
    (
        "Preprints",
        [
            dict(
                year="2026",
                title="Hemispheric asymmetry features and interpretable machine learning for focal cortical dysplasia classification in drug-resistant epilepsy",
                url="https://doi.org/10.64898/2026.07.02.26357180",
                authors=[ME, "Aleena Iraqui"],
                venue="<i>medRxiv</i> preprint, July 2026.",
                note="First and corresponding author.",
                summary="Classifies focal cortical dysplasia from T1-weighted MRI using intensity asymmetry between the hemispheres, without locating the lesion. A sparse logistic regression reached 78.0% accuracy under leave-one-out cross-validation (permutation test, p = 0.02) and kept 21 of 96 features.",
                links=[
                    ("Paper", "https://doi.org/10.64898/2026.07.02.26357180"),
                    ("Project", "projects.html#fcd-classification"),
                    ("Code", "https://github.com/6namdang/Focal-Cortical-Dysplasia-Classification-in-Drug-Resistant-Epilepsy"),
                    ("Note", "blog/fcd-asymmetry.html"),
                ],
            ),
            dict(
                year="2026",
                title="A machine learning QSAR model for predicting hTERT telomerase inhibitor potency: ChEMBL dataset curation, algorithm benchmarking, and prospective application to natural and synthetic anticancer compounds",
                url="https://doi.org/10.26434/chemrxiv.15005669/v2",
                authors=["Aleena Iraqui", ME],
                venue="<i>ChemRxiv</i> preprint, July 2026.",
                links=[
                    ("Paper", "https://doi.org/10.26434/chemrxiv.15005669/v2"),
                    ("Related project", "projects.html#dockshift"),
                ],
            ),
        ],
    ),
    (
        "Conference papers",
        [
            dict(
                year="2026",
                title="Predictive modeling of student transfer intentions: A comprehensive machine learning approach with novel feature selection methodology",
                authors=[ME, "Longfei Zhou"],
                venue="In <i>Proceedings of the 2nd International Conference on Education and Society (ICES 2026)</i>, University of Aizu, Japan, January 2026.",
                note="First author.",
                summary="Benchmarks models of student transfer intentions under 7-fold cross-validation and introduces a feature selection method for the task. Lasso regression performed best (R² = 0.334).",
                links=[("Project", "projects.html#transfer-intentions")],
            ),
            dict(
                year="2025",
                title="Towards a serverless intelligent firewall: AI-driven security, and zero-trust architectures",
                url="https://doi.org/10.1109/cscloud66326.2025.00018",
                authors=["M. A. R. Chowdhury", ME, "R. Bazan-Antequera", "M. S. Khan", "M. R. Karim", "S. Manakkadu"],
                venue="In <i>2025 IEEE 12th International Conference on Cyber Security and Cloud Computing (CSCloud)</i>, 2025, pp. 1–6.",
                summary="Proposes a serverless architecture for an AI-driven firewall. Its intrusion detector is a bidirectional LSTM trained on CICIDS2017 and benchmarked against SVM, k-NN and a feed-forward network.",
                links=[
                    ("Paper", "https://doi.org/10.1109/cscloud66326.2025.00018"),
                    ("Project", "projects.html#serverless-firewall"),
                    ("Code", "https://github.com/6namdang/ids-cicids2017"),
                ],
            ),
        ],
    ),
    (
        "Manuscripts",
        [
            dict(
                year="",
                title="Temporally valid deep ensemble framework for international student matriculation prediction with fairness guarantees",
                authors=[ME, "Kefei Wang"],
                venue="Manuscript.",
                links=[("Project", "projects.html#matriculation")],
            ),
            dict(
                year="",
                title="Predicting non-matriculating admitted students using machine learning",
                authors=[ME, "Kefei Wang"],
                venue="Manuscript.",
                summary="CatBoost reached an AUC-ROC of 0.829, with an average precision of 0.451 on the test set after probability calibration.",
                links=[("Project", "projects.html#matriculation")],
            ),
        ],
    ),
]

# --------------------------------------------------------------------------
# News, newest first. `date` sorts; `when` is what the page shows.
# --------------------------------------------------------------------------

NEWS = [
    dict(
        date="2026-12-02", when="December 2026",
        title="Function Follows Form wins the BroadBox Science Hackathon",
        text='Our team&rsquo;s benchmark for AI scientists, which asks which amino&#8209;acid changes kill a cell and why, was the winning submission at the Broad Institute. <a href="projects.html#function-follows-form">Project</a> · <a href="blog/label-noise-ceiling.html">Note</a>',
    ),
    dict(
        date="2026-11-01", when="November 2026",
        title="Dockshift takes two prizes at ScienceClaw",
        text='NVIDIA BioNeMo special prize and third place for the Nebius prize, at the MIT Media Lab. Built with Aleena Iraqui, Kiki Chen and Klaus Park. <a href="projects.html#dockshift">Project</a>',
    ),
    dict(
        date="2026-09-15", when="September 2026",
        title="Winner, ClawBio Hackathon",
        text="White-Matter Cohort SPMS, which groups secondary progressive multiple sclerosis patients by cellular activity and matches each subgroup to a drug candidate, won at the Broad Institute.",
    ),
    dict(
        date="2026-07-15", when="July 2026",
        title="Two preprints posted",
        text='One on classifying focal cortical dysplasia from hemispheric asymmetry in MRI (medRxiv, first author), and one with Aleena Iraqui on hTERT telomerase inhibitors (ChemRxiv). <a href="publications.html">Publications</a>',
    ),
    dict(
        date="2026-07-10", when="July 2026",
        title="Summer with the Kellis Lab",
        text='Group photos with the Kellis Lab, RSI students and the Mantis team. <a href="photos.html">Photos</a>',
    ),
    dict(
        date="2026-04-15", when="April 2026",
        title="FoldForward wins first place at HackNation",
        text='First place in the AI Scientist challenge of the 5th Global AI Hackathon. <a href="projects.html#foldforward">Project</a>',
    ),
    dict(
        date="2026-03-20", when="March 2026",
        title="BurnX wins first place at MIT GrandHack",
        text='First place in the Trauma and Rehab track. <a href="projects.html#burnx">Project</a>',
    ),
    dict(
        date="2026-03-01", when="March 2026",
        title="Joined the Spaulding Neuromodulation Center, Harvard Medical School",
        text="Started as a research scholar with Kevin Pacheco-Barrios.",
    ),
    dict(
        date="2026-01-15", when="January 2026",
        title="Paper at ICES 2026",
        text='Our study of student transfer intentions, with Longfei Zhou, appeared in the proceedings of the 2nd International Conference on Education and Society at the University of Aizu. <a href="projects.html#transfer-intentions">Project</a>',
    ),
    dict(
        date="2025-12-01", when="December 2025",
        title="Joined the Kellis Lab at MIT CSAIL",
        text="Started in Manolis Kellis&rsquo;s Computational Biology Lab at MIT CSAIL and the Broad Institute.",
    ),
    dict(
        date="2025-06-30", when="2025",
        title="Paper at IEEE CSCloud 2025",
        text='&ldquo;Towards a serverless intelligent firewall&rdquo; was published at the 12th IEEE International Conference on Cyber Security and Cloud Computing. <a href="projects.html#serverless-firewall">Project</a>',
    ),
    dict(
        date="2025-05-01", when="May 2025",
        title="Graduated from Gannon University",
        text="B.S. in Computer Science, with the J.J. Duratz Research Award.",
    ),
]

# --------------------------------------------------------------------------
# Blog posts, newest first. `body` is HTML; paths are relative to the site root.
# --------------------------------------------------------------------------

POSTS = [
    dict(
        slug="label-noise-ceiling",
        date="2026-12-07", when="December 7, 2026",
        title="The ceiling was the labels",
        summary="What building a benchmark for AI scientists taught me about scoring predictions against single-guide base-editing labels.",
        body="""
<p>At the BroadBox Science Hackathon (December 1 to 2, 2026) our team built <a href="projects.html#function-follows-form">Function Follows Form</a>, a sandbox in which an AI scientist receives one protein and a small experimental budget, and has to predict which amino&#8209;acid changes kill the cell and why. The answers come from public base&#8209;editing screens (Hanna et al. 2021): 39 genes, five cell lines and 3,650 distinct amino&#8209;acid changes. My part was the knowledge layer, the prediction harness and the integrity checks around a run.</p>

<h2>A baseline that would not improve</h2>
<p>Our physics baseline predicted lethality from physical features of each substitution. On the held&#8209;out labels it scored a Matthews correlation coefficient (MCC) of 0.120. The usual reaction to a number like that is to add features or a larger model.</p>
<p>We looked at the labels first. 84% of the held&#8209;out labels rest on a single guide RNA. When we required two or more guides per label and changed nothing else, the same baseline with the same features scored 0.298. The score more than doubled once the labels were cleaner, with no change to the model.</p>

<h2>Measuring the ceiling</h2>
<p>One cell line in the screen, A375, was edited with two different base editors, so 3,256 changes were measured twice in the same cells. Using one editor&rsquo;s label to predict the other&rsquo;s gives an MCC of 0.758. That is what a second real experiment achieves, so it is a fair upper bound for any predictor scored on these labels.</p>
<p>Only 64.8% of the &ldquo;fatal&rdquo; calls replicate: 472 changes are fatal under one editor and 306 under both. A model that disagrees with a single&#8209;editor label is sometimes right, and no metric computed against that label can tell.</p>

<h2>What I took from it</h2>
<ul>
  <li>Report a score against the measured ceiling of the assay. An MCC of 0.3 means something different when the ceiling is 0.76 than when it is 1.</li>
  <li>Check how reliable the labels are before spending effort on model capacity.</li>
  <li>State what the assay cannot see. Cytosine base editors reach only 26 of the 380 possible amino&#8209;acid substitutions, so a benchmark built on them says little about most charge changes.</li>
  <li>Make the agent&rsquo;s evidence auditable. We froze submissions write&#8209;once with a hash and used a canary value to tell a measured answer from one retrieved from the web.</li>
</ul>
<p>The code and the full write&#8209;up are on <a href="https://github.com/xX-its-amit-Xx/functionfollowsform" target="_blank" rel="noopener noreferrer">GitHub</a>. Built with Amit Shenoy, Aleena Iraqui, Patrick Prochazka and Yoochan.</p>
""",
    ),
    dict(
        slug="fcd-asymmetry",
        date="2026-12-07", when="December 7, 2026",
        title="Classifying a lesion without looking for it",
        summary="Why hemispheric asymmetry is a useful feature for focal cortical dysplasia, and how far 50 subjects can take it.",
        body="""
<p>Focal cortical dysplasia (FCD) is a malformation of cortical development and a frequent cause of drug&#8209;resistant focal epilepsy. Its lesions can be subtle on MRI. Most automated methods try to find the lesion. In our <a href="https://doi.org/10.64898/2026.07.02.26357180" target="_blank" rel="noopener noreferrer">preprint</a>, Aleena Iraqui and I took a simpler route: classify a scan as FCD or control from how different the two hemispheres are, without locating anything.</p>

<h2>The feature</h2>
<p>A focal lesion sits in one hemisphere, so it should make that region differ from its mirror image on the other side. We skull&#8209;stripped each T1&#8209;weighted scan, registered it to MNI152 space with a non&#8209;linear SyN transform, and compared each Harvard&#8209;Oxford atlas region with its counterpart in the opposite hemisphere. The mean and standard deviation of the intensity asymmetry gave 96 features per subject.</p>

<h2>The test</h2>
<p>The data were 50 subjects from OpenNeuro ds004199: 25 with FCD and 25 age&#8209;matched controls. Under leave&#8209;one&#8209;out cross&#8209;validation, a random forest reached 66% accuracy, a linear SVM 68%, gradient boosting 40%, and an L1&#8209;regularized logistic regression 78.0%.</p>
<p>With 50 subjects, 78% could be luck. We shuffled the labels 100 times and reran the classification each time. The observed accuracy exceeded all but two of the shuffled runs (p = 0.02).</p>
<figure class="post-figure is-paper">
  <img src="static/figures/fcd-fig5-permutation.png" width="2070" height="1469" loading="lazy" alt="Histogram of accuracy under 100 label permutations, centered near 52%, with the observed 78% marked by a red line and p = 0.02." />
  <figcaption>Fig. 5 of the manuscript: accuracy under 100 random permutations of the labels, with the observed 78.0% marked.</figcaption>
</figure>

<h2>What the sparse model kept</h2>
<p>The L1 penalty kept 21 of the 96 features. The largest coefficients were for asymmetry in the inferior frontal gyrus and the temporal pole. A model this small can be read region by region, which matters if a clinician is going to trust it.</p>

<h2>Limits</h2>
<p>This is 50 subjects from one dataset, with no external cohort. A hundred permutations cannot resolve a p&#8209;value below 0.01. The classifier says whether a scan looks like FCD; it does not say where the lesion is. The source dataset holds 85 patients and 85 controls, and the result needs that full set and an independent cohort before it says anything clinical.</p>
<p>More detail, figures and code are on the <a href="projects.html#fcd-classification">project page</a>.</p>
""",
    ),
]


# --------------------------------------------------------------------------
# Rendering
# --------------------------------------------------------------------------

def esc(text):
    return html.escape(text, quote=True)


def nav_html(current, home=False):
    items = []
    for href, label in NAV:
        if home and href.startswith("index.html#"):
            href = href[len("index.html"):]
        mark = ' aria-current="page"' if href == current else ""
        items.append(f'            <li><a href="{href}"{mark}>{label}</a></li>')
    return "          <ul>\n" + "\n".join(items) + "\n          </ul>"


NAV_RE = re.compile(r"          <ul>\n(?:            <li><a href=[^\n]*\n)+          </ul>")


def set_nav(text, current, home=False):
    text, n = NAV_RE.subn(lambda _: nav_html(current, home), text, count=1)
    assert n == 1, "navigation list not found"
    return text


def rebase(text, root):
    """Point root-relative links at the site root from a page in a subfolder."""
    if not root:
        return text
    return re.sub(
        r'(href|src)="(?!https?:|mailto:|#|\.\./|data:)([^"]+)"',
        lambda m: f'{m.group(1)}="{root}{m.group(2)}"',
        text,
    )


def shell(template, *, title, description, current, main, root=""):
    head, rest = template.split('    <main id="top">', 1)
    footer = rest[rest.index('    <footer class="site-footer">'):rest.index('    <script src="site.js"></script>')]
    head = head.replace("<title>Photos — Hoang Nam Dang</title>", f"<title>{esc(title)} — Hoang Nam Dang</title>")
    head, n = re.subn(r'content="Photos of Hoang Nam Dang[^"]*"', lambda _: f'content="{esc(description)}"', head)
    assert n == 1
    head = set_nav(head, current)
    page = f"""{head}    <main id="top">
{main}
    </main>

{footer}    <script src="site.js"></script>
  </body>
</html>
"""
    return rebase(page, root)


def authors_html(names):
    parts = [f"<b>{esc(n)}</b>" if n == ME else esc(n) for n in names]
    if len(parts) > 2:
        return ", ".join(parts[:-1]) + ", and " + parts[-1]
    return " and ".join(parts)


def link_html(label, href):
    external = href.startswith("http")
    attrs = ' target="_blank" rel="noopener noreferrer"' if external else ""
    return f'<a href="{esc(href)}"{attrs}>{esc(label)}</a>'


def publications_main():
    count = sum(len(items) for name, items in PUBLICATIONS if name != "Manuscripts")
    parts = [f"""      <div class="wrap dash">
        <h1>Publications</h1>
        <p class="lede dash-lede">{count} papers and preprints, newest first, followed by manuscripts not yet published.</p>
"""]
    for name, items in PUBLICATIONS:
        key = "pub-" + re.sub(r"[^a-z]+", "-", name.lower()).strip("-")
        rows = []
        for pub in items:
            title = esc(pub["title"])
            if pub.get("url"):
                title = f'<a href="{esc(pub["url"])}" target="_blank" rel="noopener noreferrer">{title}</a>'
            venue = pub["venue"] + (f' {esc(pub["note"])}' if pub.get("note") else "")
            summary = f'\n              <p class="pub-summary">{esc(pub["summary"])}</p>' if pub.get("summary") else ""
            links = "".join(f"<li>{link_html(label, href)}</li>" for label, href in pub.get("links", []))
            links = f'\n              <ul class="pub-links">{links}</ul>' if links else ""
            year = esc(pub["year"]) if pub["year"] else '<span class="visually-hidden">Not yet published</span>'
            rows.append(f"""            <li class="pub">
              <p class="when">{year}</p>
              <h3 class="pub-title">{title}</h3>
              <p class="pub-authors">{authors_html(pub["authors"])}</p>
              <p class="pub-venue">{venue}</p>{summary}{links}
            </li>""")
        parts.append(f"""        <section class="part" aria-labelledby="{key}">
          <h2 class="part-title" id="{key}">{esc(name)}</h2>
          <ol class="pub-list">
{chr(10).join(rows)}
          </ol>
        </section>
""")
    parts.append("      </div>")
    return "\n".join(parts)


def news_items(items, indent="            "):
    rows = []
    for item in items:
        rows.append(f"""{indent}<li class="timeline-item">
{indent}  <p class="when">{esc(item["when"])}</p>
{indent}  <div class="timeline-body">
{indent}    <h3>{esc(item["title"])}</h3>
{indent}    <p>{item["text"]}</p>
{indent}  </div>
{indent}</li>""")
    return "\n".join(rows)


def news_main(items):
    return f"""      <div class="wrap dash">
        <h1>News</h1>
        <p class="lede dash-lede">Papers, awards and moves, newest first.</p>

        <ol class="timeline news">
{news_items(items)}
        </ol>
      </div>"""


def blog_main(posts):
    rows = []
    for post in posts:
        rows.append(f"""          <li class="post-row">
            <p class="when"><time datetime="{post["date"]}">{esc(post["when"])}</time></p>
            <h2 class="post-row-title"><a href="blog/{post["slug"]}.html">{esc(post["title"])}</a></h2>
            <p class="post-row-summary">{esc(post["summary"])}</p>
          </li>""")
    return f"""      <div class="wrap dash">
        <h1>Blog</h1>
        <p class="lede dash-lede">Research notes: what a project taught me beyond its result.</p>

        <ol class="post-list">
{chr(10).join(rows)}
        </ol>
      </div>"""


def post_main(post):
    return f"""      <article class="wrap dash post">
        <p class="post-back"><a href="blog.html">Blog</a></p>
        <h1>{esc(post["title"])}</h1>
        <p class="post-meta"><time datetime="{post["date"]}">{esc(post["when"])}</time></p>
        <p class="lede post-lede">{esc(post["summary"])}</p>
        <div class="post-body">
{post["body"].strip()}
        </div>
      </article>"""


def main():
    news = sorted(NEWS, key=lambda item: item["date"], reverse=True)
    posts = sorted(POSTS, key=lambda item: item["date"], reverse=True)

    # Keep the navigation of the hand-written pages in step.
    for name, current, home in (("index.html", None, True), ("photos.html", "photos.html", False), ("statistics.html", "statistics.html", False)):
        path = repo / name
        path.write_text(set_nav(path.read_text(encoding="utf-8"), current, home), encoding="utf-8")

    template = (repo / "photos.html").read_text(encoding="utf-8")

    pages = {
        "publications.html": shell(
            template, title="Publications", current="publications.html",
            description="Publications by Hoang Nam Dang: preprints on epilepsy imaging and telomerase inhibitors, and conference papers on machine learning and network security.",
            main=publications_main()),
        "news.html": shell(
            template, title="News", current="news.html",
            description="News from Hoang Nam Dang: papers, hackathon awards, and positions at MIT CSAIL and Harvard Medical School.",
            main=news_main(news)),
        "blog.html": shell(
            template, title="Blog", current="blog.html",
            description="Research notes by Hoang Nam Dang on computational biology, medical imaging and evaluating machine learning.",
            main=blog_main(posts)),
    }
    (repo / "blog").mkdir(exist_ok=True)
    for post in posts:
        pages[f"blog/{post['slug']}.html"] = shell(
            template, title=post["title"], current="blog.html", description=post["summary"],
            main=post_main(post), root="../")
    for name, text in pages.items():
        (repo / name).write_text(text, encoding="utf-8")

    # Latest news on the home page, between the two markers.
    home = repo / "index.html"
    text = home.read_text(encoding="utf-8")
    block = f"""<!-- news:start -->
          <ol class="timeline news">
{news_items(news[:HOME_NEWS])}
          </ol>
          <!-- news:end -->"""
    text, n = re.subn(r"<!-- news:start -->.*?<!-- news:end -->", lambda _: block, text, flags=re.S)
    assert n == 1, "news markers not found in index.html"
    home.write_text(text, encoding="utf-8")
    print(f"Wrote {len(pages)} pages and {HOME_NEWS} news items on the home page.")


if __name__ == "__main__":
    main()
