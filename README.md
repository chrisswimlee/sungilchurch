# 성일교회 · sungilchurch.org

Static site for 성일교회 (Working with Holy Spirit Church, Los Angeles), hosted on GitHub Pages.

- Plain HTML/CSS/JS, no build step. Edit the files and push.
- Pages: `index.html`, `about/`, `sermons/`, `newcomers/`, `prayer/`, `thanks/`, `404.html`
- Styles: `assets/css/style.css` · Script: `assets/js/main.js` (menu, welcome slides, invitation sharing, calendar and next-service time)
- Calendar files: `assets/cal/*.ics` (weekly services, America/Los_Angeles)
- Forms post to FormSubmit and arrive at sokkgi@gmail.com. The first submission sends a one-time activation email to that address.
- The homepage and Sermons page feature the newest YouTube upload. The Sermons page also keeps the latest Sunday sermon and a recent-video list. `scripts/update-youtube.py` writes `assets/data/videos.json` and refreshes the HTML fallbacks. A GitHub Action runs that script twice a day after the workflow is on `main`. Click-to-play reads the video ID from each featured YouTube link.

Header and footer are repeated in each page. If you change service times, update them in every page, `main.js` (next-service time and invitation) and the `.ics` files.

The homepage hero uses actual church photos: the congregation gathering, Pastor Lee preaching, and the sanctuary cross. Other homepage sections still use illustrative stock photos from Unsplash: [worship](https://images.unsplash.com/photo-1438232992991-995b7058bbb3), [Scripture](https://images.unsplash.com/photo-1504052434569-70ad5836ab65), [community](https://images.unsplash.com/photo-1511632765486-a01980e01a18). See the [Unsplash License](https://unsplash.com/license).

Preview locally: `python3 -m http.server` then open http://localhost:8000
