# hello-world

Personal site and research notes for [Hoang Nam Dang](https://www.namdang.com/).

- **Live site:** https://www.namdang.com/ (deployed with Vercel; `scripts/ship.sh`)
- **Blog index:** https://www.namdang.com/blog.html
- **Latest long-form note:** [What would it take to cure all diseases?](blog/cure-all-diseases.html) — model in [`scripts/cure_all_diseases_estimate.py`](scripts/cure_all_diseases_estimate.py)

## Build blog, news, and publications pages

```bash
python3 scripts/build_pages.py
```

Edit `POSTS`, `NEWS`, and `PUBLICATIONS` in that script, then rebuild.

## Disease-cure back-of-the-envelope

```bash
python3 scripts/cure_all_diseases_estimate.py
```