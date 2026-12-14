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
        slug="cure-all-diseases",
        date="2026-12-14", when="December 14, 2026",
        title="What would it take to cure all diseases?",
        summary="A back-of-the-envelope model: disease counts, trial success rates, global R&D spend, and what changes if AI cuts cost or failure.",
        body=r"""
<p>I am heading toward an MD/PhD because I want to work on hard medical problems with quantitative tools. This note is not a forecast. It is a transparent order-of-magnitude model for a question I keep hearing: what would it actually take to <em>cure all diseases</em>? The arithmetic is easy to argue with. That is the point.</p>

<h2>First: &ldquo;cure&rdquo; is not a number</h2>
<p>Physicians rarely use <em>cure</em> the way headlines do. Many conditions are chronic, multifactorial, or only preventable, not reversible. Aging-related diseases share pathways; fixing one does not fix the rest. Large parts of biology still lack causal models good enough to design a therapy. Any total here is a bookkeeping exercise on <strong>approved disease-modifying treatments</strong>, not a promise of eradication. The model also assumes <strong>one new successful drug per untreated disease entity</strong>, which is wrong in both directions: one molecule can treat many diseases, and some diseases need cocktails, surgery, or public-health interventions with no pill at all.</p>

<h2>How many diseases?</h2>
<p>Counts depend on taxonomy. Regulators and clinicians do not agree on a single ledger.</p>
<ul>
  <li>The FDA cites <strong>10,000+</strong> rare diseases in the United States (<a href="https://www.fda.gov/patients/rare-diseases-fda" target="_blank" rel="noopener noreferrer">FDA patient page</a>).</li>
  <li>Orphanet&rsquo;s July 2025 nomenclature lists <strong>6,527 disorder-level</strong> rare diseases, explicitly counting at one granularity to avoid double-counting subtypes (<a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC13392525/" target="_blank" rel="noopener noreferrer">JMIR Med Informatics, 2026</a>).</li>
  <li>Mondo&rsquo;s cross-database harmonization suggests <strong>10,393</strong> rare-disease leaf terms if you merge ontologies without pruning parents (<a href="https://ncbi.nlm.nih.gov/pmc/articles/PMC7771654/" target="_blank" rel="noopener noreferrer">Nat Rev Drug Discov editorial</a>).</li>
</ul>
<p><strong>Baseline catalog (this model):</strong> 10,000 rare entities (FDA round number) plus <strong>250 major common diseases</strong>. The second term is an <em>assumption</em> so the ledger is not blind to hypertension, diabetes, and the other high-burden conditions that are not &ldquo;rare&rdquo; by prevalence thresholds. It is not sourced from a single official list; change it in the script if you prefer.</p>

<h2>How many already have a therapy?</h2>
<p>For rare diseases, an FDA analysis of four decades of orphan-drug designations found approvals covering on the order of <strong>5%</strong> of rare diseases (392 diseases with at least one approval vs. ~7,000&ndash;10,000 estimated) (<a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC10290406/" target="_blank" rel="noopener noreferrer">Orphanet J Rare Dis, 2023</a>). Common diseases are better served, but not solved; I assume <strong>40% already have an approved disease-modifying option</strong> (assumption, not a literature constant).</p>
<p>That yields about <strong>9,650</strong> entities still &ldquo;open&rdquo; in the baseline:</p>
<pre><code>n_open = 10,000 × (1 − 0.05) + 250 × (1 − 0.40) ≈ 9,650</code></pre>

<h2>Cost and failure per new drug</h2>
<p>Development is paid twice: once for the winners and once for everything that dies in Phase II.</p>
<ul>
  <li><strong>Capitalized expected cost per approval:</strong> $879.3&nbsp;million (2018 USD), including failures and cost of capital &mdash; Sertkaya et al., <a href="https://jamanetwork.com/journals/jamanetworkopen/fullarticle/2820562" target="_blank" rel="noopener noreferrer">JAMA Netw Open 2024</a>.</li>
  <li><strong>Expected cost with failures, no capitalization:</strong> $515.8&nbsp;million (same study).</li>
  <li><strong>Industry-quoted figure:</strong> about $2.6&nbsp;billion and at least ten years (PhRMA, <a href="https://phrma.org/policy-issues/research-development/clinical-trials" target="_blank" rel="noopener noreferrer">clinical trials overview</a>; see also <a href="https://www.innovation.org/drug-development/" target="_blank" rel="noopener noreferrer">Innovation.org</a> on 10&ndash;15 years).</li>
</ul>
<p><strong>Composite program success</strong> from Phase I through approval was <strong>7%</strong> in 2024 (47% &times; 25% &times; 59% &times; 98% regulatory), per the IQVIA Institute (<a href="https://www.iqvia.com/newsroom/2025/04/stabilization-and-improvement-seen-in-multiple-key-biopharma" target="_blank" rel="noopener noreferrer">news release</a>, full charts in their <a href="https://makingpharmaindustry.it/wp-content/uploads/2025/03/iqvia-institute-rd-trends-2025-forweb.pdf" target="_blank" rel="noopener noreferrer">Global Trends in R&amp;D 2025</a> PDF). You need on the order of <strong>1 / 0.07 &asymp; 14</strong> Phase I programs per marketed drug if the pipeline looks like the historical mix.</p>

<h2>How much the world already spends</h2>
<ul>
  <li><strong>~$288&nbsp;billion</strong> global pharmaceutical R&amp;D in 2024 (Evaluate Pharma, cited in <a href="https://www.biospace.com/business/undeterred-by-political-economic-headwinds-pharma-ups-r-d-investment-in-2024-and-beyond" target="_blank" rel="noopener noreferrer">BioSpace</a>; IQVIA reports <strong>$190&nbsp;billion</strong> for the largest companies only &mdash; <a href="https://www.iqvia.com/newsroom/2025/04/stabilization-and-improvement-seen-in-multiple-key-biopharma" target="_blank" rel="noopener noreferrer">IQVIA</a>).</li>
  <li><strong>$47.3&nbsp;billion</strong> US NIH program level, FY2024 (Congressional Research Service, <a href="https://www.congress.gov/crs-product/R43341" target="_blank" rel="noopener noreferrer">R43341</a>). Much of that is basic science, not incremental approvals; I list it as context, not as additive pharma spend.</li>
  <li><strong>65 novel active substances</strong> launched globally in 2024 (IQVIA Institute, same report). That is an empirical throughput ceiling: each NAS might help one or many indications, but it is not 9,650.</li>
</ul>

<h2>The calculation</h2>
<p>Let <code>N</code> be open disease entities, <code>C</code> capitalized expected cost per approval, <code>R</code> annual global pharma R&amp;D, and <code>A</code> novel approvals per year.</p>
<pre><code>Total capitalized spend ≈ N × C
Years (money-limited, 100% reallocation) ≈ (N × C) / R
Years (approval-limited, 1 drug per entity) ≈ N / A
Phase I programs ≈ N / P(success)</code></pre>
<p>Plugging in baseline numbers:</p>
<div class="table-scroll">
<table>
  <thead><tr><th>Quantity</th><th>Baseline estimate</th></tr></thead>
  <tbody>
    <tr><td>Open entities <code>N</code></td><td>~9,650</td></tr>
    <tr><td>Total capitalized R&amp;D (<code>N &times; $879M</code>)</td><td><strong>~$8.5 trillion</strong></td></tr>
    <tr><td>Range using $516M&ndash;$2.6B per drug</td><td>~$5.0T&ndash;$25T</td></tr>
    <tr><td>Years if all $288B/yr pharma R&amp;D went to this task</td><td><strong>~29 years</strong></td></tr>
    <tr><td>Years at 65 NAS/year (one entity per approval)</td><td><strong>~148 years</strong></td></tr>
    <tr><td>Researcher-years at $350k/FTE (assumption)</td><td>~24 million</td></tr>
    <tr><td>Serial discovery clock (9,650 &times; 10.5 yr, no parallelism)</td><td>~101,000 years</td></tr>
  </tbody>
</table>
</div>
<p>The gap between <strong>~29</strong> and <strong>~148</strong> years is the gap between &#8220;money on paper&#8221; and regulatory/market throughput. Real pipelines run in parallel, but they also compete for the same trial sites, patients, and reviewers.</p>

<h2>What if AI helps?</h2>
<p>The script scales capitalized cost with trial success (expected spend ~ 1/<code>P</code>), multiplies direct cost estimates, and shortens per-drug calendar time for sensitivity only. It does <em>not</em> boost NAS/year unless the world actually approves more drugs.</p>
<div class="table-scroll">
<table>
  <thead><tr><th>Scenario</th><th>Total cost</th><th>Years @ R&amp;D$</th><th>Years @ NAS pace</th><th>Researcher-yrs</th></tr></thead>
  <tbody>
    <tr><td>Status quo</td><td>$8.49T</td><td>29</td><td>148</td><td>24.2M</td></tr>
    <tr><td>2&times; success only</td><td>$4.24T</td><td>15</td><td>148</td><td>12.1M</td></tr>
    <tr><td>&frac12; cost only</td><td>$4.24T</td><td>15</td><td>148</td><td>12.1M</td></tr>
    <tr><td>2&times; success, &frac12; cost, &frac12; time</td><td>$2.12T</td><td>7</td><td>148</td><td>6.1M</td></tr>
    <tr><td>3&times; success, &frac14; cost, &frac13; time</td><td>$0.71T</td><td>2</td><td>148</td><td>2.0M</td></tr>
  </tbody>
</table>
</div>
<p>Even aggressive AI levers leave the <strong>approval-throughput</strong> bottleneck untouched in this table. That matches what I see in computational work: models can shrink search space, but confirmation still lives in prospective trials.</p>

<h2>Reproduce it</h2>
<p>All inputs and source URLs live at the top of <code><a href="https://github.com/6namdang/hello-world/blob/main/scripts/cure_all_diseases_estimate.py" target="_blank" rel="noopener noreferrer">scripts/cure_all_diseases_estimate.py</a></code>. From the repo root:</p>
<pre><code>python3 scripts/cure_all_diseases_estimate.py</code></pre>
<p>Change catalog size, treated fractions, or AI multipliers there; re-run; update the tables if you publish a fork.</p>

<h2>What I take from it</h2>
<ul>
  <li>The rare-disease tail alone is trillions of dollars at today&rsquo;s unit economics, not because any single patient is expensive, but because failure is the default outcome.</li>
  <li>Global R&amp;D spend is already enormous; the binding constraint is often <em>translation</em> (which trials to run, on whom, with what endpoints), not slide decks.</li>
  <li>AI that only speeds target nomination without changing success rates or approval bandwidth buys less than the hype suggests.</li>
  <li>Honest counting matters: Orphanet&rsquo;s push toward a single disorder-level definition (<a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC13392525/" target="_blank" rel="noopener noreferrer">2026 paper</a>) is the kind of infrastructure computational biology needs before we optimize budgets.</li>
</ul>
""",
    ),
    dict(
        slug="double-dipping-markers",
        date="2026-12-09", when="December 9, 2026",
        title="You cannot test a cluster with the data that made it",
        summary="Choosing marker genes from a clustered single-cell reference means testing a hypothesis on the data that produced it. What I replaced the p-values with.",
        body="""
<p>A marker panel is a small set of genes that identifies a cell type. You need one whenever you label cells, design a targeted assay, or check that a cluster in a new dataset is the thing you think it is. The usual recipe is three lines of code: cluster the cells, run a differential&#8209;expression test of each cluster against the rest, take the top genes by p&#8209;value.</p>
<p>That recipe is wrong twice over, and both mistakes point the same way: they make the panel look better than it is. I spent part of this year building a marker&#8209;selection method in the <a href="projects.html#singlecell-ai">Kellis Lab</a> that tries to avoid them, and an evidence&#8209;graded review of 176 studies on marker selection, pseudoreplication and double dipping to decide what the method had to do.</p>

<h2>Mistake one: testing the hypothesis the data suggested</h2>
<p>Clustering finds groups by maximizing the difference between them. Testing whether those groups differ, on the same cells, asks the data a question it was already optimized to answer. The null hypothesis of the test is &ldquo;these two groups of cells have the same expression&rdquo;, but the groups were constructed so that they would not. Even on pure noise, a clustering step followed by a between&#8209;cluster test produces small p&#8209;values, because the partition carries the signal the test then rediscovers. This is double dipping, or selective inference, and it is not a small correction: the p&#8209;values are not merely optimistic, they are uncalibrated. No multiple&#8209;testing adjustment repairs them, because the problem is not the number of tests but the fact that the hypothesis was chosen by looking.</p>

<h2>Mistake two: counting cells as replicates</h2>
<p>The second mistake is quieter. A cell&#8209;level test treats every cell as an independent observation, so 8,000 cells from two libraries look like 8,000 replicates. They are not. Cells from one library share a dissociation, a capture, a sequencing run and, in most designs, one animal. The unit that varies between biological conditions is the library or the donor, not the cell. Treat cells as replicates and the effective sample size is inflated by three orders of magnitude, which turns any consistent batch effect into an extremely significant gene. The pseudobulk literature has shown this repeatedly: sum counts within each library, test across libraries, and the false&#8209;positive rate comes back to where it belongs.</p>

<h2>What the method does instead</h2>
<p>The design follows from those two problems.</p>
<ul>
  <li><strong>Aggregate before testing.</strong> When a cell type has at least three independent libraries, counts are summed per library and tested with pseudobulk DESeq2, so the replication unit is the library. Below three libraries there is nothing to aggregate, so the method falls back to a Wilcoxon rank&#8209;sum test on cells and says so in the output. The fallback is not a quiet default; a panel built that way is labelled as resting on one library.</li>
  <li><strong>Rank against the right competitor.</strong> The standard one&#8209;against&#8209;rest comparison measures a cell type against an average of everything else, which is dominated by whatever is most abundant. The genes it returns separate the type from the bulk of the tissue, which is the easy problem. The confusions that actually happen are between neighbors. So each gene is ranked against the most closely related cell types rather than an averaged background, and a gene only enters the panel if it survives that harder comparison.</li>
  <li><strong>Demote the p&#8209;value.</strong> Because the clusters came from the data, p&#8209;values computed on them are reported as exploratory and never used as a selection threshold. Selection rests on three things that survive the circularity: effect size, consistency across libraries, and prediction on data the panel never saw.</li>
</ul>

<figure class="post-figure">
  <img src="assets/projects/singlecell-ai-markers.png" width="1920" height="1080" loading="lazy" alt="A single-cell viewer with the cell map colored by one gene beside a table of marker genes with scores and fold changes." />
  <figcaption>Marker detection in the platform: the candidate genes for one cell type, beside the map colored by expression of a single gene.</figcaption>
</figure>

<h2>Validating a panel without circularity</h2>
<p>The last point is the one that took the longest to get right. A panel is a claim that these genes identify this cell type in data you have not seen, so the validation has to withhold something real.</p>
<p>The design is leave&#8209;one&#8209;library&#8209;out: build the panel on all libraries but one, then score how well it recovers the held&#8209;out library&rsquo;s labels. Any threshold the method needs is tuned inside a nested inner hold&#8209;out, never on the outer fold, so the reported number is not the number that was optimized. The annotator and the clustering are fixed across all folds, which isolates the panel&rsquo;s contribution: if accuracy moves, it moved because the gene list changed and not because the pipeline re&#8209;clustered.</p>
<p>A number on its own means nothing, so the panel is compared against four baselines: curated panels from the literature, an unpruned differential&#8209;expression list, randomly chosen genes, and housekeeping genes. The last two matter more than they look. Random genes measure how much of the accuracy comes from the annotator rather than the panel, and housekeeping genes catch the case where a classifier is really keyed on library depth.</p>

<h2>What I took from it</h2>
<ul>
  <li>When a statistic is circular, do not try to correct it. Replace it with a quantity that is not: effect size, reproducibility across units, held&#8209;out prediction.</li>
  <li>The replication unit is a biological decision, not a software default. Write it down before running the test.</li>
  <li>One&#8209;against&#8209;rest comparisons answer an easier question than the one you have. Compare against the nearest neighbor, which is what a user will confuse your cell type with.</li>
  <li>Grade the evidence. Reviewing 176 studies was slow, but it turned &ldquo;everyone does this&rdquo; into a defensible standard, and when I departed from common practice I could say why.</li>
</ul>
""",
    ),
    dict(
        slug="score-we-tuned-against",
        date="2026-12-09", when="December 9, 2026",
        title="The score we tuned against",
        summary="Our single-cell agent went from 33% to 100% on six scBench tasks. The interesting part is why that final number is not a result.",
        body="""
<p>In the Kellis Lab I built <a href="projects.html#singlecell-ai">SingleCell AI</a>, a platform that takes a single&#8209;cell RNA&#8209;seq dataset from raw counts to an annotated map of cells, with every gene resolved against FlyBase. It has an assistant that can carry out the analysis steps itself, which raises the obvious question: is the assistant any good?</p>
<p>To answer it we measured the assistant as an agent harness on <a href="https://arxiv.org/abs/2602.09063" target="_blank" rel="noopener noreferrer">scBench</a>, a single&#8209;cell benchmark whose tasks are scored by deterministic graders. Six public task types, from quality control through normalization, PCA, clustering and cell typing to differential expression, three trials each: 18 runs per model.</p>

<h2>Why a deterministic grader matters</h2>
<p>Most agent evaluations in biology end with a human or a language model judging the output, which measures how plausible the answer looks. A deterministic grader checks the artifact: the object the agent produced, against conditions that are fixed before the run. It cannot be charmed by a confident summary. It also cannot give partial credit, which makes the pass rate blunt but honest, and it is reproducible, so the same run scores the same way next month.</p>

<h2>From 33% to 100%</h2>
<p>The first pass was poor. Averaged over the six tasks, the harness passed 33% of trials with GPT 6.2 Sol and 17% with DeepSeek V4.1 Flash. The loop from there was unglamorous: read the transcript of a failing trial, find the step where the agent lost the thread, change the harness, then rerun all 18 trials rather than the one that failed. Rerunning everything is the only way to see a fix that quietly breaks a task that used to pass.</p>
<figure class="post-figure is-paper">
  <img src="static/figures/flybase-scbench-progress.png" width="2160" height="1548" loading="lazy" alt="Line charts of mean pass rate on six scBench tasks after each fix, rising from 33% to 100% with one model and from 17% to 94% with another." />
  <figcaption>Mean pass rate on the six public scBench tasks after each fix, three trials per task. Dashed lines show the same model in other harnesses.</figcaption>
</figure>
<p>It ended at 18 of 18 with GPT 6.2 Sol and 17 of 18 with DeepSeek V4.1 Flash.</p>

<h2>Why that number is not a result</h2>
<p>Every fix was developed by reading failures on these same six tasks. By the end, the harness had been shaped against the exact set it was scored on, so the final figure is a training score, not a test score. The honest statement is narrow: on six tasks we iterated against, the harness passes almost every trial. What it would do on a seventh task is not measured, and nothing in the chart predicts it.</p>
<p>This is the same trap as a model selected on its validation set. The difference is that in agent work there is rarely a held&#8209;out set at all, because the benchmark is small and public and the fixes are hand&#8209;made, so the overfitting happens through the developer rather than through gradient descent. It leaves no trace in the code.</p>
<p>I keep the caveat attached to the number wherever the number appears, including on the project page, because a pass rate of 100% is exactly the kind of figure that travels without its footnote.</p>

<h2>What a fair comparison looks like</h2>
<p>The comparison against other harnesses is the part I trust more, and only because of how it was run: mini&#8209;SWE&#8209;agent, Claude Code and Biomni were measured once, unchanged, with the same model underneath and the same tasks and graders. No one tuned them, including us.</p>
<figure class="post-figure is-paper">
  <img src="static/figures/flybase-scbench-bars.png" width="2340" height="1512" loading="lazy" alt="Bar charts of runs passed on six scBench tasks for four agent harnesses under two models." />
  <figcaption>The assistant against three other harnesses on the six tasks, same model in each. Runs passed, out of three per task.</figcaption>
</figure>
<p>That asymmetry is worth saying out loud rather than hiding in a methods line: our harness had many attempts at these tasks and the others had one. A reader who knows that can discount the comparison correctly. A reader who does not will take a bar chart at face value.</p>

<h2>What I took from it</h2>
<ul>
  <li>Say which set a number came from. &ldquo;100% on the tasks we tuned against&rdquo; is a different claim from &ldquo;100% on scBench&rdquo;, and only one of them is true.</li>
  <li>Rerun the whole suite after every fix. A repair that breaks a passing task is common and invisible if you only rerun the failure.</li>
  <li>Prefer graders that check artifacts over judges that check prose, and keep the grader fixed before the first run.</li>
  <li>When you compare against baselines you did not tune, the gap is partly your extra attempts. Report the attempts.</li>
  <li>Iterating against failures is still worth doing. It found real defects in the harness. It just cannot also be the evidence that the harness is good.</li>
</ul>
""",
    ),
    dict(
        slug="deterministic-retrieval",
        date="2026-12-09", when="December 9, 2026",
        title="The same question twice",
        summary="An agent that queries a live biological database can get a different answer each run, and not know it. Kiki is my attempt to make retrieval reproducible and auditable.",
        body="""
<p>Agentic tools for biology are mostly judged on what they can reach: this many databases, that many endpoints. Reach is the easy half. The hard half is whether the same question, asked twice, returns the same answer, and whether a year later you can say what the answer was made of. <a href="projects.html#kiki">Kiki</a> is an MCP server I built around that second question. It exposes 24 tools across NCBI Virus, NCBI nucleotide and assembly records, BLAST, Ensembl, UniProt and ENA, and every one of them answers in the same envelope.</p>

<h2>Three ways a retrieval quietly changes</h2>
<p><strong>The database moves.</strong> Ensembl ships a new release several times a year; gene models change, identifiers retire. An agent that asks for a gene&rsquo;s coordinates in March and September gets two different right answers, and nothing in the response says which release produced it.</p>
<p><strong>The wrapper filters locally.</strong> Convenience libraries accept filters the upstream API does not support and apply them in the client, after downloading. The result can be correct and still misleading: a count that looks like it came from the server was computed on whatever subset the client happened to hold. Unless the response says where each filter was applied, there is no way to tell from the data.</p>
<p><strong>The agent paraphrases.</strong> Two calls that differ only in argument order, or in whether an optional parameter was spelled out, look like two different queries in a log and like one query to the database. Without a canonical form you cannot tell a repeat from a genuinely new question, so you cannot cache safely and you cannot audit.</p>

<h2>One envelope for every answer</h2>
<p>Every successful tool call returns the same structure: the tool name, a <code>query_id</code>, the normalized <code>query</code>, the <code>result</code>, a <code>provenance</code> block and a human&#8209;readable message. Failures return stable machine&#8209;readable codes rather than prose, so an agent can branch on an error instead of pattern&#8209;matching an English sentence that may be reworded in the next version.</p>
<p>The <code>query_id</code> is a deterministic hash of the normalized parameters: same inputs, same id, regardless of how the call was spelled. That one property is what makes everything else possible. It identifies a repeat, keys the cache, and gives a run&#8209;to&#8209;run comparison something to join on.</p>
<p>The <code>provenance</code> block records the engine and the operation, and for virus queries it goes further: each filter is tagged with the stage that applied it, whether that was the NCBI Virus API, a deferred local pass or a local metadata filter. When a dataset is downloaded, the upstream tool&rsquo;s own command summary is carried through. The point is that the response explains how the answer was assembled, not only what it is.</p>

<h2>Pinning, logging, and failing safely</h2>
<p>The Ensembl release is pinned by configuration, defaulting to release 114, so a result is tied to a stated version of the reference rather than to the day it was fetched. Every manifest is appended to a local audit log, and a <code>get_query_history</code> tool reads it back, which means an agent can be asked what it already looked up instead of guessing. On read&#8209;only hosts, the log and downloads fall back to temporary directories, and a failure to write the audit log never fails the tool call: observability that breaks the thing it observes does not survive contact with real deployments.</p>
<p>The tools are also split by consequence. Query and count tools never write to disk and are safe to explore with. The two bulk dataset tools write files and require <code>confirm_download</code> to be set explicitly, so an agent cannot fill a disk by being curious. Counts come from endpoints that count, rather than from the length of a preview, which sounds obvious until you see an agent report a total of 50 because that was the page size.</p>

<h2>What I took from it</h2>
<ul>
  <li>Determinism is a property of the interface, not of the model. Normalize the query, hash it, and the agent&rsquo;s nondeterminism stops leaking into the data layer.</li>
  <li>Provenance has to say <em>where</em> a filter ran, not only that filtering happened.</li>
  <li>Pin the version. An unpinned reference turns an old result into something you cannot reproduce or refute.</li>
  <li>Separate tools that read from tools that write, and make the writing one ask.</li>
  <li>Errors are an interface too. Stable codes beat sentences.</li>
</ul>
<p>The code is on <a href="https://github.com/6namdang/kiki" target="_blank" rel="noopener noreferrer">GitHub</a>.</p>
""",
    ),
    dict(
        slug="independent-evidence-tracks",
        date="2026-12-09", when="December 9, 2026",
        title="Two tracks that must not see each other",
        summary="Predicting antibiotic resistance from a genome is easy to do and easy to fool yourself about. Keeping the gene evidence and the lineage evidence independent is most of the work.",
        body="""
<p><a href="projects.html#resistrace">Resistrace</a> takes an assembled bacterial genome and predicts which antibiotics are likely to work, before culture results come back. We built it at the Hack&#8209;Nation Genome Firewall challenge for <i>Klebsiella pneumoniae</i>, with five logistic&#8209;regression models, one each for meropenem, gentamicin, piperacillin&#8209;tazobactam, ciprofloxacin and ceftazidime.</p>
<p>The modelling is not the hard part. Resistance prediction is a domain where a careless pipeline reports excellent accuracy and has learned almost nothing, and both failure modes come from the same source: the two kinds of evidence you have about a genome are not independent unless you make them so.</p>

<figure class="post-figure">
  <img src="assets/projects/resistrace-1440.webp" width="1440" height="900" loading="lazy" alt="The Resistrace workbench showing a five-step dual-track analysis of a Klebsiella pneumoniae genome." />
  <figcaption>The workbench: load, annotate, phylogeny, features, predict, with the two evidence tracks kept apart until the last step.</figcaption>
</figure>

<h2>Track one: what the genome carries</h2>
<p>The first track is mechanistic. Pyrodigal predicts protein&#8209;coding genes in memory, the translated proteins go to AMRFinderPlus, and the output is a sparse set of positive features: a beta&#8209;lactamase gene is present, a point mutation in <i>gyrA</i> is present. This track is interpretable in the way a clinician needs. If the model says ciprofloxacin is unlikely to work, you can point at the mutation.</p>

<h2>Track two: where the genome sits</h2>
<p>The second track is phylogenetic. Related strains resist the same drugs, because they inherited the same machinery, including the parts nobody has catalogued yet. Lineage therefore carries real predictive signal beyond the known markers.</p>
<p>It is also the most dangerous feature in the pipeline, for two separate reasons.</p>
<p><strong>It can double&#8209;count.</strong> Build the tree from gene content and the resistance genes end up inside the distance metric, so the model sees the same evidence twice and treats an echo as corroboration. Resistrace builds the tree from whole&#8209;genome k&#8209;mer content only &mdash; sourmash MinHash sketches, pairwise distances as one minus Jaccard, neighbor&#8209;joining with midpoint rooting, then hierarchical clustering into discrete clades. AMR gene and mutation calls are deliberately excluded from that computation. Lineage stays an independent track, which is the only way its agreement with the marker track means anything.</p>
<p><strong>It leaks across the split.</strong> Public collections are full of near&#8209;identical isolates from the same outbreak. Split those at random and the test set contains the training set&rsquo;s cousins; the model scores beautifully and has memorized a clade. This is why the clustering produces explicit clade assignments: they exist to make grouped train and test splits, so a whole clade sits on one side of the line. The honest score is the one measured on a lineage the model has never seen, and it is lower.</p>

<h2>Saying nothing, on purpose</h2>
<p>Each drug model has an uncertainty margin, and inside it the service makes no call rather than a weak one. A no&#8209;call is a useful output in a clinical decision&#8209;support tool: it tells the user to wait for the laboratory, which is what they would have done anyway, instead of handing them a coin flip dressed as a prediction.</p>
<p>The asymmetry between the two answers also matters, and it is a property of the data rather than of the model. AMRFinderPlus reports resistance markers, not the complete set of molecular mechanisms. Finding a marker is positive evidence that a drug will fail. Finding none is weak evidence that it will work, because the mechanism may simply be one nobody has catalogued. A prediction of &ldquo;likely to work&rdquo; deserves less confidence than a prediction of &ldquo;likely to fail&rdquo;, even when the model reports the same probability for both, and the interface says so.</p>

<h2>What I took from it</h2>
<ul>
  <li>Two evidence tracks are only worth having if one cannot see the other. Check what actually went into each feature.</li>
  <li>In genomics, random splits are usually wrong. Split by the structure that makes samples similar &mdash; here, by clade.</li>
  <li>An explicit no&#8209;call is a feature, not a gap in coverage.</li>
  <li>Absence of a known marker is not evidence of susceptibility. Say which direction your data can support.</li>
  <li>This is decision support, and every result still needs standard laboratory confirmation.</li>
</ul>
""",
    ),
    dict(
        slug="label-noise-ceiling",
        date="2026-12-07", when="December 7, 2026",
        title="The ceiling was the labels",
        summary="Building a benchmark for AI scientists taught me more about label noise, exact nulls and auditing a run than about the agents themselves.",
        body="""
<p>At the BroadBox Science Hackathon (December 1 to 2, 2026) our team built <a href="projects.html#function-follows-form">Function Follows Form</a>, a sandbox in which an AI scientist receives one protein and a small experimental budget, and has to predict which amino&#8209;acid changes kill the cell and why. The answers come from public base&#8209;editing screens (Hanna et al. 2021): 39 genes, five cell lines and 3,650 distinct amino&#8209;acid changes, held in a store the agent never sees. My part was the knowledge layer, the prediction harness and the integrity checks around a run.</p>

<figure class="post-figure">
  <img src="assets/projects/function-follows-form-1440.webp" width="1440" height="900" loading="lazy" alt="The Function Follows Form workbench with target proteins, a 3D structure with probed residues marked, and recommended mutations to explore." />
  <figcaption>The sandbox: a target protein, the residues probed so far, and the changes the agent can spend its budget on.</figcaption>
</figure>

<h2>What the agent has to do</h2>
<p>Each run gives the agent one protein and a limited number of credits to spend on a priced menu of evidence, such as base&#8209;editing results for nearby residues. For every change it then answers three things: fatal or not, the predicted log fold change, and the mechanism in the named cell line. The budget is the point. An agent with unlimited measurements is not doing science, it is doing a lookup, and the interesting behavior is which experiment it chooses when it can only afford a few.</p>

<h2>A baseline that would not improve</h2>
<p>Our physics baseline predicted lethality from physical features of each substitution. On the held&#8209;out labels it scored a Matthews correlation coefficient (MCC) of 0.120. The usual reaction to a number like that is to add features or a larger model.</p>
<p>We looked at the labels first. 84% of the held&#8209;out labels rest on a single guide RNA. When we required two or more guides per label and changed nothing else, the same baseline with the same features scored 0.298. The score more than doubled once the labels were cleaner, with no change to the model.</p>

<h2>Measuring the ceiling</h2>
<p>One cell line in the screen, A375, was edited with two different base editors, so 3,256 changes were measured twice in the same cells. Using one editor&rsquo;s label to predict the other&rsquo;s gives an MCC of 0.758. That is what a second real experiment achieves against the first, so it is a fair upper bound for any predictor scored on these labels.</p>
<p>Only 64.8% of the &ldquo;fatal&rdquo; calls replicate: 472 changes are fatal under one editor and 306 under both. A model that disagrees with a single&#8209;editor label is sometimes right, and no metric computed against that label can tell which case you are in. Reporting 0.3 next to a measured ceiling of 0.76 is a different statement from reporting 0.3 out of 1.</p>

<h2>Scoring against an exact null</h2>
<p>Lethal changes are a minority of each protein&rsquo;s label set, so accuracy is dominated by the majority class and a model that predicts &ldquo;survives&rdquo; everywhere looks competent. MCC is robust to that, but its distribution under chance depends on how many positives the agent predicted and how many exist, which varies by protein and by run.</p>
<p>So runs are scored per protein against an exact hypergeometric null: given this protein&rsquo;s number of true positives and the number the agent called, what is the full distribution of MCC under random guessing? That makes scores comparable across proteins with different base rates, and it needs no permutation sampling, so there is no simulation noise in the null itself. Missense changes and stop&#8209;gains are scored separately, because stop&#8209;gains are mostly fatal and mixing them in rewards an agent for knowing what a stop codon does.</p>

<h2>What the priors were worth</h2>
<p>The knowledge layer is a library of 25 priors in four groups. Each carries an action, a scope, its evidence with provenance, and a confidence, and each is validated with pydantic, so a prior is a structured object rather than a paragraph of advice. Before entering the sandbox an agent receives up to seven of them within a 4,000&#8209;character budget.</p>
<p>That layer is what lifted the agent from chance to +0.155 MCC. The budget is deliberate: with the whole library in context the agent stops reasoning and starts reciting, and we wanted to see which priors it would pick up and act on.</p>

<h2>Keeping a run honest</h2>
<p>An agent with web access can sometimes retrieve the answer to a benchmark question, which looks identical to deriving it. The controls came out of an audit of 31 agent runs. Submissions are frozen write&#8209;once with a SHA&#8209;256 hash, so a prediction cannot be revised after the labels are revealed. A canary value is planted where a retrieved answer would come from, so a run that returns it has told us how it got there. The exact null closes the third gap, which is an agent that games the metric by calling almost everything fatal.</p>

<h2>What I took from it</h2>
<ul>
  <li>Report a score against the measured ceiling of the assay, not against 1.</li>
  <li>Check how reliable the labels are before spending effort on model capacity. Replication structure is usually in the metadata already.</li>
  <li>Choose a null you can compute exactly, and make it respect each item&rsquo;s base rate.</li>
  <li>State what the assay cannot see. Cytosine base editors reach only 26 of the 380 possible amino&#8209;acid substitutions, so a benchmark built on them says little about most charge changes.</li>
  <li>Make the agent&rsquo;s evidence auditable: hash the submission, plant a canary, and decide in advance what counts as having derived an answer.</li>
</ul>
<p>The code and the full write&#8209;up are on <a href="https://github.com/xX-its-amit-Xx/functionfollowsform" target="_blank" rel="noopener noreferrer">GitHub</a>. Built with Amit Shenoy, Aleena Iraqui, Patrick Prochazka and Yoochan.</p>
""",
    ),
    dict(
        slug="fcd-asymmetry",
        date="2026-12-07", when="December 7, 2026",
        title="Classifying a lesion without looking for it",
        summary="Why hemispheric asymmetry is a useful feature for focal cortical dysplasia, how far 50 subjects can take it, and what the failures tell you.",
        body="""
<p>Focal cortical dysplasia (FCD) is a malformation of cortical development and a frequent cause of drug&#8209;resistant focal epilepsy. Surgery can stop the seizures when the lesion is found, and the lesion is often subtle enough on MRI to be reported as normal. Most automated methods attack that directly and try to segment it. In our <a href="https://doi.org/10.64898/2026.07.02.26357180" target="_blank" rel="noopener noreferrer">preprint</a>, Aleena Iraqui and I took a deliberately smaller problem: decide whether a scan comes from a patient or a control, from how different the two hemispheres are, without locating anything.</p>
<p>The smaller problem is worth asking because the two tasks need different amounts of data. Segmentation needs voxel&#8209;level labels drawn by a radiologist. Classification needs one bit per subject, and that bit exists for every patient who had surgery.</p>

<h2>From a scan to 96 numbers</h2>
<p>A focal lesion sits in one hemisphere, so it should make its region differ from the mirror&#8209;image region on the other side. Each T1&#8209;weighted scan is skull&#8209;stripped and registered to MNI152 space with a non&#8209;linear SyN transform, which puts every brain in a frame where the left and right counterparts of a Harvard&#8209;Oxford atlas region can be compared voxel by voxel. For each region pair we take the mean and the standard deviation of the intensity asymmetry: 96 features per subject, and no step anywhere that knows where a lesion might be.</p>
<p>Two properties of that representation matter. It is small, so it can be fitted on 50 subjects without immediately memorizing them. And it is symmetric by construction, so a global difference in brightness or contrast between scanners cancels: both hemispheres shift together, and their difference does not.</p>

<h2>Registration is a choice, not a given</h2>
<p>Everything above depends on the registration being right. If the warp is slightly off, the mirrored regions no longer correspond and the asymmetry you measure is a registration artifact that happens to be reproducible. So the preprocessing went into <a href="https://github.com/6namdang/FCD-Epilepsy-MRI" target="_blank" rel="noopener noreferrer">a small Streamlit tool</a> that runs ANTs and SimpleITK side by side on the same subject and reports the time each takes and the similarity each achieves, and that builds an unbiased group template from several volumes. Being able to see a subject&rsquo;s registration, rather than trusting a pipeline log, changed which defaults we kept.</p>

<h2>The test</h2>
<p>The data are 50 subjects from OpenNeuro ds004199: 25 with FCD type II and 25 age&#8209;matched controls. With a sample that size, a single train and test split throws away half the information and lands wherever the split falls, so every model was scored under leave&#8209;one&#8209;out cross&#8209;validation: fit on 49, predict the one left out, 50 times.</p>
<p>A random forest reached 66%, a linear SVM 68%, gradient boosting 40%, and an L1&#8209;regularized logistic regression 78.0%.</p>
<figure class="post-figure is-paper">
  <img src="static/figures/fcd-fig4-accuracy.png" width="2070" height="1470" loading="lazy" alt="Bar chart of leave-one-out accuracy for four classifiers, with L1 logistic regression highest at 78%." />
  <figcaption>Fig. 4: leave&#8209;one&#8209;out accuracy by classifier.</figcaption>
</figure>

<h2>The 40% is the informative number</h2>
<p>Gradient boosting scoring below chance on a balanced set is not a sign that the features are inverted. It is what overfitting looks like at this sample size: a high&#8209;capacity model with 96 features and 49 training subjects fits the noise in each fold, and because the folds differ by one subject, those fits are unstable in a way that can push accuracy under 50%. It is a useful reading of the dataset. The models that did well are the ones with strong constraints &mdash; a linear boundary, an L1 penalty &mdash; which is the expected ordering when the signal is weak and the sample is small, and it is a reason to distrust any complicated model that suddenly does well here.</p>

<h2>Is 78% real?</h2>
<p>With 50 subjects, 78% could be luck. We shuffled the labels 100 times and reran the whole classification each time, so the null distribution includes the feature selection and the fitting, not just the final fit. The observed accuracy exceeded all but two of the shuffled runs (p = 0.02).</p>
<figure class="post-figure is-paper">
  <img src="static/figures/fcd-fig5-permutation.png" width="2070" height="1469" loading="lazy" alt="Histogram of accuracy under 100 label permutations, centered near 52%, with the observed 78% marked by a red line and p = 0.02." />
  <figcaption>Fig. 5: accuracy under 100 random permutations of the labels, with the observed 78.0% marked.</figcaption>
</figure>

<h2>What the sparse model kept</h2>
<p>The L1 penalty kept 21 of the 96 features. The largest coefficients were for asymmetry in the inferior frontal gyrus and the temporal pole, both regions where FCD is commonly reported. A model this small can be read region by region, which is the difference between a result a clinician can argue with and one they can only accept or reject.</p>
<figure class="post-figure is-paper">
  <img src="static/figures/fcd-fig6-coefficients.webp" width="2200" height="1756" loading="lazy" alt="Horizontal bar chart of the largest L1 logistic regression coefficients by brain region." />
  <figcaption>Fig. 6: the regions the L1 model kept, by coefficient.</figcaption>
</figure>

<h2>Limits</h2>
<p>This is 50 subjects from one dataset, with no external cohort, and leave&#8209;one&#8209;out cross&#8209;validation is known to be high&#8209;variance, so the 78% itself carries a wide interval even though the permutation test says the signal is there. A hundred permutations cannot resolve a p&#8209;value below 0.01.</p>
<p>The method also inherits its assumption: asymmetry only helps for a lesion on one side. Bilateral or near&#8209;midline lesions are invisible to it by construction, and the labelled subtype here is FCD type II, which tends to be the more conspicuous one. And the classifier says whether a scan looks like FCD, not where to operate.</p>
<p>The source dataset holds 85 patients and 85 controls. The result needs that full set and an independent cohort before it says anything clinical. More detail, figures and code are on the <a href="projects.html#fcd-classification">project page</a>.</p>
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
