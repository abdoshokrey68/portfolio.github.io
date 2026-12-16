/* =========================================================
   Abdallah Shokrey — Portfolio · interaction layer
   Vanilla JS, no dependencies.
   ========================================================= */
(() => {
	"use strict";

	const $ = (s, r = document) => r.querySelector(s);
	const $$ = (s, r = document) => [...r.querySelectorAll(s)];
	const root = document.documentElement;
	const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
	const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
	const lerp = (a, b, t) => a + (b - a) * t;
	const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

	/* ---------------- Boot sequence ---------------- */
	function boot() {
		return new Promise((resolve) => {
			const el = $("#boot");
			const done = () => {
				try { sessionStorage.setItem("as-booted", "1"); } catch (e) { /* private mode */ }
				root.classList.add("booted");
				resolve();
			};
			if (!el || root.classList.contains("booted") || reduced) {
				if (el) el.remove();
				return done();
			}

			const lines = [
				"initializing runtime",
				"mounting /projects · 28 entries",
				"linking php · laravel · rabbitmq · redis",
				"calibrating interface",
				"signal locked",
			];
			const linesEl = $("#bootLines");
			const bar = $("#bootBar");
			const pct = $("#bootPct");
			const dur = 1500;
			const start = performance.now();
			let shown = 0;
			let finished = false;

			const finish = () => {
				if (finished) return;
				finished = true;
				el.classList.add("is-done");
				setTimeout(() => el.remove(), 800);
				done();
			};
			el.addEventListener("click", finish);

			const frame = (t) => {
				if (finished) return;
				const p = clamp((t - start) / dur, 0, 1);
				const e = 1 - Math.pow(1 - p, 3);
				bar.style.width = (e * 100).toFixed(1) + "%";
				pct.textContent = String(Math.round(e * 100)).padStart(3, "0") + "%";
				const target = Math.min(lines.length, Math.floor(p * lines.length + 0.6));
				while (shown < target) {
					const row = document.createElement("div");
					row.innerHTML = `<span>&gt; ${lines[shown]}</span><span class="ok">[ ok ]</span>`;
					linesEl.appendChild(row);
					shown++;
				}
				if (p < 1) requestAnimationFrame(frame);
				else setTimeout(finish, 280);
			};
			requestAnimationFrame(frame);
		});
	}

	/* ---------------- Reveal on scroll ---------------- */
	function reveals() {
		const io = new IntersectionObserver(
			(entries) => {
				entries.forEach((en) => {
					if (!en.isIntersecting) return;
					const el = en.target;
					el.classList.add("is-in");
					io.unobserve(el);
					// After the entrance, drop the stagger delay so hover states feel instant.
					setTimeout(() => el.style.setProperty("--d", "0s"), 1300);
					if (el.hasAttribute("data-scramble")) scramble(el);
				});
			},
			{ threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
		);
		$$(".reveal").forEach((el) => io.observe(el));
	}

	/* ---------------- Text scramble ---------------- */
	function scramble(el) {
		if (reduced) return;
		const final = el.dataset.text || el.textContent.trim();
		el.dataset.text = final;
		const pool = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+=/\\_";
		const q = [...final].map((ch, i) => {
			const s = Math.floor(Math.random() * 10) + i * 2;
			return { ch, s, e: s + 10 + Math.floor(Math.random() * 14) };
		});
		let f = 0;
		const tick = () => {
			let out = "";
			let complete = 0;
			for (const c of q) {
				if (f >= c.e) {
					out += c.ch;
					complete++;
				} else if (f >= c.s) {
					out += `<span class="glyph">${pool[(Math.random() * pool.length) | 0]}</span>`;
				} else {
					out += `<span class="glyph-wait">${c.ch}</span>`;
				}
			}
			el.innerHTML = out;
			f++;
			if (complete < q.length) requestAnimationFrame(tick);
			else el.textContent = final;
		};
		tick();
	}

	/* ---------------- Typed role line ---------------- */
	function typed() {
		const el = $("#typed");
		if (!el) return;
		const lines = [
			"building scalable backends with PHP, Laravel & Symfony",
			"designing event-driven systems with RabbitMQ and Redis",
			"turning timed-out pages into sub-3-second responses",
			"shipping products used by thousands of people",
			"self-taught · 4+ years in production",
		];
		if (reduced) {
			el.textContent = lines[0];
			return;
		}
		let li = 0;
		let ci = 0;
		let del = false;
		const step = () => {
			const s = lines[li];
			if (!del) {
				ci++;
				el.textContent = s.slice(0, ci);
				if (ci === s.length) {
					del = true;
					return setTimeout(step, 2400);
				}
				return setTimeout(step, 34 + Math.random() * 40);
			}
			ci -= 2;
			el.textContent = s.slice(0, Math.max(0, ci));
			if (ci <= 0) {
				del = false;
				ci = 0;
				li = (li + 1) % lines.length;
				return setTimeout(step, 350);
			}
			setTimeout(step, 16);
		};
		setTimeout(step, 600);
	}

	/* ---------------- Clock ---------------- */
	function clock() {
		const el = $("#clock");
		if (!el) return;
		let fmt;
		try {
			fmt = new Intl.DateTimeFormat("en-GB", {
				timeZone: "Africa/Cairo",
				hour: "2-digit",
				minute: "2-digit",
				second: "2-digit",
				hour12: false,
			});
		} catch (e) {
			fmt = { format: (d) => d.toTimeString().slice(0, 8) };
		}
		const tick = () => (el.textContent = fmt.format(new Date()));
		tick();
		setInterval(tick, 1000);
	}

	/* ---------------- Terminal ---------------- */
	function terminal() {
		const out = $("#term");
		if (!out) return;
		const P = ["$ ", "t-p"];
		const script = [
			[P, ["whoami", "t-c"]],
			[["abdallah.shokrey", "t-o"]],
			[],
			[P, ["cat profile.json", "t-c"]],
			[["{", "t-o"]],
			[["  \"role\"", "t-k"], [": ", "t-o"], ["\"Software Engineer\"", "t-s"], [",", "t-o"]],
			[["  \"focus\"", "t-k"], [": ", "t-o"], ["[\"backend\", \"apis\", \"event-driven\"]", "t-s"], [",", "t-o"]],
			[["  \"core\"", "t-k"], [": ", "t-o"], ["[\"PHP 8\", \"Laravel\", \"Symfony\"]", "t-s"], [",", "t-o"]],
			[["  \"infra\"", "t-k"], [": ", "t-o"], ["[\"Docker\", \"RabbitMQ\", \"Redis\"]", "t-s"], [",", "t-o"]],
			[["  \"experience_years\"", "t-k"], [": ", "t-o"], ["4", "t-b"], [",", "t-o"]],
			[["  \"based_in\"", "t-k"], [": ", "t-o"], ["\"Cairo, EG\"", "t-s"], [",", "t-o"]],
			[["  \"open_to_work\"", "t-k"], [": ", "t-o"], ["true", "t-b"]],
			[["}", "t-o"]],
			[],
			[P, ["", "t-c"]],
		];

		const caret = document.createElement("i");
		caret.className = "caret";

		if (reduced) {
			script.forEach((line, i) => {
				line.forEach(([txt, cls]) => {
					const s = document.createElement("span");
					s.className = cls;
					s.textContent = txt;
					out.appendChild(s);
				});
				if (i < script.length - 1) out.appendChild(document.createTextNode("\n"));
			});
			out.appendChild(caret);
			return;
		}

		const wait = (ms) => new Promise((r) => setTimeout(r, ms));
		const run = async () => {
			out.appendChild(caret);
			for (let i = 0; i < script.length; i++) {
				const line = script[i];
				const isCmd = line[0] === P;
				for (const [txt, cls] of line) {
					const s = document.createElement("span");
					s.className = cls;
					out.insertBefore(s, caret);
					if (isCmd && cls === "t-c") {
						for (const ch of txt) {
							s.textContent += ch;
							await wait(45 + Math.random() * 55);
						}
					} else {
						s.textContent = txt;
					}
				}
				if (i < script.length - 1) {
					out.insertBefore(document.createTextNode("\n"), caret);
					await wait(isCmd ? 320 : 70);
				}
			}
		};

		const io = new IntersectionObserver(
			(en) => {
				if (en[0].isIntersecting) {
					io.disconnect();
					run();
				}
			},
			{ threshold: 0.35 }
		);
		io.observe(out);
	}

	/* ---------------- Counters ---------------- */
	function counters() {
		const io = new IntersectionObserver(
			(entries) => {
				entries.forEach((en) => {
					if (!en.isIntersecting) return;
					const el = en.target;
					io.unobserve(el);
					const to = +el.dataset.count;
					if (reduced) return (el.textContent = to);
					const t0 = performance.now();
					const dur = 1600;
					const f = (t) => {
						const p = clamp((t - t0) / dur, 0, 1);
						const e = p === 1 ? 1 : 1 - Math.pow(2, -10 * p);
						el.textContent = Math.round(to * e);
						if (p < 1) requestAnimationFrame(f);
					};
					requestAnimationFrame(f);
				});
			},
			{ threshold: 0.6 }
		);
		$$("[data-count]").forEach((el) => io.observe(el));
	}

	/* ---------------- Particle network ---------------- */
	function field() {
		const c = $("#field");
		if (!c || !c.getContext) return;
		const ctx = c.getContext("2d");
		let w = 0, h = 0, pts = [], raf = 0, running = true;
		const mouse = { x: -9999, y: -9999 };
		const LINK = 140;
		const MOUSE = 190;

		const resize = () => {
			const dpr = Math.min(2, window.devicePixelRatio || 1);
			w = window.innerWidth;
			h = window.innerHeight;
			c.width = w * dpr;
			c.height = h * dpr;
			c.style.width = w + "px";
			c.style.height = h + "px";
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			const n = Math.round(clamp((w * h) / 15000, 34, 120));
			pts = Array.from({ length: n }, () => ({
				x: Math.random() * w,
				y: Math.random() * h,
				vx: (Math.random() - 0.5) * 0.28,
				vy: (Math.random() - 0.5) * 0.28,
				r: Math.random() * 1.3 + 0.4,
			}));
		};

		const draw = () => {
			ctx.clearRect(0, 0, w, h);
			for (const p of pts) {
				p.x += p.vx;
				p.y += p.vy;
				if (p.x < -20) p.x = w + 20;
				else if (p.x > w + 20) p.x = -20;
				if (p.y < -20) p.y = h + 20;
				else if (p.y > h + 20) p.y = -20;
			}
			ctx.lineWidth = 0.6;
			for (let i = 0; i < pts.length; i++) {
				const a = pts[i];
				for (let j = i + 1; j < pts.length; j++) {
					const b = pts[j];
					const dx = a.x - b.x;
					const dy = a.y - b.y;
					const d2 = dx * dx + dy * dy;
					if (d2 < LINK * LINK) {
						ctx.strokeStyle = `rgba(110,231,255,${(1 - Math.sqrt(d2) / LINK) * 0.22})`;
						ctx.beginPath();
						ctx.moveTo(a.x, a.y);
						ctx.lineTo(b.x, b.y);
						ctx.stroke();
					}
				}
				const mx = a.x - mouse.x;
				const my = a.y - mouse.y;
				const md = Math.sqrt(mx * mx + my * my);
				if (md < MOUSE) {
					ctx.strokeStyle = `rgba(167,139,250,${(1 - md / MOUSE) * 0.55})`;
					ctx.beginPath();
					ctx.moveTo(a.x, a.y);
					ctx.lineTo(mouse.x, mouse.y);
					ctx.stroke();
					a.x -= mx * 0.004;
					a.y -= my * 0.004;
				}
			}
			ctx.fillStyle = "rgba(210,244,255,0.75)";
			for (const p of pts) {
				ctx.beginPath();
				ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
				ctx.fill();
			}
		};

		const loop = () => {
			if (!running) return;
			draw();
			raf = requestAnimationFrame(loop);
		};

		resize();
		let rt;
		window.addEventListener("resize", () => {
			clearTimeout(rt);
			rt = setTimeout(() => {
				resize();
				if (reduced) draw();
			}, 150);
		});

		if (reduced) return draw();

		if (finePointer) {
			window.addEventListener("pointermove", (e) => {
				mouse.x = e.clientX;
				mouse.y = e.clientY;
			}, { passive: true });
			document.addEventListener("pointerleave", () => (mouse.x = mouse.y = -9999));
		}
		document.addEventListener("visibilitychange", () => {
			running = !document.hidden;
			if (running) loop();
			else cancelAnimationFrame(raf);
		});
		loop();
	}

	/* ---------------- Cursor light + glow + magnetic + tilt ---------------- */
	function pointerFx() {
		if (!finePointer || reduced) return;

		const spot = $("#spot");
		let tx = innerWidth / 2, ty = innerHeight / 2, x = tx, y = ty;
		window.addEventListener("pointermove", (e) => {
			tx = e.clientX;
			ty = e.clientY;
			spot.classList.add("is-on");
		}, { passive: true });
		const follow = () => {
			x = lerp(x, tx, 0.12);
			y = lerp(y, ty, 0.12);
			spot.style.transform = `translate3d(${x}px, ${y}px, 0)`;
			requestAnimationFrame(follow);
		};
		follow();

		$$(".glow").forEach((el) => {
			el.addEventListener("pointermove", (e) => {
				const r = el.getBoundingClientRect();
				el.style.setProperty("--mx", e.clientX - r.left + "px");
				el.style.setProperty("--my", e.clientY - r.top + "px");
			});
		});

		$$(".magnetic").forEach((el) => {
			el.addEventListener("pointermove", (e) => {
				const r = el.getBoundingClientRect();
				const dx = e.clientX - (r.left + r.width / 2);
				const dy = e.clientY - (r.top + r.height / 2);
				el.style.transform = `translate(${dx * 0.22}px, ${dy * 0.3}px)`;
			});
			el.addEventListener("pointerleave", () => (el.style.transform = ""));
		});

		$$(".pcard").forEach((el) => {
			el.addEventListener("pointermove", (e) => {
				const r = el.getBoundingClientRect();
				const px = (e.clientX - r.left) / r.width - 0.5;
				const py = (e.clientY - r.top) / r.height - 0.5;
				const k = el.classList.contains("pcard--xl") ? 3 : 6;
				el.style.setProperty("--ry", (px * k).toFixed(2) + "deg");
				el.style.setProperty("--rx", (-py * k).toFixed(2) + "deg");
			});
			el.addEventListener("pointerleave", () => {
				el.style.setProperty("--rx", "0deg");
				el.style.setProperty("--ry", "0deg");
			});
		});

		const hero = $("#home");
		const portrait = $("#portrait");
		if (hero && portrait) {
			hero.addEventListener("pointermove", (e) => {
				const px = e.clientX / innerWidth - 0.5;
				const py = e.clientY / innerHeight - 0.5;
				portrait.style.setProperty("--ry", (px * 10).toFixed(2) + "deg");
				portrait.style.setProperty("--rx", (-py * 8).toFixed(2) + "deg");
			});
			hero.addEventListener("pointerleave", () => {
				portrait.style.setProperty("--rx", "0deg");
				portrait.style.setProperty("--ry", "0deg");
			});
		}
	}

	/* ---------------- Scroll: nav, progress, active link, timeline ---------------- */
	function scrollFx() {
		const nav = $("#nav");
		const prog = $("#progress");
		const totop = $("#totop");
		const tl = $("#timeline");
		const line = tl && tl.querySelector(".tl__line");
		let ticking = false;

		const update = () => {
			ticking = false;
			const y = window.scrollY;
			const max = document.documentElement.scrollHeight - innerHeight;
			nav.classList.toggle("is-scrolled", y > 24);
			prog.style.setProperty("--p", max > 0 ? (y / max).toFixed(4) : 0);
			totop.classList.toggle("is-on", y > innerHeight * 0.9);
			if (tl && line) {
				const r = tl.getBoundingClientRect();
				line.style.setProperty("--p", clamp((innerHeight * 0.6 - r.top) / r.height, 0, 1).toFixed(4));
			}
		};
		window.addEventListener("scroll", () => {
			if (!ticking) {
				ticking = true;
				requestAnimationFrame(update);
			}
		}, { passive: true });
		update();

		const io = new IntersectionObserver(
			(entries) => entries.forEach((en) => en.isIntersecting && en.target.classList.add("is-in")),
			{ rootMargin: "0px 0px -35% 0px" }
		);
		$$(".tl__item").forEach((el) => io.observe(el));

		const links = $$(".nav__links a");
		const spy = new IntersectionObserver(
			(entries) => {
				entries.forEach((en) => {
					if (!en.isIntersecting) return;
					links.forEach((a) => a.classList.toggle("is-active", a.dataset.nav === en.target.id));
				});
			},
			{ rootMargin: "-45% 0px -50% 0px" }
		);
		$$("main section[id]").forEach((s) => spy.observe(s));
	}

	/* ---------------- Mobile menu ---------------- */
	function menu() {
		const btn = $("#burger");
		const m = $("#menu");
		if (!btn || !m) return;
		const set = (open) => {
			m.classList.toggle("is-open", open);
			m.setAttribute("aria-hidden", String(!open));
			btn.setAttribute("aria-expanded", String(open));
			btn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
			document.body.classList.toggle("is-locked", open);
		};
		btn.addEventListener("click", () => set(!m.classList.contains("is-open")));
		$$("a", m).forEach((a) => a.addEventListener("click", () => set(false)));
		document.addEventListener("keydown", (e) => {
			if (e.key === "Escape" && m.classList.contains("is-open")) set(false);
		});
	}

	/* ---------------- Marquee duplication ---------------- */
	function marquees() {
		$$(".marquee__track").forEach((t) => {
			[...t.children].forEach((n) => {
				const c = n.cloneNode(true);
				c.setAttribute("aria-hidden", "true");
				t.appendChild(c);
			});
		});
	}

	/* ---------------- Toast + copy ---------------- */
	let toastTimer;
	function toast(msg, err = false) {
		const t = $("#toast");
		t.innerHTML = `<i class="fa-solid ${err ? "fa-circle-exclamation" : "fa-circle-check"}"></i><span></span>`;
		t.querySelector("span").textContent = msg;
		t.classList.toggle("is-err", err);
		t.classList.add("is-on");
		clearTimeout(toastTimer);
		toastTimer = setTimeout(() => t.classList.remove("is-on"), 2600);
	}

	async function copy(text) {
		try {
			await navigator.clipboard.writeText(text);
			toast("Copied to clipboard");
		} catch (e) {
			toast("Couldn't copy — " + text, true);
		}
	}

	function copyButtons() {
		$$("[data-copy]").forEach((b) => b.addEventListener("click", () => copy(b.dataset.copy)));
	}

	/* ---------------- Projects: filters + viewer ---------------- */
	const viewerApi = {};

	function projects() {
		const bento = $("#bento");
		if (!bento) return;
		const cards = $$(".pcard", bento);
		const filters = $$(".filter");
		const has = (c, k) => c.dataset.cat.split(" ").includes(k);

		filters.forEach((f) => {
			const k = f.dataset.filter;
			const s = f.querySelector("small");
			if (s) s.textContent = k === "all" ? cards.length : cards.filter((c) => has(c, k)).length;
			f.setAttribute("aria-pressed", String(f.classList.contains("is-active")));
		});

		filters.forEach((f) =>
			f.addEventListener("click", () => {
				const k = f.dataset.filter;
				filters.forEach((x) => {
					x.classList.toggle("is-active", x === f);
					x.setAttribute("aria-pressed", String(x === f));
				});
				bento.classList.toggle("is-filtered", k !== "all");
				let i = 0;
				cards.forEach((c) => {
					const show = k === "all" || has(c, k);
					c.hidden = !show;
					c.classList.remove("is-pop");
					if (show && !reduced) {
						void c.offsetWidth;
						c.style.animationDelay = i++ * 0.04 + "s";
						c.classList.add("is-pop");
					}
				});
			})
		);

		const v = $("#viewer");
		const media = $(".viewer__media", v);
		const img = $("#viewerImg");
		const title = $("#viewerTitle");
		const tag = $("#viewerTag");
		const desc = $("#viewerDesc");
		const links = $("#viewerLinks");
		const count = $("#viewerCount");
		const clean = (s) => s.replace(/\s+/g, " ").trim();
		let list = [];
		let idx = 0;
		let lastFocus = null;

		const fill = (i, animate) => {
			idx = (i + list.length) % list.length;
			const c = list[idx];
			const apply = () => {
				const src = c.querySelector(".pcard__media img");
				img.src = src.currentSrc || src.src;
				img.alt = src.alt;
				title.textContent = clean(c.querySelector(".pcard__title").textContent);
				tag.textContent = clean(c.querySelector(".pcard__tag").textContent);
				desc.textContent = clean(c.querySelector(".pcard__desc").textContent);
				links.innerHTML = "";
				const tpl = c.querySelector("template.pcard__links");
				if (tpl) {
					tpl.content.querySelectorAll("a").forEach((a) => {
						const n = a.cloneNode(true);
						n.target = "_blank";
						n.rel = "noopener";
						links.appendChild(n);
					});
				}
				count.textContent = `${String(idx + 1).padStart(2, "0")} / ${String(list.length).padStart(2, "0")}`;
				media.classList.remove("is-swap");
			};
			if (animate && !reduced) {
				media.classList.add("is-swap");
				setTimeout(apply, 220);
			} else apply();
		};

		const open = (card) => {
			list = cards.filter((c) => !c.hidden);
			lastFocus = document.activeElement;
			fill(Math.max(0, list.indexOf(card)), false);
			v.classList.add("is-open");
			v.setAttribute("aria-hidden", "false");
			document.body.classList.add("is-locked");
			setTimeout(() => $(".vbtn[data-close]", v).focus(), 50);
		};
		const close = () => {
			v.classList.remove("is-open");
			v.setAttribute("aria-hidden", "true");
			document.body.classList.remove("is-locked");
			if (lastFocus) lastFocus.focus({ preventScroll: true });
		};
		viewerApi.open = open;

		cards.forEach((c) => {
			c.setAttribute("aria-label", "Open project: " + clean(c.querySelector(".pcard__title").textContent));
			c.addEventListener("click", () => open(c));
			c.addEventListener("keydown", (e) => {
				if (e.key === "Enter" || e.key === " ") {
					e.preventDefault();
					open(c);
				}
			});
		});
		$$("[data-close]", v).forEach((b) => b.addEventListener("click", close));
		$("[data-prev]", v).addEventListener("click", () => fill(idx - 1, true));
		$("[data-next]", v).addEventListener("click", () => fill(idx + 1, true));
		document.addEventListener("keydown", (e) => {
			if (!v.classList.contains("is-open")) return;
			if (e.key === "Escape") close();
			else if (e.key === "ArrowRight") fill(idx + 1, true);
			else if (e.key === "ArrowLeft") fill(idx - 1, true);
			else if (e.key === "Tab") {
				const f = $$("button, a[href]", v).filter((n) => n.offsetParent !== null);
				if (!f.length) return;
				const first = f[0], last = f[f.length - 1];
				if (e.shiftKey && document.activeElement === first) {
					e.preventDefault();
					last.focus();
				} else if (!e.shiftKey && document.activeElement === last) {
					e.preventDefault();
					first.focus();
				}
			}
		});

		let sx = null;
		media.addEventListener("touchstart", (e) => (sx = e.touches[0].clientX), { passive: true });
		media.addEventListener("touchend", (e) => {
			if (sx === null) return;
			const dx = e.changedTouches[0].clientX - sx;
			if (Math.abs(dx) > 50) fill(idx + (dx < 0 ? 1 : -1), true);
			sx = null;
		});
	}

	/* ---------------- Archive floating preview ---------------- */
	function archivePreview() {
		if (!finePointer) return;
		const p = $("#apreview");
		const im = $("img", p);
		let tx = 0, ty = 0, x = 0, y = 0, on = false, raf = 0;
		const move = () => {
			x = lerp(x, tx, 0.16);
			y = lerp(y, ty, 0.16);
			p.style.transform = `translate3d(${x + 28}px, ${y - 100}px, 0)`;
			if (on || Math.abs(tx - x) > 0.5) raf = requestAnimationFrame(move);
		};
		$$(".arow[data-img]").forEach((row) => {
			row.addEventListener("pointerenter", (e) => {
				im.src = row.dataset.img;
				if (!on) {
					x = tx = e.clientX;
					y = ty = e.clientY;
				}
				on = true;
				p.classList.add("is-on");
				cancelAnimationFrame(raf);
				move();
			});
			row.addEventListener("pointermove", (e) => {
				tx = e.clientX;
				ty = e.clientY;
			});
			row.addEventListener("pointerleave", () => {
				on = false;
				p.classList.remove("is-on");
			});
		});
	}

	/* ---------------- Command palette ---------------- */
	function palette() {
		const pal = $("#palette");
		const input = $("#paletteInput");
		const list = $("#paletteList");
		const ORDER = ["Navigate", "Actions", "Projects"];
		const go = (hash) => () => {
			const t = document.querySelector(hash);
			if (t) t.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
		};
		const ext = (url) => () => window.open(url, "_blank", "noopener");
		const linkOf = (sel) => {
			const a = $(sel);
			return a ? a.href : "#";
		};
		const copyBtn = $("[data-copy]");

		const cmds = [
			{ g: "Navigate", l: "Home", i: "fa-house", run: go("#home") },
			{ g: "Navigate", l: "About", i: "fa-user", run: go("#about") },
			{ g: "Navigate", l: "Services", i: "fa-server", run: go("#services") },
			{ g: "Navigate", l: "Tech stack", i: "fa-layer-group", k: "skills", run: go("#skills") },
			{ g: "Navigate", l: "Experience", i: "fa-timeline", run: go("#experiences") },
			{ g: "Navigate", l: "Work", i: "fa-briefcase", k: "projects portfolio", run: go("#work") },
			{ g: "Navigate", l: "Education", i: "fa-graduation-cap", run: go("#education") },
			{ g: "Navigate", l: "Contact", i: "fa-paper-plane", run: go("#contact") },
			{ g: "Actions", l: "Copy email address", i: "fa-copy", k: "mail", run: () => copyBtn && copy(copyBtn.dataset.copy) },
			{
				g: "Actions", l: "Download CV", i: "fa-file-arrow-down", k: "resume pdf", run: () => {
					const a = document.createElement("a");
					a.href = "./files/Abdallah Shokrey.pdf";
					a.download = "";
					document.body.appendChild(a);
					a.click();
					a.remove();
				},
			},
			{ g: "Actions", l: "Chat on WhatsApp", i: "fa-comment", run: ext(linkOf('.social[aria-label="WhatsApp"]')) },
			{ g: "Actions", l: "Open GitHub", i: "fa-code-branch", run: ext(linkOf('.social[aria-label="GitHub"]')) },
			{ g: "Actions", l: "Open LinkedIn", i: "fa-user-tie", run: ext(linkOf('.social[aria-label="LinkedIn"]')) },
			{ g: "Actions", l: "Hire on Upwork", i: "fa-handshake", k: "freelance", run: ext(linkOf(".social--wide")) },
			{ g: "Actions", l: "Open “My Draw”", i: "fa-pen-nib", run: () => (location.href = "./its_me.html") },
		];
		$$(".pcard").forEach((c) => {
			cmds.push({
				g: "Projects",
				l: c.querySelector(".pcard__title").textContent.trim(),
				i: "fa-cube",
				k: c.querySelector(".pcard__tag").textContent,
				hint: "open",
				run: () => {
					if (c.hidden) $(".filter[data-filter='all']").click();
					if (viewerApi.open) viewerApi.open(c);
				},
			});
		});
		$$("a.arow").forEach((a) => {
			cmds.push({
				g: "Projects",
				l: a.querySelector(".arow__name").textContent.trim(),
				i: "fa-box-archive",
				hint: "visit ↗",
				run: ext(a.href),
			});
		});

		let shown = [];
		let sel = 0;

		const score = (q, s) => {
			if (!q) return 1;
			s = s.toLowerCase();
			if (s.includes(q)) return 3 - s.indexOf(q) / 100;
			let i = 0;
			for (const ch of s) if (ch === q[i]) i++;
			return i === q.length ? 1 : 0;
		};

		const highlight = () => {
			$$(".palette__item", list).forEach((li, i) => {
				li.classList.toggle("is-sel", i === sel);
				li.setAttribute("aria-selected", String(i === sel));
				if (i === sel) li.scrollIntoView({ block: "nearest" });
			});
		};

		const render = () => {
			const q = input.value.trim().toLowerCase();
			shown = cmds
				.map((c) => ({ c, s: score(q, `${c.l} ${c.k || ""} ${c.g}`) }))
				.filter((x) => x.s > 0)
				.sort((a, b) => (q ? b.s - a.s : ORDER.indexOf(a.c.g) - ORDER.indexOf(b.c.g)))
				.map((x) => x.c);
			sel = Math.min(sel, Math.max(0, shown.length - 1));
			list.innerHTML = "";
			if (!shown.length) {
				list.innerHTML = `<li class="palette__empty">No results. Try “work”, “cv” or a project name.</li>`;
				return;
			}
			let lastG = "";
			shown.forEach((c, i) => {
				if (!q && c.g !== lastG) {
					const h = document.createElement("li");
					h.className = "palette__grp";
					h.textContent = c.g;
					h.setAttribute("role", "presentation");
					list.appendChild(h);
					lastG = c.g;
				}
				const li = document.createElement("li");
				li.className = "palette__item" + (i === sel ? " is-sel" : "");
				li.setAttribute("role", "option");
				li.setAttribute("aria-selected", String(i === sel));
				const hint = c.hint || (q ? c.g.toLowerCase() : "");
				li.innerHTML = `<i class="fa-solid ${c.i}"></i><span></span>${hint ? `<small>${hint}</small>` : ""}`;
				li.querySelector("span").textContent = c.l;
				li.addEventListener("pointermove", () => {
					if (sel !== i) {
						sel = i;
						highlight();
					}
				});
				li.addEventListener("click", () => exec(i));
				list.appendChild(li);
			});
		};

		const isOpen = () => pal.classList.contains("is-open");
		let lastFocus = null;
		const open = () => {
			lastFocus = document.activeElement;
			pal.classList.add("is-open");
			pal.setAttribute("aria-hidden", "false");
			input.value = "";
			sel = 0;
			render();
			setTimeout(() => input.focus(), 30);
		};
		const close = (restore = true) => {
			pal.classList.remove("is-open");
			pal.setAttribute("aria-hidden", "true");
			input.blur();
			if (restore && lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
		};
		const exec = (i) => {
			const c = shown[i];
			if (!c) return;
			close(false);
			setTimeout(c.run, 60);
		};

		input.addEventListener("input", () => {
			sel = 0;
			render();
		});
		input.addEventListener("keydown", (e) => {
			if (!shown.length) return;
			if (e.key === "ArrowDown") {
				e.preventDefault();
				sel = (sel + 1) % shown.length;
				highlight();
			} else if (e.key === "ArrowUp") {
				e.preventDefault();
				sel = (sel - 1 + shown.length) % shown.length;
				highlight();
			} else if (e.key === "Enter") {
				e.preventDefault();
				exec(sel);
			}
		});
		$$("[data-close]", pal).forEach((b) => b.addEventListener("click", () => close()));
		$$("[data-open-palette]").forEach((b) => b.addEventListener("click", open));

		if (/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)) {
			$$("kbd").forEach((k) => (k.textContent = k.textContent.replace("Ctrl", "⌘")));
			$$(".palette__foot span").forEach((s) => (s.textContent = s.textContent.replace("Ctrl", "⌘")));
		}

		document.addEventListener("keydown", (e) => {
			const a = document.activeElement;
			const typing = a && /INPUT|TEXTAREA|SELECT/.test(a.tagName) && a !== input;
			if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
				e.preventDefault();
				isOpen() ? close() : open();
			} else if (e.key === "/" && !typing && !isOpen() && !$("#viewer").classList.contains("is-open")) {
				e.preventDefault();
				open();
			} else if (e.key === "Escape" && isOpen()) {
				close();
			}
		});
	}

	/* ---------------- Contact form ---------------- */
	function form() {
		const f = $("#contactForm");
		if (!f || !window.fetch) return;
		const btn = $("#sendBtn");
		const label = $(".btn__label", btn);
		f.addEventListener("submit", async (e) => {
			e.preventDefault();
			btn.classList.add("is-loading");
			label.textContent = "Transmitting…";
			try {
				const res = await fetch(f.action, {
					method: "POST",
					headers: { "Content-Type": "application/json", Accept: "application/json" },
					body: JSON.stringify(Object.fromEntries(new FormData(f))),
				});
				const data = await res.json().catch(() => ({}));
				if (!res.ok || data.success === false) throw new Error(data.message || "Request failed");
				f.reset();
				toast("Message sent — I'll get back to you soon.");
			} catch (err) {
				toast("Couldn't send. Please reach out by email instead.", true);
			} finally {
				btn.classList.remove("is-loading");
				label.textContent = "Send message";
			}
		});
	}

	/* ---------------- Init ---------------- */
	document.addEventListener("DOMContentLoaded", () => {
		const y = $("#year");
		if (y) y.textContent = new Date().getFullYear();

		marquees();
		field();
		clock();
		menu();
		scrollFx();
		pointerFx();
		counters();
		terminal();
		copyButtons();
		projects();
		archivePreview();
		palette();
		form();

		boot().then(() => {
			reveals();
			typed();
		});
	});
})();
