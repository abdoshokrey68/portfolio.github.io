/* =========================================================
   Abdallah Shokrey — Portfolio · simulation layer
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
	const pad = (n, l = 2) => String(Math.floor(n)).padStart(l, "0");
	const mmss = (s) => `${pad(s / 60)}:${pad(s % 60)}`;
	const bus = new EventTarget();
	let gateDone = false;

	/* ---------------- Theme tokens for canvases ---------------- */
	const T = {};
	const hexToRgb = (h) => {
		h = h.replace("#", "");
		if (h.length === 3) h = [...h].map((c) => c + c).join("");
		const n = parseInt(h, 16);
		return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
	};
	const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
	function readTheme() {
		const cs = getComputedStyle(root);
		const v = (k) => cs.getPropertyValue(k).trim();
		const trip = (k) => v(k).split(",").map(Number);
		T.light = root.getAttribute("data-theme") === "light";
		T.c1 = trip("--c1-rgb");
		T.c2 = trip("--c2-rgb");
		T.c3 = trip("--c3-rgb");
		T.particle = trip("--particle");
		T.amber = hexToRgb(v("--amber"));
		T.red = hexToRgb(v("--red"));
		T.text = hexToRgb(v("--text"));
		T.muted = hexToRgb(v("--muted"));
		T.bg2 = hexToRgb(v("--bg-2"));
		T.ink = T.light ? [12, 18, 38] : [255, 255, 255];
	}

	/* ---------------- Theme switch (circular reveal) ---------------- */
	function theme() {
		const btn = $("#themeBtn");
		const meta = $("#themeColor");
		const sync = () => {
			const light = root.getAttribute("data-theme") === "light";
			if (meta) meta.content = light ? "#f3f4f8" : "#05060a";
			if (btn) btn.setAttribute("aria-label", light ? "Switch to dark mode" : "Switch to light mode");
			readTheme();
			bus.dispatchEvent(new Event("theme"));
		};
		const apply = (t) => {
			root.setAttribute("data-theme", t);
			try { localStorage.setItem("as-theme", t); } catch (e) { /* ignore */ }
			sync();
		};
		const toggle = (x, y) => {
			const next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
			if (!document.startViewTransition || reduced) return apply(next);
			const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
			const vt = document.startViewTransition(() => apply(next));
			vt.ready.then(() => {
				root.animate(
					{ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
					{ duration: 750, easing: "cubic-bezier(.2,.8,.2,1)", pseudoElement: "::view-transition-new(root)" }
				);
			}).catch(() => { });
		};
		if (btn) {
			btn.addEventListener("click", () => {
				const r = btn.getBoundingClientRect();
				toggle(r.left + r.width / 2, r.top + r.height / 2);
			});
		}
		matchMedia("(prefers-color-scheme: light)").addEventListener("change", (e) => {
			let saved = null;
			try { saved = localStorage.getItem("as-theme"); } catch (er) { /* ignore */ }
			if (!saved) apply(e.matches ? "light" : "dark");
		});
		sync();
		return { toggle: () => toggle(innerWidth - 60, 40) };
	}

	/* ---------------- 3D space engine (gate + background) ---------------- */
	function createSpace(canvas, opt) {
		const ctx = canvas.getContext("2d");
		const NEAR = 0.15;
		const FAR = 5;
		const S = { speed: opt.speed, boost: 0, ox: 0, oy: 0, tox: 0, toy: 0, running: false, raf: 0 };
		let w = 0, h = 0, f = 0, pts = [];

		const spawn = (p, z) => {
			p.x = (Math.random() - 0.5) * 6;
			p.y = (Math.random() - 0.5) * 4;
			p.z = z === undefined ? NEAR + Math.random() * (FAR - NEAR) : z;
			return p;
		};
		const resize = () => {
			const dpr = Math.min(2, window.devicePixelRatio || 1);
			w = canvas.clientWidth || innerWidth;
			h = canvas.clientHeight || innerHeight;
			canvas.width = w * dpr;
			canvas.height = h * dpr;
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			f = Math.max(w, h) * 0.32;
			const n = opt.count(w, h);
			if (pts.length > n) pts.length = n;
			while (pts.length < n) pts.push(spawn({}));
		};

		const draw = () => {
			const v = S.speed + S.boost;
			S.boost *= 0.92;
			S.ox += (S.tox - S.ox) * 0.05;
			S.oy += (S.toy - S.oy) * 0.05;
			const col = opt.colors();
			ctx.clearRect(0, 0, w, h);
			const near = [];
			const streak = Math.abs(v) > 0.012;
			ctx.lineCap = "round";
			for (const p of pts) {
				p.z -= v;
				if (p.z < NEAR) spawn(p, FAR);
				else if (p.z > FAR) spawn(p, NEAR + 0.02);
				const sx = w / 2 + ((p.x - S.ox) / p.z) * f;
				const sy = h / 2 + ((p.y - S.oy) / p.z) * f;
				if (sx < -60 || sx > w + 60 || sy < -60 || sy > h + 60) continue;
				const d = 1 - (p.z - NEAR) / (FAR - NEAR);
				const a = (d * d * 0.85 + 0.06) * col.alpha;
				if (streak) {
					const pz = p.z + v * opt.streak;
					const px = w / 2 + ((p.x - S.ox) / pz) * f;
					const py = h / 2 + ((p.y - S.oy) / pz) * f;
					ctx.strokeStyle = rgba(d > 0.6 ? col.hot : col.dot, a);
					ctx.lineWidth = 0.4 + d * 1.8;
					ctx.beginPath();
					ctx.moveTo(px, py);
					ctx.lineTo(sx, sy);
					ctx.stroke();
				} else {
					ctx.fillStyle = rgba(col.dot, a);
					ctx.beginPath();
					ctx.arc(sx, sy, 0.3 + d * 1.7, 0, 6.283);
					ctx.fill();
				}
				if (opt.links && d > 0.4) near.push(sx, sy, d);
			}
			if (opt.links) {
				const L = 125;
				ctx.lineWidth = 0.6;
				for (let i = 0; i < near.length; i += 3) {
					for (let j = i + 3; j < near.length; j += 3) {
						const dx = near[i] - near[j];
						const dy = near[i + 1] - near[j + 1];
						const d2 = dx * dx + dy * dy;
						if (d2 < L * L) {
							const al = (1 - Math.sqrt(d2) / L) * Math.min(near[i + 2], near[j + 2]) * 0.4 * col.alpha;
							ctx.strokeStyle = rgba(col.line, al);
							ctx.beginPath();
							ctx.moveTo(near[i], near[i + 1]);
							ctx.lineTo(near[j], near[j + 1]);
							ctx.stroke();
						}
					}
				}
			}
		};

		const loop = () => {
			if (!S.running) return;
			draw();
			S.raf = requestAnimationFrame(loop);
		};

		resize();
		let rt;
		const onResize = () => {
			clearTimeout(rt);
			rt = setTimeout(() => {
				resize();
				if (!S.running) draw();
			}, 120);
		};
		window.addEventListener("resize", onResize);

		return {
			S,
			start() {
				if (S.running) return;
				S.running = true;
				loop();
			},
			stop() {
				S.running = false;
				cancelAnimationFrame(S.raf);
			},
			destroy() {
				this.stop();
				window.removeEventListener("resize", onResize);
			},
			draw,
			look(x, y) {
				S.tox = x;
				S.toy = y;
			},
			push(v) {
				S.boost = clamp(S.boost + v, -0.09, 0.09);
			},
			velocity: () => S.speed + S.boost,
		};
	}

	/* ---------------- Simulation gate ---------------- */
	function gate() {
		return new Promise((resolve) => {
			const g = $("#gate");
			const finish = () => {
				gateDone = true;
				try { sessionStorage.setItem("as-booted", "1"); } catch (e) { /* ignore */ }
				resolve();
			};
			if (!g || root.classList.contains("booted") || reduced) {
				if (g) g.remove();
				return finish();
			}
			document.body.classList.add("is-locked");

			const space = createSpace($("#gateSpace"), {
				count: (w, h) => Math.round(clamp((w * h) / 2600, 260, 700)),
				speed: 0.012,
				streak: 9,
				links: false,
				colors: () => ({ dot: [200, 240, 255], hot: [110, 231, 255], line: [110, 231, 255], alpha: 1 }),
			});
			space.start();
			const onMove = (e) => space.look((e.clientX / innerWidth - 0.5) * 1.4, (e.clientY / innerHeight - 0.5) * 0.9);
			window.addEventListener("pointermove", onMove);

			// Boot lines
			const lines = [
				"initializing physics engine",
				"loading sectors · 08",
				"mounting /projects · 28 entries",
				"linking php · laravel · rabbitmq · redis",
				"calibrating optics",
			];
			const box = $("#gateLines");
			lines.forEach((l, i) =>
				setTimeout(() => {
					const row = document.createElement("div");
					row.innerHTML = `<span>&gt; ${l}</span><span class="ok">[ ok ]</span>`;
					box.appendChild(row);
				}, 150 + i * 170)
			);

			// Mission clock
			const t0 = performance.now();
			const clockEl = $("#gateClock");
			const clockT = setInterval(() => (clockEl.textContent = "T+" + mmss((performance.now() - t0) / 1000)), 250);

			// Countdown to auto-launch
			const AUTO = 6000;
			const ring = $("#gateRing");
			const countEl = $("#gateCount");
			let readyAt = 0;
			let entering = false;
			setTimeout(() => {
				g.classList.add("is-ready");
				readyAt = performance.now();
				const tick = (t) => {
					if (entering) return;
					const p = clamp((t - readyAt) / AUTO, 0, 1);
					ring.style.strokeDashoffset = String(125.66 * (1 - p));
					countEl.textContent = Math.ceil((AUTO - (t - readyAt)) / 1000);
					if (p >= 1) return enter();
					requestAnimationFrame(tick);
				};
				requestAnimationFrame(tick);
				setTimeout(() => $("#gateBtn").focus({ preventScroll: true }), 50);
			}, 1100);

			const cleanup = () => {
				clearInterval(clockT);
				window.removeEventListener("pointermove", onMove);
				document.removeEventListener("keydown", onKey);
				document.body.classList.remove("is-locked");
			};

			const reveal = () => {
				root.classList.add("materialize");
				g.classList.add("is-done");
				cleanup();
				finish();
				setTimeout(() => {
					space.destroy();
					g.remove();
				}, 900);
				setTimeout(() => root.classList.remove("materialize"), 1700);
			};

			function enter() {
				if (entering) return;
				entering = true;
				g.classList.add("is-warp");
				const from = space.S.speed;
				const ts = performance.now();
				const ramp = (t) => {
					const p = clamp((t - ts) / 1100, 0, 1);
					space.S.speed = from + (0.32 - from) * p * p * p;
					if (p < 1) requestAnimationFrame(ramp);
				};
				requestAnimationFrame(ramp);
				setTimeout(() => g.classList.add("is-flash"), 850);
				setTimeout(reveal, 1150);
			}

			function skip() {
				if (entering) return;
				entering = true;
				reveal();
			}

			function onKey(e) {
				if (e.key === "Enter" && document.activeElement !== $("#gateSkip")) {
					e.preventDefault();
					enter();
				} else if (e.key === "Escape") skip();
			}
			document.addEventListener("keydown", onKey);
			$("#gateBtn").addEventListener("click", enter);
			$("#gateSkip").addEventListener("click", skip);
		});
	}

	/* ---------------- Background space ---------------- */
	function background() {
		const c = $("#field");
		if (!c || !c.getContext) return null;
		const sp = createSpace(c, {
			count: (w, h) => Math.round(clamp((w * h) / 10500, 60, 170)),
			speed: 0.0032,
			streak: 7,
			links: true,
			colors: () => ({ dot: T.particle, hot: T.c1, line: T.c1, alpha: T.light ? 0.75 : 1 }),
		});
		if (reduced) {
			sp.draw();
			bus.addEventListener("theme", () => sp.draw());
			return sp;
		}
		let lastY = scrollY;
		window.addEventListener("scroll", () => {
			const dy = scrollY - lastY;
			lastY = scrollY;
			sp.push(dy * 0.00018);
		}, { passive: true });
		if (finePointer) {
			window.addEventListener("pointermove", (e) => sp.look((e.clientX / innerWidth - 0.5) * 1.1, (e.clientY / innerHeight - 0.5) * 0.7), { passive: true });
		}
		document.addEventListener("visibilitychange", () => (document.hidden ? sp.stop() : sp.start()));
		sp.start();
		return sp;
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
		let li = 0, ci = 0, del = false;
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
			fmt = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Cairo", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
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
					} else s.textContent = txt;
				}
				if (i < script.length - 1) {
					out.insertBefore(document.createTextNode("\n"), caret);
					await wait(isCmd ? 320 : 70);
				}
			}
		};
		const io = new IntersectionObserver((en) => {
			if (en[0].isIntersecting) {
				io.disconnect();
				run();
			}
		}, { threshold: 0.35 });
		io.observe(out);
	}

	/* ---------------- Counters ---------------- */
	function counters() {
		const io = new IntersectionObserver((entries) => {
			entries.forEach((en) => {
				if (!en.isIntersecting) return;
				const el = en.target;
				io.unobserve(el);
				const to = +el.dataset.count;
				if (reduced) return (el.textContent = to);
				const t0 = performance.now();
				const f = (t) => {
					const p = clamp((t - t0) / 1600, 0, 1);
					el.textContent = Math.round(to * (p === 1 ? 1 : 1 - Math.pow(2, -10 * p)));
					if (p < 1) requestAnimationFrame(f);
				};
				requestAnimationFrame(f);
			});
		}, { threshold: 0.6 });
		$$("[data-count]").forEach((el) => io.observe(el));
	}

	/* ---------------- Pointer effects ---------------- */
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
				el.style.transform = `translate(${(e.clientX - (r.left + r.width / 2)) * 0.22}px, ${(e.clientY - (r.top + r.height / 2)) * 0.3}px)`;
			});
			el.addEventListener("pointerleave", () => (el.style.transform = ""));
		});

		$$(".pcard").forEach((el) => {
			el.addEventListener("pointermove", (e) => {
				const r = el.getBoundingClientRect();
				const k = el.classList.contains("pcard--xl") ? 3 : 6;
				el.style.setProperty("--ry", (((e.clientX - r.left) / r.width - 0.5) * k).toFixed(2) + "deg");
				el.style.setProperty("--rx", (-((e.clientY - r.top) / r.height - 0.5) * k).toFixed(2) + "deg");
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
				portrait.style.setProperty("--ry", ((e.clientX / innerWidth - 0.5) * 10).toFixed(2) + "deg");
				portrait.style.setProperty("--rx", (-(e.clientY / innerHeight - 0.5) * 8).toFixed(2) + "deg");
			});
			hero.addEventListener("pointerleave", () => {
				portrait.style.setProperty("--rx", "0deg");
				portrait.style.setProperty("--ry", "0deg");
			});
		}
	}

	/* ---------------- Scroll, nav, cockpit HUD, sectors ---------------- */
	const SECTORS = [
		["home", "Home"], ["about", "About"], ["services", "Services"], ["skills", "Stack"], ["lab", "Live lab"],
		["experiences", "Experience"], ["work", "Work"], ["education", "Education"], ["contact", "Contact"],
	];

	function scrollFx(space) {
		const nav = $("#nav");
		const prog = $("#progress");
		const totop = $("#totop");
		const tl = $("#timeline");
		const line = tl && tl.querySelector(".tl__line");
		const depth = $("#hudDepth");
		const vel = $("#hudVel");
		let ticking = false;

		const update = () => {
			ticking = false;
			const y = window.scrollY;
			const max = document.documentElement.scrollHeight - innerHeight;
			const p = max > 0 ? y / max : 0;
			nav.classList.toggle("is-scrolled", y > 24);
			prog.style.setProperty("--p", p.toFixed(4));
			totop.classList.toggle("is-on", y > innerHeight * 0.9);
			depth.textContent = pad(p * 100, 3) + "%";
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

		// Timeline nodes
		const io = new IntersectionObserver(
			(entries) => entries.forEach((en) => en.isIntersecting && en.target.classList.add("is-in")),
			{ rootMargin: "0px 0px -35% 0px" }
		);
		$$(".tl__item").forEach((el) => io.observe(el));

		// HUD: pointer coordinates, FPS, velocity
		const hx = $("#hudX"), hy = $("#hudY"), fpsEl = $("#hudFps");
		window.addEventListener("pointermove", (e) => {
			hx.textContent = pad(e.clientX, 4);
			hy.textContent = pad(e.clientY, 4);
		}, { passive: true });
		let frames = 0, last = performance.now();
		const fpsLoop = (t) => {
			frames++;
			if (t - last >= 500) {
				fpsEl.textContent = Math.round((frames * 1000) / (t - last));
				if (space) vel.textContent = (Math.abs(space.velocity()) * 100).toFixed(2) + "c";
				frames = 0;
				last = t;
			}
			requestAnimationFrame(fpsLoop);
		};
		if (!reduced) requestAnimationFrame(fpsLoop);

		// Section rail
		const rail = $("#rail");
		SECTORS.forEach(([id, name], i) => {
			const a = document.createElement("a");
			a.href = "#" + id;
			a.dataset.sector = id;
			a.textContent = `${pad(i)} ${name}`;
			a.setAttribute("tabindex", "-1");
			rail.appendChild(a);
		});

		// Sector spy → nav, rail, HUD, entry flash
		const links = $$(".nav__links a");
		const railLinks = $$("a", rail);
		const hudSector = $("#hudSector");
		const sector = $("#sector");
		const sectorName = $("#sectorName");
		const sweep = $("#sweep");
		const seen = new Set(["home"]);
		let hideT;
		const spy = new IntersectionObserver((entries) => {
			entries.forEach((en) => {
				if (!en.isIntersecting) return;
				const id = en.target.id;
				const i = SECTORS.findIndex((s) => s[0] === id);
				if (i < 0) return;
				links.forEach((a) => a.classList.toggle("is-active", a.dataset.nav === id));
				railLinks.forEach((a) => a.classList.toggle("is-active", a.dataset.sector === id));
				hudSector.textContent = `${pad(i)} · ${SECTORS[i][1]}`;
				if (!seen.has(id) && gateDone && !reduced) {
					seen.add(id);
					sectorName.textContent = `${pad(i)} — ${SECTORS[i][1]}`;
					sector.classList.add("is-on");
					sweep.classList.remove("is-run");
					void sweep.offsetWidth;
					sweep.classList.add("is-run");
					clearTimeout(hideT);
					hideT = setTimeout(() => sector.classList.remove("is-on"), 1800);
				}
			});
		}, { rootMargin: "-45% 0px -50% 0px" });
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

	/* =========================================================
	   LIVE LAB — event-driven architecture simulator
	   Illustrative queueing model; not production data.
	   ========================================================= */
	const simApi = {};

	function sim() {
		const stage = $("#simStage");
		const cv = $("#simCanvas");
		if (!stage || !cv) return;
		const ctx = cv.getContext("2d");

		const POD_CAP = 300;     // req/s one Laravel pod can serve
		const DB_CAP = 520;      // reads/s before MySQL saturates
		const WORKER_RATE = 45;  // jobs/s per queue worker
		const WRITE = 0.25;      // share of requests that enqueue a job
		const MAX_PODS = 10;
		const MAX_WORKERS = 12;

		const S = {};
		const reset = () => {
			Object.assign(S, {
				t: 0, target: +$("#simRps").value, rps: +$("#simRps").value, spike: 0,
				pods: 2, workers: 3, cache: $("#simCache").checked, auto: $("#simAuto").checked,
				hit: $("#simCache").checked ? 0.86 : 0, queue: 0, lat: 40, err: 0, thr: 0,
				apiUtil: 0, dbLoad: 0, wUtil: 0, consumed: 0, lastScale: 0, status: "ok",
			});
			packets.length = 0;
			kills.length = 0;
			born.pods = [];
			born.workers = [];
			hist.lat.length = 0;
			hist.queue.length = 0;
		};
		const packets = [];
		const kills = [];
		const born = { pods: [], workers: [] };
		const hist = { lat: [], queue: [] };
		let paused = false;
		let visible = false;
		let interacted = false;
		let demoDone = false;

		/* ----- log ----- */
		const logEl = $("#simLog");
		const log = (msg, lv = "") => {
			const li = document.createElement("li");
			li.innerHTML = `<time>T+${mmss(S.t)}</time><span class="${lv ? "lv-" + lv : ""}"></span>`;
			li.querySelector("span").textContent = msg;
			logEl.prepend(li);
			while (logEl.children.length > 5) logEl.lastChild.remove();
		};

		/* ----- model ----- */
		const step = (dt) => {
			S.t += dt;
			const spikeMul = S.spike > 0 ? 3.2 : 1;
			S.spike = Math.max(0, S.spike - dt);
			const noise = 1 + Math.sin(S.t * 0.8) * 0.05 + (Math.random() - 0.5) * 0.06;
			S.rps = lerp(S.rps, S.target * spikeMul * noise, 1 - Math.exp(-dt * 2.5));

			// cache warms slowly, drops instantly
			S.hit = S.cache ? lerp(S.hit, 0.86, dt * 0.35) : lerp(S.hit, 0, dt * 5);

			const cap = S.pods * POD_CAP;
			S.apiUtil = S.rps / cap;
			const served = Math.min(S.rps, cap);
			const reads = served * (1 - WRITE);
			const misses = reads * (1 - S.hit);
			const jobsIn = served * WRITE;
			const wCap = S.workers * WORKER_RATE;
			S.queue = Math.max(0, S.queue + (jobsIn - wCap) * dt);
			S.consumed = S.queue > 0 ? wCap : Math.min(wCap, jobsIn);
			S.wUtil = wCap ? S.consumed / wCap : 1;
			S.dbLoad = (misses + S.consumed * 0.35) / DB_CAP;

			const rho = Math.min(S.dbLoad, 0.97);
			const dbLat = 16 + 14 / (1 - rho);
			const apiQ = 4 / (1 - Math.min(S.apiUtil, 0.97));
			let p95 = (S.hit * 3 + (1 - S.hit) * dbLat + apiQ) * 2.2;
			let errFrac = S.rps > cap ? (S.rps - cap) / S.rps : 0.0008;
			if (S.dbLoad > 1) {
				errFrac += ((S.dbLoad - 1) / S.dbLoad) * 0.45;
				p95 += 900 * (S.dbLoad - 1);
			}
			if (S.apiUtil > 1) p95 += 700 * (S.apiUtil - 1);
			p95 = Math.min(p95, 5000);
			S.lat = lerp(S.lat, p95, 1 - Math.exp(-dt * 3));
			S.err = lerp(S.err, Math.min(errFrac, 0.95) * 100, 1 - Math.exp(-dt * 3));
			S.thr = served * (1 - Math.min(0.95, Math.max(0, errFrac - (S.rps > cap ? (S.rps - cap) / S.rps : 0))));

			// autoscaler
			if (S.auto && S.t - S.lastScale > 2.2) {
				if (S.apiUtil > 0.78 && S.pods < MAX_PODS) {
					S.pods++;
					born.pods[S.pods - 1] = S.t;
					S.lastScale = S.t;
					log(`autoscaler: api pods ${S.pods - 1} → ${S.pods} (cpu ${Math.round(Math.min(S.apiUtil, 2) * 100)}%)`, "up");
				} else if (S.queue > 250 && S.workers < MAX_WORKERS) {
					S.workers++;
					born.workers[S.workers - 1] = S.t;
					S.lastScale = S.t;
					log(`autoscaler: workers ${S.workers - 1} → ${S.workers} (queue ${Math.round(S.queue)})`, "up");
				} else if (S.apiUtil < 0.32 && S.pods > 2) {
					S.pods--;
					S.lastScale = S.t;
					log(`autoscaler: api pods ${S.pods + 1} → ${S.pods} (idle)`);
				} else if (S.queue < 1 && S.wUtil < 0.4 && S.workers > 2) {
					S.workers--;
					S.lastScale = S.t;
					log(`autoscaler: workers ${S.workers + 1} → ${S.workers} (queue drained)`);
				}
			}

			// status
			const st = S.err > 5 || S.lat > 1200 ? "crit" : S.err > 1 || S.lat > 350 || S.queue > 1500 ? "warn" : "ok";
			if (st !== S.status) {
				const label = { ok: "System nominal", warn: "Degraded", crit: "Critical" }[st];
				log(`status → ${label.toUpperCase()} · p95 ${Math.round(S.lat)}ms · errors ${S.err.toFixed(1)}%`, st === "ok" ? "ok" : st);
				S.status = st;
				statusEl.className = "sim__status is-" + st;
				statusEl.querySelector("span").textContent = label;
			}
		};

		/* ----- layout ----- */
		let W = 0, H = 0, vertical = false;
		const N = {};
		const layout = () => {
			const dpr = Math.min(2, window.devicePixelRatio || 1);
			W = stage.clientWidth;
			H = stage.clientHeight;
			cv.width = W * dpr;
			cv.height = H * dpr;
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			vertical = W < 640;
			const at = (x, y) => ({ x: x * W, y: y * H });
			if (!vertical) {
				Object.assign(N, {
					clients: at(0.075, 0.46), lb: at(0.235, 0.46), pods: at(0.43, 0.46),
					redis: at(0.65, 0.15), db: at(0.885, 0.36), mq: at(0.65, 0.76), workers: at(0.885, 0.76),
				});
			} else {
				Object.assign(N, {
					clients: at(0.5, 0.055), lb: at(0.5, 0.17), pods: at(0.5, 0.33),
					redis: at(0.22, 0.52), mq: at(0.74, 0.52), db: at(0.2, 0.8), workers: at(0.66, 0.8),
				});
			}
			N.bw = clamp(W * 0.13, 84, 124);
			N.bh = 42;
			N.tw = vertical ? 50 : 60;
			N.th = 22;
		};

		// tiles for pods / workers
		const tiles = (c, n, perLine, rowWise) => {
			const out = [];
			const lines = Math.max(1, Math.ceil(n / perLine));
			const g = 6;
			for (let i = 0; i < n; i++) {
				const line = Math.floor(i / perLine);
				const k = i % perLine;
				const cnt = Math.min(perLine, n - line * perLine);
				if (rowWise) {
					out.push({ x: c.x + (k - (cnt - 1) / 2) * (N.tw + g), y: c.y + (line - (lines - 1) / 2) * (N.th + g) });
				} else {
					out.push({ x: c.x + (line - (lines - 1) / 2) * (N.tw + g), y: c.y + (k - (cnt - 1) / 2) * (N.th + g) });
				}
			}
			return out;
		};
		const podTiles = () => tiles(N.pods, S.pods, vertical ? 5 : 5, vertical);
		const workerTiles = () => tiles(N.workers, S.workers, vertical ? 3 : 4, vertical);

		/* ----- packets ----- */
		let spawnAcc = 0;
		let jobAcc = 0;
		const spawn = (dt) => {
			const rate = clamp(S.rps / 14, 3, 80);
			spawnAcc += rate * dt;
			const pods = podTiles();
			const cap = S.pods * POD_CAP;
			const drop = S.rps > cap ? (S.rps - cap) / S.rps : 0;
			while (spawnAcc >= 1 && packets.length < 300) {
				spawnAcc--;
				const r = Math.random();
				const pod = pods[(Math.random() * pods.length) | 0] || N.pods;
				if (r < drop) {
					const edge = vertical ? { x: N.lb.x, y: N.lb.y - N.bh / 2 - 2 } : { x: N.lb.x - N.bw / 2 - 2, y: N.lb.y };
					packets.push({ path: [N.clients, edge], kind: "drop", seg: 0, t: 0 });
					continue;
				}
				const w = Math.random();
				if (w < WRITE) packets.push({ path: [N.clients, N.lb, pod, N.mq], kind: "job", seg: 0, t: 0 });
				else if (w < WRITE + (1 - WRITE) * S.hit) packets.push({ path: [N.clients, N.lb, pod, N.redis], kind: "hit", seg: 0, t: 0 });
				else packets.push({ path: [N.clients, N.lb, pod, N.redis, N.db], kind: "miss", seg: 0, t: 0 });
			}
			// workers pulling jobs off the queue
			const wt = workerTiles();
			if (wt.length) {
				jobAcc += clamp(S.consumed / 8, 0, 40) * dt;
				while (jobAcc >= 1 && packets.length < 340) {
					jobAcc--;
					const wk = wt[(Math.random() * wt.length) | 0];
					packets.push({ path: [N.mq, wk, N.db], kind: "work", seg: 0, t: 0 });
				}
			}
		};
		const advance = (dt) => {
			const speed = (vertical ? 260 : 340) / (1 + S.lat / 700);
			for (let i = packets.length - 1; i >= 0; i--) {
				const p = packets[i];
				const a = p.path[p.seg];
				const b = p.path[p.seg + 1];
				const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
				p.t += (speed * dt) / len;
				if (p.t >= 1) {
					p.seg++;
					p.t = 0;
					if (p.seg >= p.path.length - 1) {
						if (p.kind === "drop") kills.push({ x: b.x, y: b.y, t: S.t, small: true });
						packets.splice(i, 1);
					}
				}
			}
		};

		/* ----- drawing ----- */
		const utilColor = (u) => (u < 0.7 ? T.c1 : u < 0.92 ? T.amber : T.red);
		const roundRect = (x, y, w, h, r) => {
			ctx.beginPath();
			ctx.moveTo(x + r, y);
			ctx.arcTo(x + w, y, x + w, y + h, r);
			ctx.arcTo(x + w, y + h, x, y + h, r);
			ctx.arcTo(x, y + h, x, y, r);
			ctx.arcTo(x, y, x + w, y, r);
			ctx.closePath();
		};
		const line = (a, b, al, dash) => {
			ctx.strokeStyle = rgba(T.ink, al);
			ctx.setLineDash(dash ? [3, 6] : []);
			ctx.lineDashOffset = -S.t * 26;
			ctx.beginPath();
			ctx.moveTo(a.x, a.y);
			ctx.lineTo(b.x, b.y);
			ctx.stroke();
		};
		const node = (c, title, meta, u, extra) => {
			const w = N.bw, h = N.bh, x = c.x - w / 2, y = c.y - h / 2;
			const col = utilColor(u);
			ctx.fillStyle = rgba(T.bg2, T.light ? 0.96 : 0.92);
			roundRect(x, y, w, h, 10);
			ctx.fill();
			ctx.lineWidth = 1;
			ctx.strokeStyle = rgba(col, 0.55 + Math.min(0.45, u * 0.3));
			ctx.stroke();
			if (u > 0.9) {
				ctx.strokeStyle = rgba(col, 0.18 + 0.12 * Math.sin(S.t * 8));
				ctx.lineWidth = 6;
				roundRect(x - 3, y - 3, w + 6, h + 6, 13);
				ctx.stroke();
				ctx.lineWidth = 1;
			}
			ctx.fillStyle = rgba(T.text, 0.95);
			ctx.font = "600 11px 'Space Grotesk', system-ui, sans-serif";
			ctx.textAlign = "left";
			ctx.textBaseline = "alphabetic";
			ctx.fillText(title, x + 10, y + 17);
			ctx.fillStyle = rgba(col, 1);
			ctx.font = "500 9.5px 'JetBrains Mono', monospace";
			ctx.fillText(meta, x + 10, y + 32);
			if (extra) extra(x, y, w, h);
		};
		const tile = (p, u, label, age) => {
			const w = N.tw, h = N.th, x = p.x - w / 2, y = p.y - h / 2;
			const a = age === undefined ? 1 : clamp((S.t - age) / 0.6, 0, 1);
			const col = utilColor(u);
			ctx.globalAlpha = a;
			ctx.fillStyle = rgba(T.bg2, 0.95);
			roundRect(x, y, w, h, 6);
			ctx.fill();
			ctx.strokeStyle = rgba(col, 0.6);
			ctx.stroke();
			ctx.fillStyle = rgba(col, 0.22);
			roundRect(x + 1, y + h - 5, Math.max(2, (w - 2) * clamp(u, 0, 1)), 4, 2);
			ctx.fill();
			ctx.fillStyle = rgba(T.text, 0.85);
			ctx.font = "500 9px 'JetBrains Mono', monospace";
			ctx.textAlign = "center";
			ctx.fillText(label, p.x, p.y + 2);
			ctx.textAlign = "left";
			ctx.globalAlpha = 1;
		};
		const groupFrame = (pts, label) => {
			if (!pts.length) return;
			let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
			pts.forEach((p) => {
				x0 = Math.min(x0, p.x - N.tw / 2);
				x1 = Math.max(x1, p.x + N.tw / 2);
				y0 = Math.min(y0, p.y - N.th / 2);
				y1 = Math.max(y1, p.y + N.th / 2);
			});
			ctx.strokeStyle = rgba(T.ink, 0.16);
			ctx.setLineDash([4, 4]);
			ctx.lineDashOffset = 0;
			roundRect(x0 - 9, y0 - 22, x1 - x0 + 18, y1 - y0 + 31, 10);
			ctx.stroke();
			ctx.setLineDash([]);
			ctx.fillStyle = rgba(T.muted, 1);
			ctx.font = "500 9px 'JetBrains Mono', monospace";
			ctx.fillText(label, x0 - 2, y0 - 9);
		};
		const pColor = { hit: () => T.c1, miss: () => T.c2, job: () => T.amber, work: () => T.amber, drop: () => T.red };

		const draw = () => {
			ctx.clearRect(0, 0, W, H);
			ctx.lineWidth = 1;
			const pods = podTiles();
			const wks = workerTiles();

			// edges
			line(N.clients, N.lb, 0.16, true);
			pods.forEach((p) => line(N.lb, p, 0.1, true));
			pods.forEach((p) => {
				line(p, N.redis, 0.05);
				line(p, N.mq, 0.05);
			});
			line(N.redis, N.db, 0.14, true);
			wks.forEach((w) => {
				line(N.mq, w, 0.1, true);
				line(w, N.db, 0.06);
			});
			ctx.setLineDash([]);

			// packets
			for (const p of packets) {
				const a = p.path[p.seg];
				const b = p.path[p.seg + 1];
				const x = lerp(a.x, b.x, p.t);
				const y = lerp(a.y, b.y, p.t);
				const c = pColor[p.kind]();
				ctx.fillStyle = rgba(c, 0.18);
				ctx.beginPath();
				ctx.arc(x, y, 5, 0, 6.283);
				ctx.fill();
				ctx.fillStyle = rgba(c, 1);
				ctx.beginPath();
				ctx.arc(x, y, 1.9, 0, 6.283);
				ctx.fill();
			}

			// nodes
			node(N.clients, "Clients", `${Math.round(S.rps)} req/s`, Math.min(S.err / 10, 1) * 0.95);
			node(N.lb, "NGINX", `lb · ${S.err > 1 ? "shedding" : "healthy"}`, Math.min(S.apiUtil, 1.2));
			groupFrame(pods, `laravel · ${S.pods} pods`);
			pods.forEach((p, i) => tile(p, S.apiUtil, `pod-${i + 1}`, born.pods[i]));
			node(N.redis, "Redis", S.cache ? `hit ${Math.round(S.hit * 100)}%` : "disabled", S.cache ? 0.2 : 0.95);
			node(N.db, "MySQL", `load ${Math.round(Math.min(S.dbLoad, 9.99) * 100)}%`, S.dbLoad);
			node(N.mq, "RabbitMQ", `queue ${Math.round(S.queue)}`, clamp(S.queue / 1500, 0, 1.2), (x, y, w, h) => {
				const f = clamp(Math.log10(S.queue + 1) / Math.log10(20001), 0, 1);
				ctx.fillStyle = rgba(T.ink, 0.08);
				roundRect(x + 10, y + h - 7, w - 20, 3, 1.5);
				ctx.fill();
				ctx.fillStyle = rgba(utilColor(clamp(S.queue / 1500, 0, 1.2)), 0.9);
				roundRect(x + 10, y + h - 7, Math.max(2, (w - 20) * f), 3, 1.5);
				ctx.fill();
			});
			groupFrame(wks, `workers · ${S.workers}`);
			wks.forEach((p, i) => tile(p, S.wUtil, `wk-${i + 1}`, born.workers[i]));
			if (!wks.length) {
				ctx.fillStyle = rgba(T.red, 1);
				ctx.font = "500 10px 'JetBrains Mono', monospace";
				ctx.textAlign = "center";
				ctx.fillText("no workers online", N.workers.x, N.workers.y);
				ctx.textAlign = "left";
			}

			// kill / drop bursts
			for (let i = kills.length - 1; i >= 0; i--) {
				const k = kills[i];
				const age = S.t - k.t;
				const life = k.small ? 0.5 : 1.1;
				if (age > life) {
					kills.splice(i, 1);
					continue;
				}
				const p = age / life;
				ctx.strokeStyle = rgba(T.red, 1 - p);
				ctx.lineWidth = k.small ? 1 : 2;
				ctx.beginPath();
				ctx.arc(k.x, k.y, (k.small ? 3 : 14) + p * (k.small ? 7 : 34), 0, 6.283);
				ctx.stroke();
				ctx.lineWidth = 1;
			}
		};

		/* ----- side panel ----- */
		const statusEl = $("#simStatus");
		const m = { thr: $("#mThr"), lat: $("#mLat"), queue: $("#mQueue"), hit: $("#mHit"), err: $("#mErr"), nodes: $("#mNodes") };
		const sLat = $("#sLat"), sQueue = $("#sQueue");
		const sparkLat = $("#sparkLat"), sparkQueue = $("#sparkQueue");
		const fmt = (n) => (n >= 10000 ? (n / 1000).toFixed(1) + "k" : String(Math.round(n)));
		const lvl = (el, warn, crit) => {
			el.classList.toggle("is-warn", warn && !crit);
			el.classList.toggle("is-crit", crit);
		};
		const spark = (c, data, col, floor) => {
			const r = c.getBoundingClientRect();
			const dpr = Math.min(2, window.devicePixelRatio || 1);
			if (c.width !== Math.round(r.width * dpr)) {
				c.width = Math.round(r.width * dpr);
				c.height = Math.round(54 * dpr);
			}
			const g = c.getContext("2d");
			g.setTransform(dpr, 0, 0, dpr, 0, 0);
			const w = r.width, h = 54;
			g.clearRect(0, 0, w, h);
			if (data.length < 2) return;
			const max = Math.max(floor, ...data) * 1.15;
			const step = w / (90 - 1);
			const x0 = w - (data.length - 1) * step;
			g.beginPath();
			data.forEach((v, i) => {
				const x = x0 + i * step;
				const y = h - 3 - (v / max) * (h - 8);
				i ? g.lineTo(x, y) : g.moveTo(x, y);
			});
			g.strokeStyle = rgba(col, 1);
			g.lineWidth = 1.5;
			g.stroke();
			g.lineTo(w, h);
			g.lineTo(x0, h);
			g.closePath();
			const grad = g.createLinearGradient(0, 0, 0, h);
			grad.addColorStop(0, rgba(col, 0.28));
			grad.addColorStop(1, rgba(col, 0));
			g.fillStyle = grad;
			g.fill();
		};
		const panel = () => {
			m.thr.textContent = fmt(S.thr);
			m.lat.textContent = fmt(S.lat);
			m.queue.textContent = fmt(S.queue);
			m.hit.textContent = Math.round(S.hit * 100);
			m.err.textContent = S.err < 10 ? S.err.toFixed(1) : Math.round(S.err);
			m.nodes.textContent = `${S.pods} / ${S.workers}`;
			lvl(m.lat, S.lat > 350, S.lat > 1200);
			lvl(m.err, S.err > 1, S.err > 5);
			lvl(m.queue, S.queue > 500, S.queue > 3000);
			lvl(m.hit, S.hit < 0.5, S.hit < 0.1);
			$("#wVal").textContent = S.workers;
			$("#simClock").textContent = "T+" + mmss(S.t);
			hist.lat.push(S.lat);
			hist.queue.push(S.queue);
			if (hist.lat.length > 90) hist.lat.shift();
			if (hist.queue.length > 90) hist.queue.shift();
			sLat.textContent = Math.round(S.lat) + " ms";
			sQueue.textContent = fmt(S.queue) + " jobs";
			spark(sparkLat, hist.lat, S.lat > 1200 ? T.red : S.lat > 350 ? T.amber : T.c1, 200);
			spark(sparkQueue, hist.queue, S.queue > 1500 ? T.red : S.queue > 500 ? T.amber : T.c2, 50);
		};

		/* ----- loop ----- */
		let lastT = 0, panelAcc = 0, raf = 0;
		const frame = (t) => {
			const dt = Math.min(0.05, (t - (lastT || t)) / 1000);
			lastT = t;
			if (!paused) {
				// model in fixed sub-steps
				let rem = dt;
				while (rem > 0) {
					const h = Math.min(0.02, rem);
					step(h);
					rem -= h;
				}
				spawn(dt);
				advance(dt);
				panelAcc += dt;
				if (panelAcc > 0.25) {
					panelAcc = 0;
					panel();
				}
			}
			draw();
			if (visible) raf = requestAnimationFrame(frame);
		};
		const start = () => {
			if (raf) cancelAnimationFrame(raf);
			lastT = 0;
			raf = requestAnimationFrame(frame);
		};

		/* ----- controls ----- */
		const rpsIn = $("#simRps");
		const rpsVal = $("#rpsVal");
		const syncRange = () => {
			const p = ((rpsIn.value - rpsIn.min) / (rpsIn.max - rpsIn.min)) * 100;
			rpsIn.style.setProperty("--fp", p + "%");
			rpsVal.textContent = rpsIn.value + " req/s";
		};
		const touch = () => (interacted = true);
		rpsIn.addEventListener("input", () => {
			touch();
			S.target = +rpsIn.value;
			syncRange();
		});
		rpsIn.addEventListener("change", () => log(`traffic set to ${rpsIn.value} req/s`));
		$("#simCache").addEventListener("change", (e) => {
			touch();
			S.cache = e.target.checked;
			log(S.cache ? "redis cache enabled · warming up" : "redis cache disabled · reads hit MySQL directly", S.cache ? "ok" : "warn");
		});
		$("#simAuto").addEventListener("change", (e) => {
			touch();
			S.auto = e.target.checked;
			log(S.auto ? "autoscaling enabled" : "autoscaling disabled · capacity is fixed", S.auto ? "ok" : "warn");
		});
		$("#wPlus").addEventListener("click", () => {
			touch();
			if (S.workers >= MAX_WORKERS) return;
			S.workers++;
			born.workers[S.workers - 1] = S.t;
			log(`manual: worker wk-${S.workers} started`, "up");
		});
		$("#wMinus").addEventListener("click", () => {
			touch();
			if (S.workers <= 0) return;
			S.workers--;
			log(`manual: worker wk-${S.workers + 1} stopped`);
		});
		const spikeNow = () => {
			touch();
			S.spike = 9;
			log("incoming traffic spike ×3.2", "warn");
		};
		$("#simSpike").addEventListener("click", spikeNow);
		$("#simKill").addEventListener("click", () => {
			touch();
			if (S.workers <= 0) return log("chaos: no workers left to kill", "crit");
			const wt = workerTiles();
			const victim = (Math.random() * S.workers) | 0;
			const p = wt[victim];
			kills.push({ x: p.x, y: p.y, t: S.t });
			S.workers--;
			log(`chaos: wk-${victim + 1} terminated (SIGKILL)`, "crit");
		});
		const pauseBtn = $("#simPause");
		pauseBtn.addEventListener("click", () => {
			paused = !paused;
			pauseBtn.innerHTML = `<i class="fa-solid ${paused ? "fa-play" : "fa-pause"}"></i>`;
			pauseBtn.setAttribute("aria-label", paused ? "Resume simulation" : "Pause simulation");
			log(paused ? "simulation paused" : "simulation resumed");
		});
		$("#simReset").addEventListener("click", () => {
			rpsIn.value = 400;
			$("#simCache").checked = true;
			$("#simAuto").checked = true;
			syncRange();
			reset();
			statusEl.className = "sim__status is-ok";
			statusEl.querySelector("span").textContent = "System nominal";
			logEl.innerHTML = "";
			log("simulation reset · 2 pods · 3 workers", "ok");
		});

		simApi.spike = spikeNow;

		/* ----- lifecycle ----- */
		reset();
		syncRange();
		layout();
		log("cluster online · 2 pods · 3 workers · redis warm", "ok");
		panel();
		draw();
		new ResizeObserver(() => {
			layout();
			draw();
		}).observe(stage);
		bus.addEventListener("theme", () => {
			draw();
			panel();
		});
		new IntersectionObserver((en) => {
			visible = en[0].isIntersecting && !document.hidden;
			if (visible) {
				start();
				if (!demoDone) {
					demoDone = true;
					setTimeout(() => {
						if (!interacted && visible) {
							log("demo: simulating a flash sale — try the controls below", "up");
							spikeNow();
							interacted = false;
						}
					}, 3500);
				}
			}
		}, { threshold: 0.15 }).observe(stage);
		document.addEventListener("visibilitychange", () => {
			if (document.hidden) visible = false;
			else if (stage.getBoundingClientRect().top < innerHeight && stage.getBoundingClientRect().bottom > 0) {
				visible = true;
				start();
			}
		});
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
				count.textContent = `${pad(idx + 1)} / ${pad(list.length)}`;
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
	function palette(themeCtl) {
		const pal = $("#palette");
		const input = $("#paletteInput");
		const list = $("#paletteList");
		const ORDER = ["Simulation", "Navigate", "Actions", "Projects"];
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
			{ g: "Simulation", l: "Run the live system", i: "fa-network-wired", k: "lab simulator architecture", run: go("#lab") },
			{
				g: "Simulation", l: "Trigger a traffic spike", i: "fa-bolt", k: "lab load test", run: () => {
					go("#lab")();
					setTimeout(() => simApi.spike && simApi.spike(), 900);
				},
			},
			{ g: "Simulation", l: "Toggle light / dark mode", i: "fa-circle-half-stroke", k: "theme", run: () => themeCtl.toggle() },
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
			{
				g: "Actions", l: "Replay the intro", i: "fa-rocket", k: "gate simulation", run: () => {
					try { sessionStorage.removeItem("as-booted"); } catch (e) { /* ignore */ }
					location.reload();
				},
			},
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
			cmds.push({ g: "Projects", l: a.querySelector(".arow__name").textContent.trim(), i: "fa-box-archive", hint: "visit ↗", run: ext(a.href) });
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
				list.innerHTML = `<li class="palette__empty">No results. Try “lab”, “cv” or a project name.</li>`;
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
			if ($("#gate") && !gateDone) return;
			const a = document.activeElement;
			const typing = a && /INPUT|TEXTAREA|SELECT/.test(a.tagName) && a !== input && a.type !== "range" && a.type !== "checkbox";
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

		const themeCtl = theme();
		marquees();
		const space = background();
		clock();
		menu();
		scrollFx(space);
		pointerFx();
		counters();
		terminal();
		copyButtons();
		projects();
		archivePreview();
		palette(themeCtl);
		form();

		gate().then(() => {
			reveals();
			typed();
			sim();
		});
	});
})();
