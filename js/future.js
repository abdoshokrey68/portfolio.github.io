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
	const APP = {}; // cross-feature hooks (terminal, palette, i18n)
	const I18N = { lang: "en", dict: null };
	const t = (s) => (I18N.lang === "ar" && I18N.dict && I18N.dict[s]) || s;
	const LOC = () => (I18N.lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB");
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
			if (btn) btn.setAttribute("aria-label", t(light ? "Switch to dark mode" : "Switch to light mode"));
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
		sync();
		return { toggle: () => toggle(innerWidth - 60, 40) };
	}

	/* ---------------- Simulation gate ---------------- */
	function gate() {
		return new Promise((resolve) => {
			const g = $("#gate");
			const finish = () => {
				gateDone = true;
				resolve();
			};
			if (!g || root.classList.contains("booted") || reduced) {
				if (g) g.remove();
				return finish();
			}
			document.body.classList.add("is-locked");
			try { localStorage.setItem("as-intro", "1"); } catch (e) { /* ignore */ }

			// Boot lines
			const lines = [
				"initializing physics engine",
				"loading sectors · 09",
				"mounting /projects · 30 entries",
				"linking laravel · node.js · rabbitmq · redis",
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
				document.removeEventListener("keydown", onKey);
				document.body.classList.remove("is-locked");
			};

			const reveal = () => {
				root.classList.add("materialize");
				g.classList.add("is-done");
				cleanup();
				finish();
				setTimeout(() => g.remove(), 900);
				setTimeout(() => root.classList.remove("materialize"), 1700);
			};

			function enter() {
				if (entering) return;
				entering = true;
				g.classList.add("is-warp");
				setTimeout(() => g.classList.add("is-flash"), 550);
				setTimeout(reveal, 800);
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

	/* ---------------- Language: English / العربية ---------------- */
	function i18n() {
		const btn = $("#langBtn");
		const SKIP = "script,style,#term,.code__pre,.code__file,.gate,.cockpit,.sim__log,kbd,svg,canvas,.gh__repos,[data-scramble],[data-noi18n]";
		const ATTRS = ["placeholder", "aria-label", "title"];
		const textOrig = new Map();
		const attrOrig = new Map();
		const norm = (x) => x.replace(/\s+/g, " ").trim();
		const scrambles = $$("[data-scramble]");
		scrambles.forEach((el) => (el.dataset.en = norm(el.textContent)));
		const enTitle = document.title;

		const roots = () => {
			const list = [document.body];
			const walkT = (r) => r.querySelectorAll("template").forEach((tp) => {
				list.push(tp.content);
				walkT(tp.content);
			});
			walkT(document.body);
			return list;
		};

		const translate = (dict) => {
			roots().forEach((root) => {
				const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
				let n;
				while ((n = w.nextNode())) {
					const v = n.nodeValue;
					const key = norm(v);
					if (!key || !dict[key]) continue;
					const p = n.parentElement;
					if (p && p.closest(SKIP)) continue;
					if (!textOrig.has(n)) textOrig.set(n, v);
					n.nodeValue = v.match(/^\s*/)[0] + dict[key] + v.match(/\s*$/)[0];
				}
				root.querySelectorAll(ATTRS.map((a) => `[${a}]`).join(",")).forEach((el) => {
					if (el.closest(SKIP)) return;
					ATTRS.forEach((a) => {
						const v = el.getAttribute(a);
						if (!v || !dict[norm(v)]) return;
						const o = attrOrig.get(el) || {};
						if (!(a in o)) o[a] = v;
						attrOrig.set(el, o);
						el.setAttribute(a, dict[norm(v)]);
					});
				});
			});
			document.title = dict[enTitle] || enTitle;
		};

		const restore = () => {
			textOrig.forEach((v, n) => (n.nodeValue = v));
			attrOrig.forEach((o, el) => Object.entries(o).forEach(([a, v]) => el.setAttribute(a, v)));
			textOrig.clear();
			attrOrig.clear();
			document.title = enTitle;
		};

		const loadDict = () => new Promise((resolve, reject) => {
			if (window.AS_I18N_AR) return resolve(window.AS_I18N_AR);
			const s = document.createElement("script");
			s.src = "./js/i18n-ar.js";
			s.onload = () => resolve(window.AS_I18N_AR || {});
			s.onerror = reject;
			document.head.appendChild(s);
		});

		const set = async (lang, save = true) => {
			if (lang === "ar") {
				try {
					I18N.dict = await loadDict();
				} catch (e) {
					return toast("Couldn't load Arabic. Please try again.", true);
				}
			}
			restore();
			I18N.lang = lang;
			if (lang === "ar") translate(I18N.dict);
			scrambles.forEach((el) => {
				el.textContent = t(el.dataset.en);
				el.dataset.text = el.textContent;
			});
			root.setAttribute("lang", lang);
			root.setAttribute("dir", lang === "ar" ? "rtl" : "ltr");
			if (btn) {
				btn.textContent = lang === "ar" ? "EN" : "ع";
				btn.setAttribute("lang", lang === "ar" ? "en" : "ar");
			}
			if (save) {
				try { localStorage.setItem("as-lang", lang); } catch (e) { /* ignore */ }
			}
			bus.dispatchEvent(new Event("lang"));
		};

		if (btn) btn.addEventListener("click", () => set(I18N.lang === "ar" ? "en" : "ar"));
		APP.toggleLang = () => set(I18N.lang === "ar" ? "en" : "ar");
		if (root.getAttribute("lang") === "ar") set("ar", false);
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
		const final = el.dataset.en ? t(el.dataset.en) : el.dataset.text || el.textContent.trim();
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
			"building scalable backends with Laravel, Node.js & Symfony",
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
			const s = t(lines[li]);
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

	/* ---------------- Terminal (scripted intro, then interactive shell) ---------------- */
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
			[["  \"core\"", "t-k"], [": ", "t-o"], ["[\"PHP 8\", \"Laravel\", \"Node.js\", \"Symfony\"]", "t-s"], [",", "t-o"]],
			[["  \"infra\"", "t-k"], [": ", "t-o"], ["[\"Docker\", \"RabbitMQ\", \"Redis\"]", "t-s"], [",", "t-o"]],
			[["  \"experience_years\"", "t-k"], [": ", "t-o"], ["4", "t-b"], [",", "t-o"]],
			[["  \"based_in\"", "t-k"], [": ", "t-o"], ["\"Cairo, EG\"", "t-s"], [",", "t-o"]],
			[["  \"open_to_work\"", "t-k"], [": ", "t-o"], ["true", "t-b"]],
			[["}", "t-o"]],
			[],
			[["# this shell is live — type ", "t-o"], ["help", "t-k"], [" and press enter", "t-o"]],
		];
		const caret = document.createElement("i");
		caret.className = "caret";
		const add = (txt, cls, before) => {
			const s = document.createElement("span");
			s.className = cls;
			s.textContent = txt;
			out.insertBefore(s, before || null);
			return s;
		};
		const nl = (before) => out.insertBefore(document.createTextNode("\n"), before || null);

		const wait = (ms) => new Promise((r) => setTimeout(r, ms));
		const run = async () => {
			out.appendChild(caret);
			for (let i = 0; i < script.length; i++) {
				const line = script[i];
				const isCmd = line[0] === P;
				for (const [txt, cls] of line) {
					const s = add("", cls, caret);
					if (isCmd && cls === "t-c" && !reduced) {
						for (const ch of txt) {
							s.textContent += ch;
							await wait(45 + Math.random() * 55);
						}
					} else s.textContent = txt;
				}
				nl(caret);
				if (!reduced) await wait(isCmd ? 320 : 70);
			}
			caret.remove();
			shell();
		};

		/* ----- interactive shell ----- */
		function shell() {
			const term = out.closest(".term");
			term.classList.add("is-live");
			const line = document.createElement("label");
			line.className = "term__in";
			line.innerHTML = `<span class="t-p">$ </span><input type="text" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Terminal command" />`;
			out.appendChild(line);
			const input = line.querySelector("input");
			const hist = [];
			let hi = 0;

			const titles = () => $$(".pcard").map((c) => c.querySelector(".pcard__title").textContent.trim());
			const print = (rows) => {
				rows.forEach((r) => {
					(Array.isArray(r[0]) ? r : [r]).forEach(([t, c]) => add(t, c || "t-o", line));
					nl(line);
				});
			};
			const scrollEnd = () => (out.scrollTop = out.scrollHeight);
			const go = (sel) => {
				const t = $(sel);
				if (t) t.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
			};
			const pad2 = (s, n) => (s + " ".repeat(n)).slice(0, n);

			const CMDS = {
				help: ["list commands", () => print([
					["available commands:", "t-c"],
					...Object.entries(CMDS).filter(([k]) => !HIDDEN.includes(k)).map(([k, [d]]) => [[`  ${pad2(k, 12)}`, "t-k"], [d, "t-o"]]),
					["tip: ↑ ↓ for history, tab to complete", "t-o"],
				])],
				whoami: ["who is this", () => print([["Abdallah Shokrey — backend-focused software engineer, Cairo.", "t-c"]])],
				stack: ["tech I use daily", () => print([
					[["backend   ", "t-k"], ["PHP 8 · Laravel · Node.js · Symfony · REST APIs", "t-s"]],
					[["data      ", "t-k"], ["MySQL · PostgreSQL · Redis", "t-s"]],
					[["messaging ", "t-k"], ["RabbitMQ · queues · event-driven design", "t-s"]],
					[["delivery  ", "t-k"], ["Docker · Git · CI", "t-s"]],
					[["frontend  ", "t-k"], ["React · Vue · TypeScript (when needed)", "t-s"]],
				])],
				projects: ["list selected work", () => {
					print(titles().map((t, i) => [[`  ${String(i + 1).padStart(2, "0")}  `, "t-b"], [t, "t-c"]]));
					print([["open one with: open <number>", "t-o"]]);
				}],
				open: ["open a project · open 3", (arg) => {
					const cards = $$(".pcard");
					let c = cards[parseInt(arg, 10) - 1];
					if (!c && arg) c = cards.find((x) => x.querySelector(".pcard__title").textContent.toLowerCase().includes(arg.toLowerCase()));
					if (!c) return print([["usage: open <number|name>   (see: projects)", "t-o"]]);
					print([[`opening ${c.querySelector(".pcard__title").textContent.trim()}…`, "t-c"]]);
					setTimeout(() => APP.openProject && APP.openProject(c), 250);
				}],
				cases: ["engineering case studies", () => {
					go("#cases");
					print([["→ jumping to case studies", "t-c"]]);
				}],
				experience: ["where I've worked", () => print([
					[["2025 → now   ", "t-b"], ["The First Agency · Full Stack", "t-c"]],
					[["2024 → 2025  ", "t-b"], ["Sportyano · Back-End", "t-c"]],
					[["2024         ", "t-b"], ["On Call · Full Stack", "t-c"]],
					[["2022 → 2024  ", "t-b"], ["Elevate · Full Stack", "t-c"]],
				])],
				lab: ["run the live system", () => {
					go("#lab");
					print([["→ booting the simulator", "t-c"]]);
				}],
				spike: ["send a traffic spike to the lab", () => {
					go("#lab");
					setTimeout(() => APP.spike && APP.spike(), 900);
					print([["→ incoming traffic ×3.2", "t-b"]]);
				}],
				contact: ["ways to reach me", () => {
					const mail = $("[data-copy]");
					print([
						[["email     ", "t-k"], [mail ? mail.dataset.copy : "—", "t-s"]],
						[["whatsapp  ", "t-k"], ["type: whatsapp", "t-s"]],
						[["call      ", "t-k"], ["type: book", "t-s"]],
					]);
				}],
				email: ["copy my email", () => {
					const mail = $("[data-copy]");
					if (mail) APP.copy(mail.dataset.copy);
					print([["email copied to clipboard ✓", "t-c"]]);
				}],
				whatsapp: ["chat on WhatsApp", () => {
					const a = $('.social[aria-label="WhatsApp"]');
					if (a) window.open(a.href, "_blank", "noopener");
				}],
				github: ["open my GitHub", () => {
					const a = $('.social[aria-label="GitHub"]');
					if (a) window.open(a.href, "_blank", "noopener");
				}],
				book: ["book a 15-min call", () => {
					print([["→ opening the scheduler", "t-c"]]);
					APP.book && APP.book();
				}],
				cv: ["download my CV", () => {
					const a = $('a[href$=".pdf"][download]');
					if (a) a.click();
					print([["downloading CV.pdf…", "t-c"]]);
				}],
				hire: ["let's work together", () => {
					go("#contact");
					print([["great choice. → contact form", "t-c"]]);
				}],
				theme: ["toggle light / dark", () => {
					APP.toggleTheme && APP.toggleTheme();
					print([["theme switched", "t-c"]]);
				}],
				lang: ["switch English / العربية", () => APP.toggleLang && APP.toggleLang()],
				clear: ["clear the screen", () => {
					while (out.firstChild !== line) out.firstChild.remove();
				}],
				sudo: ["", () => print([["nice try. permission granted only after a call — type: book", "t-b"]])],
				ls: ["", () => print([["about/  stack/  lab/  experience/  work/  cases/  contact/  CV.pdf", "t-k"]])],
				date: ["", () => print([[new Date().toString(), "t-c"]])],
				exit: ["", () => print([["there is no exit. only more features.", "t-o"]])],
			};
			const HIDDEN = ["sudo", "ls", "date", "exit"];

			const exec = (raw) => {
				const v = raw.trim();
				add("$ ", "t-p", line);
				add(v, "t-c", line);
				nl(line);
				if (!v) return;
				hist.push(v);
				hi = hist.length;
				const [cmd, ...rest] = v.split(/\s+/);
				const c = CMDS[cmd.toLowerCase()];
				if (c) c[1](rest.join(" "));
				else print([[[`command not found: ${cmd} — try `, "t-o"], ["help", "t-k"]]]);
			};

			input.addEventListener("keydown", (e) => {
				if (e.key === "Enter") {
					e.preventDefault();
					exec(input.value);
					input.value = "";
					scrollEnd();
				} else if (e.key === "ArrowUp") {
					e.preventDefault();
					if (hi > 0) input.value = hist[--hi];
				} else if (e.key === "ArrowDown") {
					e.preventDefault();
					hi = Math.min(hist.length, hi + 1);
					input.value = hist[hi] || "";
				} else if (e.key === "Tab") {
					e.preventDefault();
					const v = input.value.toLowerCase();
					const m = Object.keys(CMDS).filter((k) => k.startsWith(v));
					if (m.length === 1) input.value = m[0] + " ";
					else if (m.length > 1) {
						add("$ ", "t-p", line);
						add(input.value, "t-c", line);
						nl(line);
						print([[m.join("   "), "t-k"]]);
						scrollEnd();
					}
				}
				e.stopPropagation();
			});
			term.addEventListener("click", () => {
				if (!getSelection().toString()) input.focus({ preventScroll: true });
			});
			APP.termFocus = () => input.focus({ preventScroll: true });
		}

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
		["experiences", "Experience"], ["work", "Work"], ["cases", "Case studies"], ["education", "Education"], ["contact", "Contact"],
	];

	function scrollFx() {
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
		requestAnimationFrame(update);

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
		let frames = 0, last = performance.now(), speed = 0, lastY = scrollY, lastYt = last;
		window.addEventListener("scroll", () => {
			const t = performance.now();
			const v = Math.abs(scrollY - lastY) / Math.max(16, t - lastYt) * 1000;
			speed = lerp(speed, v, 0.35);
			lastY = scrollY;
			lastYt = t;
		}, { passive: true });
		const fpsLoop = (t) => {
			frames++;
			if (t - last >= 500) {
				if (t - lastYt > 150) speed *= 0.5;
				fpsEl.textContent = Math.round((frames * 1000) / (t - last));
				vel.textContent = (Math.min(speed, 9999) / 1000).toFixed(2) + "c";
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
				hudSector.textContent = `${pad(i)} · ${t(SECTORS[i][1])}`;
				if (!seen.has(id) && gateDone && !reduced) {
					seen.add(id);
					sectorName.textContent = `${pad(i)} — ${t(SECTORS[i][1])}`;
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
		const el = $("#toast");
		el.innerHTML = `<i class="fa-solid ${err ? "fa-circle-exclamation" : "fa-circle-check"}"></i><span></span>`;
		el.querySelector("span").textContent = t(msg);
		el.classList.toggle("is-err", err);
		el.classList.add("is-on");
		clearTimeout(toastTimer);
		toastTimer = setTimeout(() => el.classList.remove("is-on"), 2600);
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
				statusEl.querySelector("span").textContent = t(label);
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
			pauseBtn.setAttribute("aria-label", t(paused ? "Resume simulation" : "Pause simulation"));
			log(paused ? "simulation paused" : "simulation resumed");
		});
		$("#simReset").addEventListener("click", () => {
			rpsIn.value = 400;
			$("#simCache").checked = true;
			$("#simAuto").checked = true;
			syncRange();
			reset();
			statusEl.className = "sim__status is-ok";
			statusEl.querySelector("span").textContent = t("System nominal");
			logEl.innerHTML = "";
			log("simulation reset · 2 pods · 3 workers", "ok");
		});

		simApi.spike = spikeNow;
		APP.spike = spikeNow;
		bus.addEventListener("lang", () => {
			statusEl.querySelector("span").textContent = t({ ok: "System nominal", warn: "Degraded", crit: "Critical" }[S.status]);
		});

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

	/* ---------------- Lab: the code behind each control ---------------- */
	function codePanel() {
		const view = $("#codeView");
		if (!view) return;
		const SAMPLES = {
			cache: {
				file: "app/Repositories/CarRepository.php",
				why: "Reads go to Redis first; MySQL is only hit on a miss. Tagged keys let one write flush exactly the listings it touched — that's the hit rate you see in the lab.",
				code: `<?php

namespace App\\Repositories;

use App\\Models\\Car;
use Illuminate\\Support\\Facades\\Cache;

final class CarRepository
{
    private const TTL = 600; // seconds

    public function featured(string $locale): Collection
    {
        return Cache::tags(['cars', "locale:{$locale}"])
            ->remember("cars:featured:{$locale}", self::TTL, fn () =>
                Car::query()
                    ->with(['brand:id,name', 'media'])
                    ->where('is_featured', true)
                    ->latest('published_at')
                    ->limit(12)
                    ->get()
            );
    }

    public function forget(Car $car): void
    {
        // invalidate only what this car appears in
        Cache::tags(["brand:{$car->brand_id}", 'cars'])->flush();
    }
}`,
			},
			queue: {
				file: "app/Jobs/SyncOrderToErp.php",
				why: "Slow side-effects leave the request path and go to RabbitMQ. Jobs are idempotent, retried with back-off, and never block the user — the queue depth in the lab.",
				code: `<?php

namespace App\\Jobs;

use App\\Models\\Order;
use App\\Services\\ErpClient;
use Illuminate\\Bus\\Queueable;
use Illuminate\\Contracts\\Queue\\ShouldQueue;
use Illuminate\\Queue\\Middleware\\WithoutOverlapping;

final class SyncOrderToErp implements ShouldQueue
{
    use Queueable;

    public int $tries = 5;
    public array $backoff = [5, 30, 120, 600];

    public function __construct(public readonly int $orderId)
    {
        $this->onConnection('rabbitmq')->onQueue('erp');
    }

    public function middleware(): array
    {
        return [(new WithoutOverlapping($this->orderId))->expireAfter(60)];
    }

    public function handle(ErpClient $erp): void
    {
        $order = Order::with('items')->findOrFail($this->orderId);

        if ($order->synced_at) {
            return; // idempotent: safe to retry
        }

        $erp->pushOrder($order);
        $order->forceFill(['synced_at' => now()])->save();
    }
}`,
			},
			scale: {
				file: "config/horizon.php",
				why: "Workers scale with queue pressure instead of a fixed count. When a worker dies the supervisor replaces it — the same recovery you trigger with “Kill a worker”.",
				code: `<?php

return [
    'environments' => [
        'production' => [
            'supervisor-default' => [
                'connection' => 'redis',
                'queue' => ['high', 'default', 'erp'],
                'balance' => 'auto',
                'autoScalingStrategy' => 'time',
                'minProcesses' => 2,
                'maxProcesses' => 12,
                'balanceMaxShift' => 1,
                'balanceCooldown' => 3,
                'tries' => 3,
                'timeout' => 90,
                'memory' => 256,
            ],
        ],
    ],
];`,
			},
			limit: {
				file: "app/Providers/AppServiceProvider.php",
				why: "Under a spike the API protects itself: per-user limits and a 429 with Retry-After instead of letting the database fall over — the dropped requests in the lab.",
				code: `<?php

namespace App\\Providers;

use Illuminate\\Cache\\RateLimiting\\Limit;
use Illuminate\\Http\\Request;
use Illuminate\\Support\\Facades\\RateLimiter;
use Illuminate\\Support\\ServiceProvider;

final class AppServiceProvider extends ServiceProvider
{
    public function boot(): void
    {
        RateLimiter::for('api', function (Request $request) {
            $key = $request->user()?->id ?: $request->ip();

            return [
                Limit::perSecond(20)->by("burst:{$key}"),
                Limit::perMinute(300)->by("steady:{$key}")
                    ->response(fn (Request $r, array $headers) =>
                        response()->json(['message' => 'Slow down'], 429, $headers)),
            ];
        });
    }
}`,
			},
		};

		const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
		const KW = "return|function|fn|public|private|protected|final|class|const|use|namespace|new|if|else|foreach|as|array|int|string|void|bool|readonly|static|self|implements|extends|true|false|null";
		const RX = new RegExp(
			[
				"(\\/\\/[^\\n]*)", // 1 comment
				"('(?:[^'\\\\]|\\\\.)*'|\"(?:[^\"\\\\]|\\\\.)*\")", // 2 string
				"(\\$[A-Za-z_]\\w*)", // 3 variable
				`\\b(${KW})\\b`, // 4 keyword
				"\\b([A-Z][A-Za-z0-9_]*)\\b", // 5 class-like
				"\\b(\\d+)\\b", // 6 number
				"(<\\?php)", // 7 tag
			].join("|"),
			"g"
		);
		const highlight = (src) => {
			let out = "", last = 0, m;
			RX.lastIndex = 0;
			while ((m = RX.exec(src))) {
				out += esc(src.slice(last, m.index));
				const cls = m[1] ? "c-com" : m[2] ? "c-str" : m[3] ? "c-var" : m[4] ? "c-kw" : m[5] ? "c-cls" : m[6] ? "c-num" : "c-kw";
				out += `<span class="${cls}">${esc(m[0])}</span>`;
				last = RX.lastIndex;
			}
			return out + esc(src.slice(last));
		};
		const lines = (html) => html.split("\n").map((l) => `<span class="ln">${l || " "}</span>`).join("");

		const tabs = $$(".code__tab");
		const file = $("#codeFile");
		const why = $("#codeWhy");
		let current = "";
		const show = (key, flash) => {
			if (key === current) return;
			current = key;
			const s = SAMPLES[key];
			tabs.forEach((t) => {
				const on = t.dataset.code === key;
				t.classList.toggle("is-active", on);
				t.setAttribute("aria-selected", String(on));
			});
			file.textContent = s.file;
			why.textContent = t(s.why);
			view.innerHTML = lines(highlight(s.code));
			if (flash && !reduced) {
				const p = $("#code");
				p.classList.remove("is-ping");
				void p.offsetWidth;
				p.classList.add("is-ping");
			}
		};
		tabs.forEach((t) => t.addEventListener("click", () => show(t.dataset.code)));
		$("#codeCopy").addEventListener("click", () => copy(SAMPLES[current].code));
		show("cache");
		bus.addEventListener("lang", () => {
			const k = current;
			current = "";
			show(k);
		});

		// follow what the visitor does in the simulator
		const follow = { simCache: "cache", simKill: "queue", wPlus: "scale", wMinus: "scale", simAuto: "scale", simSpike: "limit" };
		Object.entries(follow).forEach(([id, key]) => {
			const el = document.getElementById(id);
			if (el) el.addEventListener(el.type === "checkbox" ? "change" : "click", () => show(key, true));
		});
		APP.showCode = show;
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
				const full = c.dataset.full;
				media.classList.toggle("is-full", !!full);
				media.scrollTop = 0;
				img.src = full || src.currentSrc || src.src;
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
		APP.openProject = open;

		cards.forEach((c) => {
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

	/* ---------------- Case studies reader ---------------- */
	function cases() {
		const v = $("#caseView");
		if (!v) return;
		const kicker = $("#caseKicker"), title = $("#caseTitle"), metric = $("#caseMetric");
		const body = $("#caseBody"), stack = $("#caseStack"), links = $("#caseLinks");
		let lastFocus = null;
		const open = (c) => {
			lastFocus = document.activeElement;
			kicker.textContent = c.querySelector(".case__top span:last-child").textContent;
			title.textContent = c.querySelector(".case__title").textContent;
			metric.innerHTML = c.querySelector(".case__metric").innerHTML;
			body.innerHTML = "";
			body.appendChild(c.querySelector("template.case__body").content.cloneNode(true));
			stack.innerHTML = c.querySelector(".case__stack").innerHTML;
			links.innerHTML = "";
			(c.dataset.projects || "").split("|").filter(Boolean).forEach((name) => {
				const card = $$(".pcard").find((p) => p.querySelector(".pcard__title").textContent.trim() === name);
				if (!card) return;
				const b = document.createElement("button");
				b.type = "button";
				b.className = "caseview__link";
				b.innerHTML = `<i class="fa-solid fa-arrow-up-right-from-square"></i> <span></span>`;
				b.querySelector("span").textContent = card.querySelector(".pcard__title").textContent.trim();
				b.addEventListener("click", () => {
					close(false);
					setTimeout(() => APP.openProject && APP.openProject(card), 200);
				});
				links.appendChild(b);
			});
			v.classList.add("is-open");
			v.setAttribute("aria-hidden", "false");
			document.body.classList.add("is-locked");
			$(".caseview__panel", v).scrollTop = 0;
			setTimeout(() => $(".vbtn[data-close]", v).focus(), 60);
		};
		const close = (restore = true) => {
			v.classList.add("is-closing");
			v.classList.remove("is-open");
			v.setAttribute("aria-hidden", "true");
			document.body.classList.remove("is-locked");
			if (restore && lastFocus) lastFocus.focus({ preventScroll: true });
		};
		$$(".case").forEach((c) => {
			c.addEventListener("click", () => open(c));
			c.addEventListener("keydown", (e) => {
				if (e.key === "Enter" || e.key === " ") {
					e.preventDefault();
					open(c);
				}
			});
		});
		$$("[data-close]", v).forEach((b) => b.addEventListener("click", () => close()));
		document.addEventListener("keydown", (e) => {
			if (e.key === "Escape" && v.classList.contains("is-open")) close();
		});
		APP.openCase = (i) => {
			const c = $$(".case")[i];
			if (c) open(c);
		};
	}

	/* ---------------- Live GitHub activity ---------------- */
	function github() {
		const box = $("#gh");
		if (!box || !window.fetch) return;
		const user = (($("#ghUser") || {}).href || "").split("/").filter(Boolean).pop();
		if (!user) return;
		const KEY = "as-gh-" + user;
		const TTL = 60 * 60 * 1000;

		const load = async () => {
			try {
				const c = JSON.parse(sessionStorage.getItem(KEY) || "null");
				if (c && Date.now() - c.t < TTL) return c.d;
			} catch (e) { /* ignore */ }
			const [contrib, repos] = await Promise.all([
				fetch(`https://github-contributions-api.jogruber.de/v4/${user}?y=last`).then((r) => (r.ok ? r.json() : null)),
				fetch(`https://api.github.com/users/${user}/repos?sort=pushed&per_page=12`).then((r) => (r.ok ? r.json() : [])).catch(() => []),
			]);
			if (!contrib || !contrib.contributions) throw new Error("no data");
			const d = { contrib, repos: Array.isArray(repos) ? repos : [] };
			try { sessionStorage.setItem(KEY, JSON.stringify({ t: Date.now(), d })); } catch (e) { /* ignore */ }
			return d;
		};

		const ago = (iso) => {
			const sec = (Date.now() - new Date(iso)) / 1000;
			const U = [["year", "سنة", 31536000], ["month", "شهر", 2592000], ["week", "أسبوع", 604800], ["day", "يوم", 86400], ["hour", "ساعة", 3600], ["minute", "دقيقة", 60]];
			for (const [en, ar, v] of U) if (sec >= v) {
				const k = Math.floor(sec / v);
				return I18N.lang === "ar" ? `آخر تحديث منذ ${k} ${ar}` : `pushed ${k} ${en}${k > 1 ? "s" : ""} ago`;
			}
			return I18N.lang === "ar" ? "آخر تحديث الآن" : "pushed just now";
		};
		const LANG = { PHP: "#8b93d6", TypeScript: "#3a8ee6", JavaScript: "#e9c84a", HTML: "#e4704e", Vue: "#41b883", CSS: "#7a5bd6", Blade: "#f05340" };

		const render = ({ contrib, repos }) => {
			const days = contrib.contributions;
			const total = contrib.total && (contrib.total.lastYear ?? Object.values(contrib.total)[0]);
			$("#ghTotal").textContent = (total ?? days.reduce((a, b) => a + b.count, 0)).toLocaleString("en-US");

			let streak = 0, run = 0, active = 0, best = 0;
			days.forEach((d) => {
				if (d.count > 0) {
					active++;
					run++;
					streak = Math.max(streak, run);
				} else run = 0;
				best = Math.max(best, d.count);
			});
			$("#ghStreak").textContent = streak;
			$("#ghActive").textContent = active;
			$("#ghBest").textContent = best;

			// calendar: columns are weeks starting on Sunday
			const grid = $("#ghGrid");
			grid.innerHTML = "";
			const first = new Date(days[0].date + "T00:00:00");
			for (let i = 0; i < first.getDay(); i++) grid.appendChild(document.createElement("i")).className = "is-empty";
			days.forEach((d, i) => {
				const c = document.createElement("i");
				c.dataset.l = d.level;
				c.title = `${d.count} contribution${d.count === 1 ? "" : "s"} · ${new Date(d.date + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}`;
				c.style.setProperty("--i", Math.floor(i / 7));
				grid.appendChild(c);
			});

			requestAnimationFrame(() => (grid.scrollLeft = grid.scrollWidth));
			const list = $("#ghRepos");
			list.innerHTML = "";
			repos.filter((r) => !r.fork && r.name.toLowerCase() !== user.toLowerCase()).slice(0, 4).forEach((r) => {
				const a = document.createElement("a");
				a.className = "gh__repo";
				a.href = r.html_url;
				a.target = "_blank";
				a.rel = "noopener";
				a.innerHTML = `<span class="gh__rname"><i class="fa-regular fa-folder"></i><b></b></span><span class="gh__rdesc"></span><span class="gh__rmeta mono">${r.language ? `<i style="--c:${LANG[r.language] || "#8c91a7"}"></i>${r.language} · ` : ""}${ago(r.pushed_at)}</span>`;
				a.querySelector("b").textContent = r.name;
				if (r.description) a.querySelector(".gh__rdesc").textContent = r.description;
				else a.querySelector(".gh__rdesc").remove();
				list.appendChild(a);
			});
			box.hidden = false;
			requestAnimationFrame(() => box.classList.add("is-ready"));
		};

		const io = new IntersectionObserver((en) => {
			if (!en[0].isIntersecting) return;
			io.disconnect();
			load().then((d) => {
				render(d);
				bus.addEventListener("lang", () => render(d));
			}).catch(() => box.remove());
		}, { rootMargin: "600px 0px" });
		io.observe(box.parentElement);
	}

	/* ---------------- Book a call ---------------- */
	function booking() {
		const v = $("#book");
		if (!v) return;
		const form = $("#bookForm");
		const daysEl = $("#bookDays"), slotsEl = $("#bookSlots"), summary = $("#bookSummary");
		const TZ = "Africa/Cairo";
		const HOURS = [11, 12, 13, 14, 15, 16, 17, 18, 19]; // Cairo working hours
		const localTz = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { return ""; } })();
		const sameTz = !localTz || localTz === TZ;
		const tzLabel = () => ($("#bookTz").textContent = sameTz ? t("· Cairo time") : I18N.lang === "ar" ? `· بتوقيتك (${localTz.replace(/_/g, " ")})` : `· your time (${localTz.replace(/_/g, " ")})`);
		const cairoWord = () => (I18N.lang === "ar" ? "القاهرة" : "Cairo");

		// UTC offset (minutes) of a time zone at a given instant
		const offsetOf = (date, tz) => {
			const p = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(date);
			const g = (t) => +p.find((x) => x.type === t).value;
			return (Date.UTC(g("year"), g("month") - 1, g("day"), g("hour"), g("minute")) - date.getTime()) / 60000;
		};
		// the instant that is `hour`:00 on a Cairo calendar day
		const cairoInstant = (y, m, d, hour) => {
			const guess = new Date(Date.UTC(y, m, d, hour));
			return new Date(guess.getTime() - offsetOf(guess, TZ) * 60000);
		};
		const fmtDay = (dt, opt, loc = "en-GB") => dt.toLocaleDateString(loc, { timeZone: TZ, ...opt });
		const fmtTime = (dt, tz) => dt.toLocaleTimeString(LOC(), { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

		let day = null, slot = null;

		const buildDays = () => {
			daysEl.innerHTML = "";
			const now = new Date();
			const list = [];
			for (let i = 0; list.length < 8 && i < 14; i++) {
				const d = new Date(now.getTime() + i * 86400000);
				const wd = fmtDay(d, { weekday: "short" });
				if (wd === "Fri") continue; // weekend
				const [dd, mm, yy] = fmtDay(d, { day: "2-digit", month: "2-digit", year: "numeric" }).split("/").map(Number);
				list.push({ y: yy, m: mm - 1, d: dd, wd: fmtDay(d, { weekday: "short" }, LOC()), mon: fmtDay(d, { month: "short" }, LOC()), today: i === 0 });
			}
			list.forEach((o) => {
				const hasSlot = HOURS.some((h) => cairoInstant(o.y, o.m, o.d, h).getTime() > Date.now() + 2 * 3600000);
				const b = document.createElement("button");
				b.type = "button";
				b.className = "book__day";
				b.setAttribute("role", "radio");
				b.setAttribute("aria-checked", "false");
				b.disabled = !hasSlot;
				b.innerHTML = `<small>${o.today ? t("Today") : o.wd}</small><b>${o.d}</b><span>${o.mon}</span>`;
				b.addEventListener("click", () => {
					day = o;
					slot = null;
					$$(".book__day", daysEl).forEach((x) => x.setAttribute("aria-checked", String(x === b)));
					buildSlots();
					update();
				});
				daysEl.appendChild(b);
			});
			const first = $(".book__day:not(:disabled)", daysEl);
			if (first) first.click();
		};

		const buildSlots = () => {
			slotsEl.innerHTML = "";
			if (!day) return;
			HOURS.forEach((h) => {
				const at = cairoInstant(day.y, day.m, day.d, h);
				const b = document.createElement("button");
				b.type = "button";
				b.className = "book__slot";
				b.setAttribute("role", "radio");
				b.setAttribute("aria-checked", "false");
				b.disabled = at.getTime() < Date.now() + 2 * 3600000;
				b.innerHTML = `<b>${fmtTime(at, localTz || TZ)}</b>${sameTz ? "" : `<small>${cairoWord()} ${fmtTime(at, TZ)}</small>`}`;
				b.addEventListener("click", () => {
					slot = at;
					$$(".book__slot", slotsEl).forEach((x) => x.setAttribute("aria-checked", String(x === b)));
					update();
				});
				slotsEl.appendChild(b);
			});
		};

		const when = () => {
			if (!slot) return "";
			const local = slot.toLocaleString(LOC(), { timeZone: localTz || TZ, weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
			return sameTz ? `${local} (${cairoWord()})` : `${local} (${localTz}) · ${fmtTime(slot, TZ)} ${cairoWord()}`;
		};
		const update = () => {
			summary.textContent = slot ? `${I18N.lang === "ar" ? "←" : "→"} ${when()}` : t("Pick a day and a time.");
			summary.classList.toggle("is-set", !!slot);
		};

		const valid = () => {
			if (!slot) {
				APP.toast("Pick a time first.", true);
				return false;
			}
			const n = $("#bookName"), e = $("#bookEmail");
			if (!n.value.trim()) { n.focus(); APP.toast("Add your name.", true); return false; }
			if (!e.checkValidity() || !e.value.trim()) { e.focus(); APP.toast("Add a valid email.", true); return false; }
			return true;
		};
		const message = () => {
			const topic = $("#bookTopic").value.trim();
			return `Hi Abdallah, I'd like to book a 15-min call.\n\nWhen: ${when()}\nName: ${$("#bookName").value.trim()}\nEmail: ${$("#bookEmail").value.trim()}${topic ? `\nTopic: ${topic}` : ""}`;
		};

		$("#bookWa").addEventListener("click", () => {
			if (!valid()) return;
			const wa = $('.social[aria-label="WhatsApp"]');
			const num = wa ? (wa.href.match(/wa\.me\/(\d+)/) || [])[1] : "";
			window.open(`https://wa.me/${num}?text=${encodeURIComponent(message())}`, "_blank", "noopener");
		});

		form.addEventListener("submit", async (e) => {
			e.preventDefault();
			if (!valid()) return;
			const contact = $("#contactForm");
			const key = contact && contact.querySelector('[name="access_key"]');
			const btn = $("#bookMail");
			const label = $(".btn__label", btn);
			btn.disabled = true;
			label.textContent = t("Sending…");
			try {
				const res = await fetch(contact.action, {
					method: "POST",
					headers: { "Content-Type": "application/json", Accept: "application/json" },
					body: JSON.stringify({
						access_key: key ? key.value : "",
						from_name: "Portfolio · Call booking",
						subject: `Call request — ${when()}`,
						name: $("#bookName").value.trim(),
						email: $("#bookEmail").value.trim(),
						message: message(),
					}),
				});
				const data = await res.json().catch(() => ({}));
				if (!res.ok || data.success === false) throw new Error("failed");
				APP.toast("Request sent — you'll get a confirmation by email.");
				close();
				form.reset();
			} catch (err) {
				APP.toast("Couldn't send. Try the WhatsApp button instead.", true);
			} finally {
				btn.disabled = false;
				label.textContent = t("Send request by email");
			}
		});

		let lastFocus = null;
		const open = () => {
			lastFocus = document.activeElement;
			tzLabel();
			buildDays();
			v.classList.add("is-open");
			v.setAttribute("aria-hidden", "false");
			document.body.classList.add("is-locked");
			setTimeout(() => { const d = $(".book__day[aria-checked='true']", daysEl); if (d) d.focus(); }, 80);
		};
		const close = () => {
			v.classList.remove("is-open");
			v.setAttribute("aria-hidden", "true");
			document.body.classList.remove("is-locked");
			if (lastFocus) lastFocus.focus({ preventScroll: true });
		};
		$$("[data-book]").forEach((b) => b.addEventListener("click", open));
		$$("[data-close]", v).forEach((b) => b.addEventListener("click", close));
		document.addEventListener("keydown", (e) => {
			if (e.key === "Escape" && v.classList.contains("is-open")) close();
		});
		APP.book = open;
	}

	/* ---------------- Project cards: scroll through the whole site on hover ---------------- */
	function scrollPreviews() {
		if (!finePointer || reduced) return;
		$$(".pcard[data-full]").forEach((card) => {
			const media = $(".pcard__media", card);
			let full = null, on = false;
			const run = () => {
				if (!on || !full || !full.complete) return;
				const dist = full.offsetHeight - media.offsetHeight;
				if (dist <= 0) return;
				full.style.transition = `transform ${(dist / 170).toFixed(1)}s linear 0.5s`;
				full.style.transform = `translateY(${-dist}px)`;
			};
			card.addEventListener("pointerenter", () => {
				on = true;
				if (!full) {
					full = document.createElement("img");
					full.className = "pcard__full";
					full.alt = "";
					full.decoding = "async";
					full.addEventListener("load", run);
					full.src = card.dataset.full;
					media.appendChild(full);
				}
				card.classList.add("is-scrolling");
				run();
			});
			card.addEventListener("pointerleave", () => {
				on = false;
				card.classList.remove("is-scrolling");
				if (full) {
					full.style.transition = "transform 0.8s var(--ease)";
					full.style.transform = "translateY(0)";
				}
			});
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
			{ g: "Simulation", l: "Show the code", i: "fa-code", k: "laravel redis queue horizon", run: go("#code") },
			{ g: "Simulation", l: "Toggle light / dark mode", i: "fa-circle-half-stroke", k: "theme", run: () => themeCtl.toggle() },
			{ g: "Simulation", l: "Switch to العربية / English", i: "fa-language", k: "arabic language lang rtl", run: () => APP.toggleLang && APP.toggleLang() },
			{ g: "Navigate", l: "Home", i: "fa-house", run: go("#home") },
			{ g: "Navigate", l: "About", i: "fa-user", run: go("#about") },
			{ g: "Navigate", l: "Services", i: "fa-server", run: go("#services") },
			{ g: "Navigate", l: "Tech stack", i: "fa-layer-group", k: "skills", run: go("#skills") },
			{ g: "Navigate", l: "Experience", i: "fa-timeline", run: go("#experiences") },
			{ g: "Navigate", l: "Work", i: "fa-briefcase", k: "projects portfolio", run: go("#work") },
			{ g: "Navigate", l: "Case studies", i: "fa-book-open", k: "case study", run: go("#cases") },
			{ g: "Navigate", l: "Education", i: "fa-graduation-cap", run: go("#education") },
			{ g: "Navigate", l: "Contact", i: "fa-paper-plane", run: go("#contact") },
			{ g: "Actions", l: "Book a call", i: "fa-calendar-check", k: "meeting schedule calendly", run: () => APP.book && APP.book() },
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
				.map((c) => ({ c, s: score(q, `${c.l} ${t(c.l)} ${c.k || ""} ${c.g}`) }))
				.filter((x) => x.s > 0)
				.sort((a, b) => (q ? b.s - a.s : ORDER.indexOf(a.c.g) - ORDER.indexOf(b.c.g)))
				.map((x) => x.c);
			sel = Math.min(sel, Math.max(0, shown.length - 1));
			list.innerHTML = "";
			if (!shown.length) {
				list.innerHTML = `<li class="palette__empty">${t("No results. Try “lab”, “cv” or a project name.")}</li>`;
				return;
			}
			let lastG = "";
			shown.forEach((c, i) => {
				if (!q && c.g !== lastG) {
					const h = document.createElement("li");
					h.className = "palette__grp";
					h.textContent = t(c.g);
					h.setAttribute("role", "presentation");
					list.appendChild(h);
					lastG = c.g;
				}
				const li = document.createElement("li");
				li.className = "palette__item" + (i === sel ? " is-sel" : "");
				li.setAttribute("role", "option");
				li.setAttribute("aria-selected", String(i === sel));
				const hint = c.hint ? t(c.hint) : q ? t(c.g) : "";
				li.innerHTML = `<i class="fa-solid ${c.i}"></i><span></span>${hint ? `<small>${hint}</small>` : ""}`;
				li.querySelector("span").textContent = t(c.l);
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
			label.textContent = t("Transmitting…");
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
				label.textContent = t("Send message");
			}
		});
	}

	/* ---------------- Init ---------------- */
	document.addEventListener("DOMContentLoaded", () => {
		const y = $("#year");
		if (y) y.textContent = new Date().getFullYear();

		const themeCtl = theme();
		APP.toggleTheme = themeCtl.toggle;
		APP.copy = copy;
		APP.toast = toast;
		marquees();
		i18n();
		menu();

		// The rest is set up in small idle chunks while the intro plays, so no single
		// long task blocks the main thread on load.
		const idle = window.requestIdleCallback || ((fn) => setTimeout(() => fn({ timeRemaining: () => 8 }), 1));
		const rest = [clock, scrollFx, pointerFx, counters, terminal, copyButtons, projects, archivePreview, cases, github, scrollPreviews, booking, () => palette(themeCtl), form];
		const setup = new Promise((done) => {
			const step = (d) => {
				do rest.shift()();
				while (rest.length && d.timeRemaining() > 6);
				rest.length ? idle(step, { timeout: 120 }) : done();
			};
			idle(step, { timeout: 120 });
		});

		Promise.all([gate(), setup]).then(() => {
			reveals();
			typed();
			sim();
			codePanel();
		});
	});
})();
