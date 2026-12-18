// 성일교회 — small, dependency-free interactions
(function () {
	'use strict';
	document.documentElement.classList.add('js');

	// Mobile menu
	var btn = document.querySelector('.menu-btn');
	var nav = document.getElementById('nav');
	if (btn && nav) {
		btn.addEventListener('click', function () {
			var open = nav.classList.toggle('is-open');
			btn.setAttribute('aria-expanded', open ? 'true' : 'false');
			btn.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
		});
		nav.addEventListener('click', function (e) {
			if (e.target.closest('a')) {
				nav.classList.remove('is-open');
				btn.setAttribute('aria-expanded', 'false');
			}
		});
		document.addEventListener('keydown', function (e) {
			if (e.key === 'Escape' && nav.classList.contains('is-open')) {
				nav.classList.remove('is-open');
				btn.setAttribute('aria-expanded', 'false');
				btn.focus();
			}
		});
	}

	// Header shadow once the page scrolls
	var header = document.querySelector('.site-header');
	if (header) {
		var onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 8); };
		window.addEventListener('scroll', onScroll, { passive: true });
		onScroll();
	}

	// Reveal sections as they scroll into view
	var items = document.querySelectorAll('.reveal');
	if ('IntersectionObserver' in window) {
		var io = new IntersectionObserver(function (entries) {
			entries.forEach(function (entry) {
				if (entry.isIntersecting) {
					entry.target.classList.add('is-in');
					io.unobserve(entry.target);
				}
			});
		}, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
		items.forEach(function (el) { io.observe(el); });
	} else {
		items.forEach(function (el) { el.classList.add('is-in'); });
	}

	// Close an open calendar menu when tapping elsewhere
	document.addEventListener('click', function (e) {
		document.querySelectorAll('.cal-pop[open]').forEach(function (d) {
			if (!d.contains(e.target)) d.removeAttribute('open');
		});
	});

	// "Next service" badge, computed in Los Angeles time
	var badge = document.querySelector('[data-next-service]');
	if (badge && window.Intl) {
		var SERVICES = [
			{ day: 0, h: 8, m: 0, name: '주일 1부 예배' },
			{ day: 0, h: 11, m: 0, name: '주일 2부 예배' },
			{ day: 5, h: 20, m: 0, name: '금요 기도회' }
		];
		var LIVE_MINUTES = 75;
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
				if (link) { link.hidden = false; }
				return;
			}
			if (link) { link.hidden = true; }
			var d = Math.floor(best.diff / 1440);
			var h = Math.floor((best.diff % 1440) / 60);
			var m = best.diff % 60;
			var when = d > 0 ? d + '일 ' + h + '시간 후' : (h > 0 ? h + '시간 후' : m + '분 후');
			var hh = best.s.h > 12 ? '오후 ' + (best.s.h - 12) : (best.s.h === 12 ? '오후 12' : '오전 ' + best.s.h);
			text.textContent = '다음 예배 · ' + best.s.name + ' · ' + when;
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
