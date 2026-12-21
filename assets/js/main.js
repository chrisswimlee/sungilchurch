// 성일교회 — small, dependency-free interactions
(function () {
	'use strict';

	// Mobile menu
	var btn = document.querySelector('.menu-btn');
	var nav = document.getElementById('nav');
	if (btn && nav) {
		function setMenu(open) {
			nav.classList.toggle('is-open', open);
			btn.setAttribute('aria-expanded', open ? 'true' : 'false');
			btn.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
		}
		btn.addEventListener('click', function () {
			setMenu(!nav.classList.contains('is-open'));
		});
		document.addEventListener('click', function (e) {
			if (nav.classList.contains('is-open') && !btn.contains(e.target)) setMenu(false);
		});
		document.addEventListener('focusin', function (e) {
			if (nav.classList.contains('is-open') && !nav.contains(e.target) && !btn.contains(e.target)) {
				setMenu(false);
			}
		});
		window.matchMedia('(min-width: 860px)').addEventListener('change', function () {
			setMenu(false);
		});
		document.addEventListener('keydown', function (e) {
			if (e.key === 'Escape' && nav.classList.contains('is-open')) {
				setMenu(false);
				btn.focus();
			}
		});
	}

	// Keep the thank-you page on the current host and GitHub Pages subpath.
	var form = document.querySelector('.form');
	if (form) {
		form.querySelector('[data-next]').value = new URL('../thanks/', location.href).href;
		var requiredText = form.querySelector('input[required], textarea[required]');
		var contact = form.querySelector('.contact');
		function validateForm() {
			var blank = requiredText.value && !requiredText.value.trim();
			requiredText.setCustomValidity(blank ? '공백이 아닌 내용을 입력해 주세요.' : '');
			if (contact) {
				var phone = contact.querySelector('[type="tel"]');
				var email = contact.querySelector('[type="email"]');
				phone.setCustomValidity(phone.value.trim() || email.value ? '' : '전화번호나 이메일 중 하나를 입력해 주세요.');
			}
		}
		form.addEventListener('input', validateForm);
		form.addEventListener('change', validateForm);
		window.addEventListener('pageshow', validateForm);
		validateForm();
	}

	// Header shadow once the page scrolls
	var header = document.querySelector('.site-header');
	if (header) {
		var onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 8); };
		window.addEventListener('scroll', onScroll, { passive: true });
		onScroll();
	}

	// Visitor-controlled slides: no timer interrupting reading or keyboard focus.
	var controls = document.querySelector('.slide-controls');
	if (controls) {
		var slides = document.querySelectorAll('.hero .slide');
		var current = 0;
		function move(step) {
			slides[current].hidden = true;
			current = (current + step + slides.length) % slides.length;
			slides[current].hidden = false;
			controls.querySelector('b').textContent = String(current + 1).padStart(2, '0');
			controls.style.setProperty('--progress', ((current + 1) / slides.length) * 100 + '%');
		}
		controls.addEventListener('click', function (e) {
			var button = e.target.closest('[data-step]');
			if (button) move(Number(button.dataset.step));
		});
		controls.addEventListener('keydown', function (e) {
			if (e.key === 'ArrowRight') move(1);
			if (e.key === 'ArrowLeft') move(-1);
		});
		controls.hidden = false;
	}

	// Fill featured and recent videos from the local YouTube snapshot.
	var videosUrl = document.querySelector('script[src$="assets/js/main.js"]');
	if (videosUrl && (document.querySelector('[data-yt-cover]') || document.querySelector('[data-yt-list]') || document.querySelector('[data-yt-sermon-cover]'))) {
		var dataUrl = new URL('../data/videos.json', videosUrl.src);
		fetch(dataUrl).then(function (res) { return res.ok ? res.json() : Promise.reject(); }).then(function (data) {
			var latest = data && data.latest;
			var coverLink = document.querySelector('[data-yt-cover]');
			if (latest && coverLink) {
				var kicker = document.querySelector('[data-yt-kicker]');
				var title = document.querySelector('[data-yt-title]');
				var meta = document.querySelector('[data-yt-meta]');
				var intro = document.querySelector('[data-yt-intro]');
				var thumb = document.querySelector('[data-yt-thumb]');
				if (kicker) kicker.textContent = latest.kicker;
				if (title) title.textContent = latest.displayTitle;
				if (meta) meta.textContent = latest.meta;
				if (intro) intro.textContent = latest.intro;
				coverLink.href = latest.url;
				coverLink.setAttribute('aria-label', latest.displayTitle + ' 재생');
				if (thumb) {
					thumb.src = latest.thumbnail;
					thumb.onerror = function () {
						thumb.onerror = null;
						thumb.src = latest.thumbnailFallback;
					};
				}
			}
			var sermon = data && data.latestSermon;
			var sermonCover = document.querySelector('[data-yt-sermon-cover]');
			if (sermon && sermonCover) {
				var sermonTitle = document.querySelector('[data-yt-sermon-title]');
				var sermonMeta = document.querySelector('[data-yt-sermon-meta]');
				var sermonIntro = document.querySelector('[data-yt-sermon-intro]');
				var sermonLink = document.querySelector('[data-yt-sermon-link]');
				var sermonThumb = document.querySelector('[data-yt-sermon-thumb]');
				if (sermonTitle) sermonTitle.textContent = sermon.displayTitle;
				if (sermonMeta) sermonMeta.textContent = sermon.meta;
				if (sermonIntro) sermonIntro.textContent = sermon.intro;
				if (sermonLink) sermonLink.href = sermon.url;
				sermonCover.href = sermon.url;
				sermonCover.setAttribute('aria-label', sermon.displayTitle + ' 설교 재생');
				if (sermonThumb) {
					sermonThumb.src = sermon.thumbnail;
					sermonThumb.onerror = function () {
						sermonThumb.onerror = null;
						sermonThumb.src = sermon.thumbnailFallback;
					};
				}
			}
			var list = document.querySelector('[data-yt-list]');
			if (list && data.videos && data.videos.length) {
				list.textContent = '';
				data.videos.slice(0, 6).forEach(function (video) {
					var item = document.createElement('li');
					var link = document.createElement('a');
					link.href = video.url;
					link.target = '_blank';
					link.rel = 'noopener';
					var img = document.createElement('img');
					img.src = video.thumbnail;
					img.alt = '';
					img.width = 320;
					img.height = 180;
					img.loading = 'lazy';
					img.onerror = function () {
						img.onerror = null;
						img.src = video.thumbnailFallback;
					};
					var copy = document.createElement('span');
					var strong = document.createElement('strong');
					strong.textContent = video.listTitle || video.displayTitle;
					copy.appendChild(strong);
					var detail = video.listMeta || (video.kind === 'prayer' ? '' : (video.dateLabel || video.meta || ''));
					if (detail) copy.appendChild(document.createTextNode(detail));
					link.appendChild(img);
					link.appendChild(copy);
					item.appendChild(link);
					list.appendChild(item);
				});
			}
		}).catch(function () {});
	}

	// Keep a direct YouTube link if scripts are unavailable or the player is blocked.
	document.querySelectorAll('.sermon-cover').forEach(function (cover) {
		cover.addEventListener('click', function (e) {
			if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
			var videoId = new URL(cover.href).searchParams.get('v');
			if (!videoId) return;
			e.preventDefault();
			var heading = cover.closest('section') && cover.closest('section').querySelector('h2');
			var player = document.createElement('iframe');
			player.src = 'https://www.youtube.com/embed/' + videoId + '?autoplay=1&playsinline=1&origin=' + encodeURIComponent(location.origin);
			player.title = heading ? heading.textContent : '예배 영상';
			player.allow = 'autoplay; encrypted-media; picture-in-picture; web-share';
			player.referrerPolicy = 'strict-origin-when-cross-origin';
			player.allowFullscreen = true;
			var fallback = document.createElement('a');
			fallback.className = 'player-fallback';
			fallback.href = cover.href;
			fallback.textContent = '유튜브에서 직접 보기 ↗';
			cover.parentElement.after(fallback);
			cover.replaceWith(player);
			player.focus({ preventScroll: true });
		});
	});

	// Share public visit details only, never a preview URL or visitor information.
	var invite = document.querySelector('.invite');
	if (invite) {
		var status = document.querySelector('.invite-status');
		var invitation = '이번 주일에 저와 함께 성일교회에서 예배드리실래요?\n' +
			'주일 1부 오전 8:00 · 2부 오전 11:00\n2666 W Pico Blvd, Los Angeles, CA 90006\n주차는 건물 뒤편에 하시면 됩니다.';
		var url = 'https://sungilchurch.org/';
		invite.addEventListener('click', async function () {
			status.textContent = '';
			try {
				if (navigator.share) {
					await navigator.share({ title: '성일교회 주일 예배 초대', text: invitation, url: url });
					return;
				}
				if (!navigator.clipboard) {
					status.textContent = '아래 내용을 복사해서 보내세요.\n' + invitation + '\n' + url;
					return;
				}
				await navigator.clipboard.writeText(invitation + '\n' + url);
				status.textContent = '초대장을 복사했습니다. 친구에게 보낼 메시지에 붙여 넣어 주세요.';
			} catch (err) {
				if (err.name !== 'AbortError') status.textContent = '아래 내용을 복사해서 보내세요.\n' + invitation + '\n' + url;
			}
		});
		invite.hidden = false;
	}

	// Start once at the viewport edge; content stays visible without JS.
	if ('IntersectionObserver' in window) {
		var io = new IntersectionObserver(function (entries) {
			entries.forEach(function (entry) {
				if (entry.isIntersecting) {
					entry.target.classList.add('is-in');
					io.unobserve(entry.target);
				}
			});
		});
		document.querySelectorAll('.reveal').forEach(function (el) { io.observe(el); });
	}

	// Close expanded service options when another control is selected.
	var services = document.getElementById('services');
	if (services) {
		var options = services.querySelectorAll('.cal-pop');
		document.querySelectorAll('[popovertarget="services"].visit-item').forEach(function (button) {
			button.addEventListener('click', function () {
				options.forEach(function (option, index) {
					option.open = button.hasAttribute('data-friday') && index === options.length - 1;
				});
				if (!('showPopover' in services)) services.scrollIntoView({ block: 'center' });
			});
		});
	}
	document.querySelectorAll('.times .cal-pop').forEach(function (item) {
		item.addEventListener('toggle', function () {
			if (item.open) item.querySelector('.cal-menu').scrollIntoView({ block: 'nearest' });
		});
	});
	document.addEventListener('click', function (e) {
		if (e.target.closest('.visit-item[popovertarget]')) return;
		document.querySelectorAll('.cal-pop[open]').forEach(function (d) {
			if (!d.contains(e.target)) d.removeAttribute('open');
		});
	});
	document.addEventListener('keydown', function (e) {
		if (e.key !== 'Escape') return;
		var open = document.querySelector('.times .cal-pop[open]');
		if (open) {
			open.open = false;
			open.querySelector('summary').focus();
		}
	});

	// "Next service" badge, computed in Los Angeles time
	var badge = document.querySelector('[data-next-service]');
	if (badge && window.Intl) {
		var SERVICES = [
			{ day: 0, h: 8, m: 0, name: '주일 1부 예배' },
			{ day: 0, h: 11, m: 0, name: '주일 2부 예배' },
			{ day: 5, h: 20, m: 0, name: '금요 기도회' }
		];
		var LIVE_MINUTES = 60; // Match the one-hour calendar events.
		var DAYS = ['일', '월', '화', '수', '목', '금', '토'];

		var laNow = function () {
			var parts = new Intl.DateTimeFormat('en-US', {
				timeZone: 'America/Los_Angeles', hourCycle: 'h23',
				year: 'numeric', month: 'numeric', day: 'numeric', weekday: 'short',
				hour: 'numeric', minute: 'numeric'
			}).formatToParts(new Date());
			var get = function (t) { return (parts.find(function (p) { return p.type === t; }) || {}).value; };
			var wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
			return { wd: wd, minutes: (+get('hour')) * 60 + (+get('minute')) };
		};

		var render = function () {
			var now = laNow();
			var nowWeekMin = now.wd * 1440 + now.minutes;
			var best = null;
			SERVICES.forEach(function (s) {
				var start = s.day * 1440 + s.h * 60 + s.m;
				var diff = start - nowWeekMin;
				if (diff <= -LIVE_MINUTES) diff += 7 * 1440;
				if (!best || diff < best.diff) best = { s: s, diff: diff };
			});
			var text = badge.querySelector('.text');
			var link = badge.querySelector('a');
			if (best.diff <= 0) {
				text.textContent = '지금 ' + best.s.name + ' 중입니다';
				badge.removeAttribute('title');
				if (link) { link.hidden = false; }
				return;
			}
			if (link) { link.hidden = true; }
			var d = Math.floor(best.diff / 1440);
			var h = Math.floor((best.diff % 1440) / 60);
			var m = best.diff % 60;
			var when = d > 0 ? d + '일' + (h ? ' ' + h + '시간' : '') :
				(h ? h + '시간' + (m ? ' ' + m + '분' : '') : m + '분');
			var hh = best.s.h > 12 ? '오후 ' + (best.s.h - 12) : (best.s.h === 12 ? '오후 12' : '오전 ' + best.s.h);
			text.textContent = best.s.name + ' · ' + when + ' 후';
			badge.title = DAYS[best.s.day] + '요일 ' + hh + '시 (LA 시간)';
		};
		render();
		setInterval(render, 60 * 1000);
		badge.hidden = false;
	}

	// Footer year
	var y = document.querySelector('[data-year]');
	if (y) y.textContent = new Date().getFullYear();
})();
