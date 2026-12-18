# 성일교회 · sungilchurch.org

Static site for 성일교회 (Working with Holy Spirit Church, Los Angeles), hosted on GitHub Pages.

- Plain HTML/CSS/JS, no build step. Edit the files and push.
- Pages: `index.html`, `about/`, `sermons/`, `newcomers/`, `prayer/`, `thanks/`, `404.html`
- Styles: `assets/css/style.css` · Script: `assets/js/main.js` (menu, scroll reveal, next-service badge)
- Calendar files: `assets/cal/*.ics` (weekly services, America/Los_Angeles)
- Forms post to FormSubmit and arrive at sokkgi@gmail.com. The first submission sends a one-time activation email to that address.
- Sermons embed the YouTube channel's uploads playlist, so the newest video shows automatically.

Header and footer are repeated in each page. If you change service times, update them in every page, `main.js` (next-service badge) and the `.ics` files.

Preview locally: `python3 -m http.server` then open http://localhost:8000
