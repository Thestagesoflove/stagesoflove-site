// site-editor/static/lists.js
var e = (e) => String(e ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
function t(e) {
	let t = String(e ?? "").trim().replace(/&amp;/g, "&");
	if (/^[A-Za-z0-9_-]{11}$/.test(t)) return t;
	let n = /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/|live\/))([A-Za-z0-9_-]{11})(?![A-Za-z0-9_-])/i.exec(t);
	return n ? n[1] : "";
}
var n = (e) => String(e).toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "video", r = (e) => `<img loading="lazy" src="https://i.ytimg.com/vi/${e}/hqdefault.jpg" alt="">`, i = (e) => /^https?:|\.pdf($|\?)/i.test(e) ? " target=\"_blank\" rel=\"noopener\"" : "", a = (t, n = "") => t.cover?.src ? `<img class="cover"${n} src="${e(t.cover.src)}" alt="${e(t.title)}">` : "", o = (t, n, r) => t ? `<a${n ? ` class="${n}"` : ""} href="${e(t)}"${i(t)}>${r}</a>` : `<span${n ? ` class="${n}"` : ""}>${r}</span>`;
function s(n, i) {
	let a = t(n.video);
	return a ? `<li${n.audience ? ` data-type="${n.audience === "Individual" ? "i" : "c"}"` : ""}><button class="vid" data-id="${a}" aria-label="${i}: ${e(n.name)}">${r(a)}<span class="play" aria-hidden="true"></span><span>${e(n.name)}</span></button></li>` : "";
}
var c = {
	videos: (e) => s(e, "Play video testimonial"),
	shorts: (e) => s(e, "Play video"),
	webinars: (i, a) => {
		let o = t(i.video);
		if (!o) return "";
		let s = n(i.title);
		for (; a.has(s);) s += "-2";
		a.add(s);
		let c = e(i.title), l = i.worksheet ? `<a href="${e(i.worksheet)}">Fill in the worksheet</a>` : "";
		return `<li class="wb" id="${s}" data-id="${o}" data-title="${c}"><button class="wb-play" type="button" aria-label="Watch: ${c}">${r(o)}<span class="play" aria-hidden="true"></span></button><div class="wb-body"><h2>${c}</h2><div class="wb-links"><button class="wb-watch" type="button">Watch</button>${l}<button class="wb-copy" type="button">Copy link</button></div></div></li>`;
	},
	books: (t) => `<li>${o(t.url, "", `${a(t)}<b>${e(t.title)}</b>`)}${t.words ? o(t.url, "bk-go", e(t.words)) : ""}</li>`,
	shelf: (t) => `<li>${o(t.url, "shelf-link", `${a(t, " loading=\"lazy\"")}<b>${e(t.title)}</b>`)}</li>`,
	reads: (t, n, r) => `<li><span class="n">${r + 1}</span>${o(t.url, "", `<b>${e(t.title)}</b><i>${e(t.author)}</i>`)}</li>`
};
function l(e, t) {
	let n = /* @__PURE__ */ new Set(), r = c[e];
	return r ? (t ?? []).map((e) => e || {}).map((e, t) => r(e, n, t)).join("") : "";
}
// site-editor/static/apply-core.js
var u = {
	id: "data-ed",
	kind: "data-ed-k",
	direct: "data-ed-d",
	prop: "data-ed-p",
	sec: "data-ed-sec",
	list: "data-ed-list"
}, d = (e) => `url('${String(e).replace(/[\\'"()\s<>]/g, (e) => "%" + e.charCodeAt(0).toString(16).toUpperCase().padStart(2, "0"))}')`;
function f(e, t, n) {
	let r = `${t}:${d(n)}`, i = RegExp(`(^|;)(\\s*)${t.replace(/[-]/g, "\\-")}\\s*:\\s*[^;]+`, "i");
	return i.test(e || "") ? String(e).replace(i, (e, t, n) => `${t}${n}${r}`) : (e ? String(e).replace(/;?\s*$/, ";") : "") + r;
}
function p(e, t, n, r) {
	let i = (t, n) => t === n || r && e.type === "richtext" && t === r(n);
	switch (e.type) {
		case "text":
		case "richtext": return i(t, n);
		case "link": return !!n && t?.label === n.label && t?.href === n.href;
		case "list": return JSON.stringify(t) === JSON.stringify(n);
		case "image": return !!n && t?.src === n.src && (t?.alt ?? "") === (n.alt ?? "");
		default: return !1;
	}
}
function m(e, t, n, r) {
	let i = e.attr(t, u.direct) === "1";
	switch (n.type) {
		case "text":
			e.setText(t, r, i);
			break;
		case "richtext":
			e.setHtml(t, r);
			break;
		case "list":
			e.setHtml(t, l(e.attr(t, u.list), r));
			break;
		case "link":
			r?.label && e.setText(t, r.label, i), r?.href && e.setAttr(t, "href", r.href);
			break;
		case "image": {
			let n = e.attr(t, u.prop);
			n === "src" ? (r?.src && e.setAttr(t, "src", r.src.replace(/[\s()'"<>]/g, (e) => "%" + e.charCodeAt(0).toString(16).toUpperCase().padStart(2, "0"))), r?.alt !== void 0 && e.setAttr(t, "alt", r.alt)) : n && r?.src && e.setAttr(t, "style", f(e.attr(t, "style") || "", n, r.src));
		}
	}
}
function h(e, t, n, { normalizeRich: r } = {}) {
	let i = [];
	for (let a of t?.blocks ?? []) {
		let t = n[a.type];
		if (!t) continue;
		let o = e.sections(a.id);
		if (o.length) {
			if (a.hidden && !t.required) o.forEach((t) => e.hide(t));
			else {
				i.push(a.id);
				for (let [n, i] of Object.entries(t.fields)) {
					let s = a.data?.[n];
					if (!(s === void 0 || p(i, s, t.defaults[n], r))) for (let t of e.fieldEls(o, n)) m(e, t, i, s);
				}
			}
		}
	}
	i.length > 1 && e.reorder(i);
}
// site-editor/static/apply-dom.js
var g = (e) => `[${u.id}="${String(e).replace(/"/g, "")}"]`;
function _(e = document) {
	let t = {
		sections: (t) => [...e.querySelectorAll(`[${u.sec}="${String(t).replace(/"/g, "")}"]`)],
		fieldEls: (e, t) => {
			let n = [];
			for (let r of e) r.matches(g(t)) && n.push(r), n.push(...r.querySelectorAll(g(t)));
			return n;
		},
		attr: (e, t) => e.getAttribute(t) ?? void 0,
		setAttr: (e, t, n) => e.setAttribute(t, n),
		setText(t, n, r) {
			if (!r) {
				t.textContent = n;
				return;
			}
			let i = [...t.childNodes].filter((e) => e.nodeType === 3 && e.nodeValue.trim());
			if (!i.length) {
				t.insertBefore(e.createTextNode(n), t.firstChild);
				return;
			}
			let a = /^\s*/.exec(i[0].nodeValue)[0], o = /\s*$/.exec(i[i.length - 1].nodeValue)[0];
			i[0].nodeValue = a + n + o, i.slice(1).forEach((e) => e.remove());
		},
		setHtml: (e, t) => {
			e.innerHTML = t;
		},
		hide: (e) => {
			e.style.display = "none";
		},
		reorder(e) {
			let n = e.map((e) => t.sections(e)[0]).filter(Boolean);
			if (n.length < 2) return;
			let r = n[0].parentElement, i = [...r.children], a = new Set(n), o = i.map((e, t) => a.has(e) ? t : -1).filter((e) => e >= 0);
			if (o.every((e, t) => i[e] === n[t])) return;
			let s = i.slice();
			o.forEach((e, t) => {
				s[e] = n[t];
			}), s.forEach((e) => r.appendChild(e));
		}
	};
	return t;
}
// site-editor/shared/allowlist.js
var v = [
	"b",
	"strong",
	"i",
	"em",
	"a",
	"br"
], y = [
	"http",
	"https",
	"mailto",
	"tel"
];
function b(e) {
	let t = String(e ?? "").trim();
	if (!t) return "";
	if (t.startsWith("/") && !t.startsWith("//") || t.startsWith("#")) return t;
	let n = t.match(/^([a-z][a-z0-9+.-]*):/i);
	return n && y.includes(n[1].toLowerCase()) ? t : "";
}
// site-editor/shared/fields.js
var x = (e, t = {}) => ({
	type: "group",
	fields: e,
	...t
}), S = (e) => Math.round(e * 2);
function C(e) {
	return `${e}-${globalThis.crypto?.randomUUID?.().slice(0, 8) ?? Math.random().toString(36).slice(2, 10)}`;
}
function w(e, n, r, i, a) {
	let o = [];
	switch (e.type) {
		case "text": {
			let t = r.sanitize.text(String(n ?? ""));
			return e.multiline || (t = t.replace(/\s*\n+\s*/g, " ")), {
				value: t.trim().slice(0, S(e.max)),
				errors: o
			};
		}
		case "richtext": {
			let t = r.sanitize.rich(String(n ?? "")), i = S(e.max) * 4;
			return {
				value: t.length > i ? r.sanitize.rich(t.slice(0, i)) : t,
				errors: o
			};
		}
		case "image": {
			let t = n && typeof n == "object" ? n : {}, s = String(t.src ?? "").trim(), c = s.startsWith("/") && !s.startsWith("//"), l = r.mediaBaseUrl && s.startsWith(r.mediaBaseUrl), u = s === "" || c || l, d = r.sanitize.text(String(t.alt ?? "")).replace(/\s+/g, " ").trim().slice(0, 200);
			return u || o.push(`${a}: that image address is not allowed`), u && s && !d && i === "publish" && !e.decorative && o.push(`${a}: add a short description (alt text) for this image`), {
				value: {
					src: u ? s : "",
					alt: d
				},
				errors: o
			};
		}
		case "link": {
			let t = n && typeof n == "object" ? n : {};
			return {
				value: {
					label: r.sanitize.text(String(t.label ?? "")).replace(/\s+/g, " ").trim().slice(0, S(e.labelMax)),
					href: b(t.href)
				},
				errors: o
			};
		}
		case "choice": {
			let t = e.options ?? [];
			return {
				value: t.includes(n) ? n : e.default ?? t[0] ?? "",
				errors: o
			};
		}
		case "icon": {
			let t = e.options ?? [];
			return {
				value: t.includes(n) ? n : t[0] ?? "",
				errors: o
			};
		}
		case "number": {
			let t = Number(n), r = e.min ?? 0, i = e.maxValue ?? 1e9;
			return {
				value: Number.isFinite(t) ? Math.min(i, Math.max(r, t)) : r,
				errors: o
			};
		}
		case "youtube": {
			let e = String(n ?? "").trim().slice(0, 300);
			return i === "publish" && !t(e) && o.push(`${a.split(".")[0]}: one of the videos needs a YouTube link. Paste it, or remove that video.`), {
				value: e,
				errors: o
			};
		}
		case "url": return {
			value: b(n),
			errors: o
		};
		case "list": {
			let t = Array.isArray(n) ? n.slice(0, e.max) : [];
			return i === "publish" && t.length < e.min && o.push(`${a}: needs at least ${e.min} item${e.min === 1 ? "" : "s"}`), {
				value: t.map((t, n) => {
					let s = w(e.item, t, r, i, `${a} #${n + 1}`);
					return o.push(...s.errors), s.value;
				}),
				errors: o
			};
		}
		case "group": {
			let t = n && typeof n == "object" ? n : {}, s = {};
			for (let [n, c] of Object.entries(e.fields)) {
				let e = w(c, t[n], r, i, `${a}.${n}`);
				s[n] = e.value, o.push(...e.errors);
			}
			return {
				value: s,
				errors: o
			};
		}
		default: return {
			value: null,
			errors: [`${a}: unknown field type`]
		};
	}
}
function T(e, t, n, r, i) {
	let a = [], o = Array.isArray(e?.blocks) ? e.blocks : [];
	o.length > 40 && a.push("A page can have at most 40 sections.");
	let s = /* @__PURE__ */ new Set(), c = {}, l = [];
	for (let e of o.slice(0, 40)) {
		let i = t[e?.type];
		if (!i) continue;
		let o = typeof e.id == "string" && /^[a-z0-9_-]{1,60}$/i.test(e.id) ? e.id : null;
		if ((!o || s.has(o)) && (o = C(e.type)), s.add(o), c[e.type] = (c[e.type] ?? 0) + 1, i.maxCopies && c[e.type] > i.maxCopies) {
			a.push(`"${i.label}" can only be used ${i.maxCopies} time${i.maxCopies === 1 ? "" : "s"}.`);
			continue;
		}
		if (i.locked) {
			l.push({
				id: o,
				type: e.type,
				hidden: !1,
				userAdded: !1,
				data: {}
			});
			continue;
		}
		let u = e.data && typeof e.data == "object" && Object.keys(e.data).length > 0, d = w(x(i.fields), u ? {
			...i.defaults,
			...e.data
		} : i.defaults, n, r, i.label);
		a.push(...d.errors), l.push({
			id: o,
			type: e.type,
			hidden: !i.required && !!e.hidden,
			userAdded: !!e.userAdded,
			data: d.value
		});
	}
	if (i) {
		let e = i.blocks.filter((e) => t[e.type]?.locked).map((e) => e.id), n = l.filter((e) => t[e.type]?.locked).map((e) => e.id);
		JSON.stringify(e) !== JSON.stringify(n) && a.push("Protected sections (forms, booking, and similar) cannot be changed.");
	}
	if (i) for (let e of i.blocks) t[e.type]?.required && !l.some((t) => t.type === e.type) && a.push(`"${t[e.type].label}" is required and cannot be removed.`);
	return {
		page: { blocks: l },
		errors: a
	};
}
// site-editor/client/sanitize.js
var E = /* @__PURE__ */ new Set([
	"script",
	"style",
	"iframe",
	"object",
	"embed",
	"noscript",
	"template",
	"svg",
	"math",
	"form",
	"input",
	"textarea",
	"select",
	"button",
	"link",
	"meta",
	"base",
	"title",
	"head"
]), D = /* @__PURE__ */ new Set([
	"p",
	"div",
	"li",
	"h1",
	"h2",
	"h3",
	"h4",
	"h5",
	"h6",
	"tr",
	"blockquote",
	"section",
	"article"
]);
function O(e, t) {
	let n = t.createDocumentFragment(), r = [...e.childNodes];
	return r.forEach((e, i) => {
		if (e.nodeType === 3) {
			n.appendChild(t.createTextNode(e.textContent));
			return;
		}
		if (e.nodeType !== 1) return;
		let a = e.tagName.toLowerCase();
		if (E.has(a)) return;
		if (a === "br") {
			n.appendChild(t.createElement("br"));
			return;
		}
		let o = O(e, t);
		if (v.includes(a)) {
			let r = t.createElement(a);
			if (a === "a") {
				let t = b(e.getAttribute("href"));
				t && (r.setAttribute("href", t), /^https?:/i.test(t) && (r.setAttribute("target", "_blank"), r.setAttribute("rel", "noopener noreferrer")));
			}
			r.appendChild(o), n.appendChild(r);
		} else n.appendChild(o), D.has(a) && i < r.length - 1 && n.appendChild(t.createElement("br"));
	}), n;
}
var k = {
	text: function(e) {
		let t = document.createElement("template");
		return t.innerHTML = String(e ?? ""), t.content.textContent ?? "";
	},
	rich: function(e) {
		let t = document.createElement("template");
		t.innerHTML = String(e ?? "");
		let n = document.createElement("div");
		return n.appendChild(O(t.content, document)), n.innerHTML;
	}
}, A = {
	"home-you-can-love-each-other-and-st": {
		label: "Top banner",
		description: "12 texts, 1 button or link, 1 photo",
		maxCopies: 1,
		required: !1,
		fields: {
			ff4ebdc: {
				type: "richtext",
				label: "Main heading: “You can love each other and…”",
				max: 300
			},
			f439618: {
				type: "text",
				label: "Paragraph: “Whether you came as a couple or…”",
				max: 240,
				multiline: !0,
				direct: !1
			},
			f58b061: {
				type: "text",
				label: "Paragraph: “Which sounds like you?”",
				max: 60,
				multiline: !0,
				direct: !1
			},
			f83a298: {
				type: "text",
				label: "Text: “We are a couple”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f9087c4: {
				type: "text",
				label: "Text: “Start together”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fa520e7: {
				type: "text",
				label: "Text: “I am on my own”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fea5b64: {
				type: "text",
				label: "Text: “Start with Thomas, one on one”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fcc9dba: {
				type: "text",
				label: "Text: “We’re just getting started”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f3ff484: {
				type: "text",
				label: "Text: “Together less than 5 years”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f6fa73c: {
				type: "link",
				label: "Link: “Or schedule a complimentary…”",
				labelMax: 71
			},
			fdaf8cb: {
				type: "text",
				label: "Paragraph: “The first conversation is free,…”",
				max: 242,
				multiline: !0,
				direct: !1
			},
			f39f4a1: {
				type: "image",
				label: "Photo 1",
				decorative: !0
			},
			fc01deb: {
				type: "text",
				label: "Paragraph: “Direct, compassionate, insightful”",
				max: 60,
				multiline: !0,
				direct: !0
			},
			fbb172c: {
				type: "text",
				label: "Text: “How clients describe Thomas”",
				max: 60,
				multiline: !1,
				direct: !1
			}
		},
		defaults: {
			ff4ebdc: "You can love each other and <em>still feel miles apart.</em>",
			f439618: "Whether you came as a couple or on your own, this is a place to start. Thomas Kuster has helped people through exactly this for thirty years.",
			f58b061: "Which sounds like you?",
			f83a298: "We are a couple",
			f9087c4: "Start together",
			fa520e7: "I am on my own",
			fea5b64: "Start with Thomas, one on one",
			fcc9dba: "We’re just getting started",
			f3ff484: "Together less than 5 years",
			f6fa73c: {
				label: "Or schedule a complimentary session now",
				href: "https://thestagesoflove.as.me/?appointmentType=18096655"
			},
			fdaf8cb: "The first conversation is free, by Zoom or FaceTime or in person in San Francisco. No pressure, no obligation. Thomas replies within 24 hours.",
			f39f4a1: {
				src: "/assets/photos/couple-cooking.jpg",
				alt: ""
			},
			fc01deb: "Direct, compassionate, insightful",
			fbb172c: "How clients describe Thomas"
		}
	},
	"home-welcome": {
		label: "Hear it from Thomas first.",
		description: "3 texts, 1 button or link, 1 list you can add to",
		maxCopies: 1,
		required: !1,
		fields: {
			fce7771: {
				type: "text",
				label: "Paragraph: “A minute with Thomas”",
				max: 60,
				multiline: !0,
				direct: !1
			},
			fa9aa5e: {
				type: "richtext",
				label: "Section heading: “Hear it from Thomas first.”",
				max: 300
			},
			fc93777: {
				type: "text",
				label: "Paragraph: “Before you book anything, spend…”",
				max: 145,
				multiline: !0,
				direct: !1
			},
			ff3cac3: {
				type: "link",
				label: "Button: “Schedule a complimentary session”",
				labelMax: 58
			},
			"list-shorts": {
				type: "list",
				label: "Videos",
				min: 0,
				max: 60,
				blank: {
					video: "",
					name: ""
				},
				item: {
					type: "group",
					fields: {
						video: {
							type: "youtube",
							label: "YouTube link"
						},
						name: {
							type: "text",
							label: "Name shown on the video",
							max: 60
						}
					}
				}
			}
		},
		defaults: {
			fce7771: "A minute with Thomas",
			fa9aa5e: "Hear it from <em>Thomas</em> first.",
			fc93777: "Before you book anything, spend a minute with him. Pick the one that sounds like you.",
			ff3cac3: {
				label: "Schedule a complimentary session",
				href: "https://thestagesoflove.as.me/?appointmentType=18096655"
			},
			"list-shorts": [{
				video: "https://youtu.be/5bjcmM42ROQ",
				name: "For couples"
			}, {
				video: "https://youtu.be/Z08lvF4YTCw",
				name: "Here on your own?"
			}]
		}
	},
	"home-loop": {
		label: "It is exhausting to have the…",
		description: "6 texts",
		maxCopies: 1,
		required: !1,
		fields: {
			feb6628: {
				type: "text",
				label: "Section heading: “It is exhausting to have the…”",
				max: 106,
				multiline: !1,
				direct: !1
			},
			fe1f9cf: {
				type: "text",
				label: "Paragraph: “When communication breaks down,…”",
				max: 244,
				multiline: !0,
				direct: !1
			},
			f77bab2: {
				type: "text",
				label: "Paragraph: “If you are here because your…”",
				max: 237,
				multiline: !0,
				direct: !1
			},
			f132406: {
				type: "richtext",
				label: "List item: “Talking without being heard.…”",
				max: 300
			},
			fbe6b1a: {
				type: "richtext",
				label: "List item: “Understanding without changing.…”",
				max: 300
			},
			f164c7f: {
				type: "richtext",
				label: "List item: “Wanting closeness, getting…”",
				max: 300
			}
		},
		defaults: {
			feb6628: "It is exhausting to have the same argument in different fonts.",
			fe1f9cf: "When communication breaks down, it is rarely because you do not care enough. It is because the habits between you have taken the driver’s seat.",
			f77bab2: "If you are here because your partner asked, that is fine. Thomas does not take sides, and nobody has to confess anything on the first call.",
			f132406: "<strong>Talking without being heard.</strong> Conversations end in defensive walls or one of you going quiet.",
			fbe6b1a: "<strong>Understanding without changing.</strong> You know the history behind the disagreement and still can’t stop it in the moment.",
			f164c7f: "<strong>Wanting closeness, getting friction.</strong> You reach for each other and end up feeling further apart."
		}
	},
	"home-different": {
		label: "Have a different conversation,…",
		description: "3 texts, 1 photo",
		maxCopies: 1,
		required: !1,
		fields: {
			f9496b8: {
				type: "text",
				label: "Section heading: “Have a different conversation,…”",
				max: 130,
				multiline: !1,
				direct: !1
			},
			f05d1cc: {
				type: "text",
				label: "Paragraph: “This is not about deciding who…”",
				max: 351,
				multiline: !0,
				direct: !1
			},
			f84a2f1: {
				type: "text",
				label: "Paragraph: “You don’t need a perfect…”",
				max: 347,
				multiline: !0,
				direct: !1
			},
			f58c063: {
				type: "image",
				label: "Photo: An older couple laughing…",
				decorative: !1
			}
		},
		defaults: {
			f9496b8: "Have a different conversation, not another version of the same disagreement.",
			f05d1cc: "This is not about deciding who is right and who is wrong. It is about seeing what is actually happening between you, finding what each of you truly longs for, and learning to choose one another differently.",
			f84a2f1: "You don’t need a perfect relationship. You need a new way forward. Thomas will not diagnose you, label you, or take a side. He is an Educator and Coach, and he is honest with you in a way that feels kind.",
			f58c063: {
				src: "/assets/photos/couple-bench.jpg",
				alt: "An older couple laughing together on a bench"
			}
		}
	},
	"home-thomas": {
		label: "Meet Thomas.",
		description: "4 texts, 1 button or link, 1 photo",
		maxCopies: 1,
		required: !1,
		fields: {
			f9e80ed: {
				type: "image",
				label: "Photo: Thomas Kuster smiling",
				decorative: !1
			},
			fdb19cc: {
				type: "text",
				label: "Section heading: “Meet Thomas.”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f59f976: {
				type: "text",
				label: "Paragraph: “For more than 30 years, Thomas…”",
				max: 400,
				multiline: !0,
				direct: !1
			},
			f1b339f: {
				type: "richtext",
				label: "Quote: “The relationship becomes the…”",
				max: 300
			},
			f72b456: {
				type: "text",
				label: "Paragraph: “Clients tend to describe him…”",
				max: 131,
				multiline: !0,
				direct: !1
			},
			fe3ac1e: {
				type: "link",
				label: "Link: “Learn more about Thomas”",
				labelMax: 42
			}
		},
		defaults: {
			f9e80ed: {
				src: "/assets/thomas-headshot.jpg",
				alt: "Thomas Kuster smiling"
			},
			fdb19cc: "Meet Thomas.",
			f59f976: "For more than 30 years, Thomas has helped people understand themselves, their relationships, and the patterns that keep them from the love they want. He has coached couples since 1995 and designed more than 25 programs, including The Seven Stages of Love and The Date Night Project.",
			f1b339f: "The relationship becomes the classroom.<br>The individual becomes the student.<br>Life becomes the practice.",
			f72b456: "Clients tend to describe him the same way: direct, compassionate, insightful.",
			fe3ac1e: {
				label: "Learn more about Thomas",
				href: "/about.html"
			}
		}
	},
	"home-stories": {
		label: "What couples say after.",
		description: "7 texts, 2 buttons or links, 1 list you can add to",
		maxCopies: 1,
		required: !1,
		fields: {
			f631af6: {
				type: "text",
				label: "Section heading: “What couples say after.”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f1ef1d0: {
				type: "text",
				label: "Quote: “After 9 years I took my partner…”",
				max: 390,
				multiline: !0,
				direct: !1
			},
			f3d467f: {
				type: "text",
				label: "Caption: “David”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fe333fb: {
				type: "text",
				label: "Quote: “Under his watch, we’ve formed…”",
				max: 174,
				multiline: !0,
				direct: !1
			},
			f46ffd2: {
				type: "text",
				label: "Caption: “Alan and Ronda”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f80970f: {
				type: "text",
				label: "Quote: “Because of him, we were able to…”",
				max: 172,
				multiline: !0,
				direct: !1
			},
			f23d4de: {
				type: "text",
				label: "Caption: “George and Cindy”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			"list-videos": {
				type: "list",
				label: "Videos",
				min: 0,
				max: 60,
				blank: {
					video: "",
					name: ""
				},
				item: {
					type: "group",
					fields: {
						video: {
							type: "youtube",
							label: "YouTube link"
						},
						name: {
							type: "text",
							label: "Name shown on the video",
							max: 60
						}
					}
				}
			},
			f41eaf9: {
				type: "link",
				label: "Link: “Read and watch more couples”",
				labelMax: 49
			},
			f4e65b9: {
				type: "link",
				label: "Button: “Start with a free conversation”",
				labelMax: 54
			}
		},
		defaults: {
			f631af6: "What couples say after.",
			f1ef1d0: "After 9 years I took my partner to dinner intending to end our relationship. Four years later we were married. We recently celebrated our 24th anniversary. This breakthrough is due to the relationship coaching provided by Thomas.",
			f3d467f: "David",
			fe333fb: "Under his watch, we’ve formed an amazing marriage based on extraordinary love, respect, and integrity.",
			f46ffd2: "Alan and Ronda",
			f80970f: "Because of him, we were able to focus on what was truly important and from that, we chose each other.",
			f23d4de: "George and Cindy",
			"list-videos": [
				{
					video: "https://youtu.be/kOgyTx9Muac",
					name: "Jim and Cathy"
				},
				{
					video: "https://youtu.be/kjiZ-4Sqgyo",
					name: "Antonia and Cliff"
				},
				{
					video: "https://youtu.be/8lCYrTJVPaM",
					name: "Brandon and Megan"
				}
			],
			f41eaf9: {
				label: "Read and watch more couples",
				href: "/testimonials.html"
			},
			f4e65b9: {
				label: "Start with a free conversation",
				href: "https://thestagesoflove.as.me/?appointmentType=18096655"
			}
		}
	},
	"home-session": {
		label: "The first step is just a…",
		description: "3 texts, 1 button or link, 1 photo",
		maxCopies: 1,
		required: !1,
		fields: {
			f8e2d1b: {
				type: "image",
				label: "Photo: Thomas Kuster smiling",
				decorative: !1
			},
			fec6bcd: {
				type: "text",
				label: "Section heading: “The first step is just a…”",
				max: 65,
				multiline: !1,
				direct: !1
			},
			f3fb1e8: {
				type: "text",
				label: "Paragraph: “In your complimentary session…”",
				max: 385,
				multiline: !0,
				direct: !1
			},
			f063f78: {
				type: "richtext",
				label: "Paragraph: “There is no pressure and no…”",
				max: 300
			},
			ff3cac3: {
				type: "link",
				label: "Button: “Schedule a complimentary session”",
				labelMax: 58
			}
		},
		defaults: {
			f8e2d1b: {
				src: "/assets/photos/thomas-smile.jpg",
				alt: "Thomas Kuster smiling"
			},
			fec6bcd: "The first step is just a conversation.",
			f3fb1e8: "In your complimentary session you talk with Thomas about what is happening, what you would like to change, and whether working together feels like the right fit. You can meet by Zoom or FaceTime, or in person in San Francisco.",
			f063f78: "<strong>There is no pressure and no obligation.</strong> If it is not right for you, you walk away with a clearer picture of what is going on.",
			ff3cac3: {
				label: "Schedule a complimentary session",
				href: "https://thestagesoflove.as.me/?appointmentType=18096655"
			}
		}
	},
	"home-couples": {
		label: "Couples coaching, clearly priced.",
		description: "12 texts, 1 button or link",
		maxCopies: 1,
		required: !1,
		fields: {
			f8e174e: {
				type: "richtext",
				label: "Section heading: “Couples coaching, clearly priced.”",
				max: 300
			},
			f57fce0: {
				type: "text",
				label: "Paragraph: “Sessions are used in 15-minute…”",
				max: 317,
				multiline: !0,
				direct: !1
			},
			f28af17: {
				type: "text",
				label: "Sub-heading: “Basic”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			ff95067: {
				type: "text",
				label: "Paragraph: “Six sessions, 240 minutes. For…”",
				max: 143,
				multiline: !0,
				direct: !1
			},
			fb5438b: {
				type: "text",
				label: "Text: “$995”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f474bfd: {
				type: "text",
				label: "Sub-heading: “Deluxe”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f07a038: {
				type: "text",
				label: "Paragraph: “Twelve sessions, 480 minutes,…”",
				max: 220,
				multiline: !0,
				direct: !1
			},
			f395d30: {
				type: "text",
				label: "Text: “$1,595”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fc513d1: {
				type: "text",
				label: "Sub-heading: “Relationship ReFresh”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f27c5f3: {
				type: "text",
				label: "Paragraph: “A structured 90 days of private…”",
				max: 215,
				multiline: !0,
				direct: !1
			},
			f7c6fad: {
				type: "text",
				label: "Text: “$2,500”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f794de9: {
				type: "link",
				label: "Button: “Talk it over with Thomas first”",
				labelMax: 54
			},
			f0cc009: {
				type: "richtext",
				label: "Paragraph: “Coming on your own? Thomas…”",
				max: 300
			}
		},
		defaults: {
			f8e174e: "Couples coaching, <em>clearly priced.</em>",
			f57fce0: "Sessions are used in 15-minute pieces, and minutes never expire, so you can spend them the way your relationship needs. Start with a complimentary conversation and see if it feels right.",
			f28af17: "Basic",
			ff95067: "Six sessions, 240 minutes. For couples ready to move past the problem of the moment.",
			fb5438b: "$995",
			f474bfd: "Deluxe",
			f07a038: "Twelve sessions, 480 minutes, built on Partners for Life, Thomas’ original program. For couples ready for deeper, lasting change.",
			f395d30: "$1,595",
			fc513d1: "Relationship ReFresh",
			f27c5f3: "A structured 90 days of private coaching, guided conversations, assessments and practices, with up to 900 minutes of coaching.",
			f7c6fad: "$2,500",
			f794de9: {
				label: "Talk it over with Thomas first",
				href: "https://thestagesoflove.as.me/?appointmentType=18096655"
			},
			f0cc009: "Coming on your own? <a href=\"individuals.html\">Thomas works with individuals too</a>. Everyone is welcome, whatever your faith or none, and whoever you love."
		}
	},
	"home-quiz": {
		label: "Not ready to book? Try the free…",
		description: "5 texts, 1 button or link",
		maxCopies: 1,
		required: !1,
		fields: {
			f82c153: {
				type: "text",
				label: "Section heading: “Not ready to book? Try the free…”",
				max: 89,
				multiline: !1,
				direct: !1
			},
			f9d0d06: {
				type: "text",
				label: "Paragraph: “Eight questions, about five…”",
				max: 318,
				multiline: !0,
				direct: !1
			},
			feef963: {
				type: "link",
				label: "Button: “Take the free questionnaire”",
				labelMax: 49
			},
			f478ebc: {
				type: "text",
				label: "List item: “Stuck in the same disagreement”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fb85418: {
				type: "text",
				label: "List item: “Close, but running on autopilot”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f2e03be: {
				type: "text",
				label: "List item: “Ready to start something new…”",
				max: 63,
				multiline: !1,
				direct: !1
			}
		},
		defaults: {
			f82c153: "Not ready to book? Try the free questionnaire first.",
			f9d0d06: "Eight questions, about five minutes. This isn’t a test. There is no score and nobody is graded. You’ll see which of three descriptions is closest to you, right away, with no email needed.",
			feef963: {
				label: "Take the free questionnaire",
				href: "/quiz.html"
			},
			f478ebc: "Stuck in the same disagreement",
			fb85418: "Close, but running on autopilot",
			f2e03be: "Ready to start something new together"
		}
	},
	"home-books": {
		label: "Books by Thomas Kuster",
		description: "2 texts, 1 button or link, 1 list you can add to",
		maxCopies: 1,
		required: !1,
		fields: {
			f9349b2: {
				type: "text",
				label: "Section heading: “Books by Thomas Kuster”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f39dcb2: {
				type: "link",
				label: "Link: “See all books”",
				labelMax: 40
			},
			"list-shelf": {
				type: "list",
				label: "Books",
				min: 0,
				max: 60,
				blank: {
					title: "",
					cover: {
						src: "",
						alt: ""
					},
					url: ""
				},
				item: {
					type: "group",
					fields: {
						title: {
							type: "text",
							label: "Title",
							max: 120
						},
						cover: {
							type: "image",
							label: "Cover picture",
							decorative: !0
						},
						url: {
							type: "url",
							label: "Where it goes"
						}
					}
				}
			},
			f2f04f1: {
				type: "richtext",
				label: "Paragraph: “Looking for a night out that…”",
				max: 300
			}
		},
		defaults: {
			f9349b2: "Books by Thomas Kuster",
			f39dcb2: {
				label: "See all books",
				href: "/books.html"
			},
			"list-shelf": [
				{
					title: "Love Sparks: Igniting Relationships",
					cover: {
						src: "/assets/cover-lovesparks.jpg",
						alt: "Love Sparks by Thomas Kuster"
					},
					url: "https://www.amazon.com/dp/B0GC7TD2PQ?tag=TKuster104-20"
				},
				{
					title: "The 7 Habits of a Breathtaking Relationship",
					cover: {
						src: "/assets/cover-ebook.jpg",
						alt: "The 7 Habits of a Breathtaking Relationship"
					},
					url: "https://www.amazon.com/7-Habits-Breathtaking-Relationship-ebook/dp/B0971ZJHZX?tag=TKuster104-20"
				},
				{
					title: "The Heart Path",
					cover: {
						src: "/assets/cover-heartpath.jpg",
						alt: "The Heart Path by Thomas Kuster"
					},
					url: "/books.html"
				},
				{
					title: "Relationship Refresh",
					cover: {
						src: "/assets/cover-rr.jpg",
						alt: "Relationship Refresh by Thomas Kuster"
					},
					url: "https://www.amazon.com/Relationship-Refresh-Achieve-Deepest-Experience-ebook/dp/B09GCG4ZQW?tag=TKuster104-20"
				}
			],
			f2f04f1: "Looking for a night out that actually brings you closer? <a href=\"datenight.html\">See The Date Night Project</a>."
		}
	},
	"home-contact": {
		label: "What does your heart truly long…",
		description: "3 texts, 1 button or link",
		maxCopies: 1,
		required: !1,
		fields: {
			f9fbd2f: {
				type: "text",
				label: "Section heading: “What does your heart truly long…”",
				max: 62,
				multiline: !1,
				direct: !1
			},
			f5622d7: {
				type: "text",
				label: "Paragraph: “If you don’t yet know, that is…”",
				max: 138,
				multiline: !0,
				direct: !1
			},
			ff3cac3: {
				type: "link",
				label: "Button: “Schedule a complimentary session”",
				labelMax: 58
			},
			f1c62ff: {
				type: "richtext",
				label: "Paragraph: “Or call 916-459-5704, or write…”",
				max: 300
			}
		},
		defaults: {
			f9fbd2f: "What does your heart truly long for?",
			f5622d7: "If you don’t yet know, that is a good place to begin. Thomas will meet you there.",
			ff3cac3: {
				label: "Schedule a complimentary session",
				href: "https://thestagesoflove.as.me/?appointmentType=18096655"
			},
			f1c62ff: "Or call 916-459-5704, or write <a href=\"mailto:TheStagesofLove@gmail.com\">TheStagesofLove@gmail.com</a>. Thomas replies within 24 hours."
		}
	},
	"couples-couples-coaching-with-thomas-k": {
		label: "Top banner",
		description: "3 texts, 2 buttons or links, 1 photo",
		maxCopies: 1,
		required: !1,
		fields: {
			f04be35: {
				type: "richtext",
				label: "Main heading: “Couples coaching with Thomas…”",
				max: 300
			},
			f0686e1: {
				type: "text",
				label: "Paragraph: “For couples who love each…”",
				max: 201,
				multiline: !0,
				direct: !1
			},
			ff3cac3: {
				type: "link",
				label: "Button: “Schedule a complimentary session”",
				labelMax: 58
			},
			feb99e8: {
				type: "link",
				label: "Link: “See the packages”",
				labelMax: 40
			},
			f575ab7: {
				type: "text",
				label: "Paragraph: “The first conversation is free.…”",
				max: 155,
				multiline: !0,
				direct: !1
			},
			f3e59b7: {
				type: "image",
				label: "Photo: A couple laughing together over…",
				decorative: !1
			}
		},
		defaults: {
			f04be35: "Couples coaching with <em>Thomas Kuster</em>",
			f0686e1: "For couples who love each other, AND still end up feeling stuck. Honest, kind and practical, with clear pricing below.",
			ff3cac3: {
				label: "Schedule a complimentary session",
				href: "https://thestagesoflove.as.me/?appointmentType=18096655"
			},
			feb99e8: {
				label: "See the packages",
				href: "#packages"
			},
			f575ab7: "The first conversation is free. No pressure, no obligation. Thomas replies within 24 hours.",
			f3e59b7: {
				src: "/assets/photos/couple-window-coffee.jpg",
				alt: "A couple laughing together over coffee by a window"
			}
		}
	},
	"couples-you-might-be-here-if": {
		label: "You might be here if…",
		description: "5 texts, 1 photo",
		maxCopies: 1,
		required: !1,
		fields: {
			f9efb43: {
				type: "text",
				label: "Section heading: “You might be here if…”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			ffda0ad: {
				type: "richtext",
				label: "List item: “You talk without being heard.…”",
				max: 300
			},
			f3a11dc: {
				type: "richtext",
				label: "List item: “You understand the pattern and…”",
				max: 300
			},
			f1a5c74: {
				type: "richtext",
				label: "List item: “You want closeness and get…”",
				max: 300
			},
			f77bab2: {
				type: "text",
				label: "Paragraph: “If you are here because your…”",
				max: 237,
				multiline: !0,
				direct: !1
			},
			f96f2d4: {
				type: "image",
				label: "Photo: A couple sitting on a…",
				decorative: !1
			}
		},
		defaults: {
			f9efb43: "You might be here if…",
			ffda0ad: "<strong>You talk without being heard.</strong> Conversations end in defensive walls or one of you going quiet.",
			f3a11dc: "<strong>You understand the pattern and still can’t stop it.</strong> You know the history behind the disagreement and repeat it in the moment.",
			f1a5c74: "<strong>You want closeness and get friction.</strong> You reach for each other and end up feeling further apart.",
			f77bab2: "If you are here because your partner asked, that is fine. Thomas does not take sides, and nobody has to confess anything on the first call.",
			f96f2d4: {
				src: "/assets/photos/couple-stairs-talking.jpg",
				alt: "A couple sitting on a staircase, talking with coffee"
			}
		}
	},
	"couples-how-it-works": {
		label: "How it works.",
		description: "7 texts, 1 photo",
		maxCopies: 1,
		required: !1,
		fields: {
			f114d8a: {
				type: "text",
				label: "Section heading: “How it works.”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f758639: {
				type: "text",
				label: "Sub-heading: “A free conversation”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f3f4826: {
				type: "text",
				label: "Paragraph: “You tell Thomas what is…”",
				max: 274,
				multiline: !0,
				direct: !1
			},
			fb6c45d: {
				type: "text",
				label: "Sub-heading: “Choose a package”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f7ebbf6: {
				type: "text",
				label: "Paragraph: “Pick the one that suits where…”",
				max: 210,
				multiline: !0,
				direct: !1
			},
			f1dee4c: {
				type: "text",
				label: "Sub-heading: “Sessions at your pace”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fd3e56c: {
				type: "text",
				label: "Paragraph: “Sessions are used in 15-minute…”",
				max: 293,
				multiline: !0,
				direct: !1
			},
			f2fbb58: {
				type: "image",
				label: "Photo: A couple at their kitchen…",
				decorative: !1
			}
		},
		defaults: {
			f114d8a: "How it works.",
			f758639: "A free conversation",
			f3f4826: "You tell Thomas what is happening and what you would like to change. He tells you honestly what he sees, and you both decide whether it feels like the right fit.",
			fb6c45d: "Choose a package",
			f7ebbf6: "Pick the one that suits where you are, or talk it over with Thomas first. The prices are below, and there are no surprises.",
			f1dee4c: "Sessions at your pace",
			fd3e56c: "Sessions are used in 15-minute pieces, and minutes never expire, so you spend them the way your relationship needs. Meet by Zoom or FaceTime, or in person in San Francisco.",
			f2fbb58: {
				src: "/assets/photos/couple-kitchen-table.jpg",
				alt: "A couple at their kitchen table, talking and smiling"
			}
		}
	},
	"couples-k-band": {
		label: "Section",
		description: "1 text, 1 photo",
		maxCopies: 1,
		required: !1,
		fields: {
			f8c502a: {
				type: "image",
				label: "Photo: Two people holding hands beside…",
				decorative: !1
			},
			f457a6e: {
				type: "text",
				label: "Quote: “You don’t need a perfect…”",
				max: 113,
				multiline: !1,
				direct: !1
			}
		},
		defaults: {
			f8c502a: {
				src: "/assets/photos/holding-hands-lake.jpg",
				alt: "Two people holding hands beside a lake"
			},
			f457a6e: "You don’t need a perfect relationship. You need a new way forward."
		}
	},
	"couples-packages": {
		label: "Three ways to work together.",
		description: "15 texts, 1 button or link",
		maxCopies: 1,
		required: !1,
		fields: {
			fe5694a: {
				type: "text",
				label: "Section heading: “Three ways to work together.”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f857d6c: {
				type: "text",
				label: "Paragraph: “Every package starts the same…”",
				max: 160,
				multiline: !0,
				direct: !1
			},
			f28af17: {
				type: "text",
				label: "Sub-heading: “Basic”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			ff95067: {
				type: "text",
				label: "Paragraph: “Six sessions, 240 minutes. For…”",
				max: 143,
				multiline: !0,
				direct: !1
			},
			fb5438b: {
				type: "text",
				label: "Text: “$995”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f474bfd: {
				type: "text",
				label: "Sub-heading: “Deluxe”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f07a038: {
				type: "text",
				label: "Paragraph: “Twelve sessions, 480 minutes,…”",
				max: 220,
				multiline: !0,
				direct: !1
			},
			f395d30: {
				type: "text",
				label: "Text: “$1,595”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fc513d1: {
				type: "text",
				label: "Sub-heading: “Relationship ReFresh”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f27c5f3: {
				type: "text",
				label: "Paragraph: “A structured 90 days of private…”",
				max: 215,
				multiline: !0,
				direct: !1
			},
			f7c6fad: {
				type: "text",
				label: "Text: “$2,500”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f319c94: {
				type: "text",
				label: "Sub-heading: “Also offered”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fc4d4db: {
				type: "text",
				label: "Sub-heading: “Emotional Resolution”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fee05d3: {
				type: "richtext",
				label: "Paragraph: “A short, quiet session that…”",
				max: 305
			},
			fc63574: {
				type: "text",
				label: "Text: “$325”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f794de9: {
				type: "link",
				label: "Button: “Talk it over with Thomas first”",
				labelMax: 54
			}
		},
		defaults: {
			fe5694a: "Three ways to work together.",
			f857d6c: "Every package starts the same way: with a complimentary conversation to see if it feels right.",
			f28af17: "Basic",
			ff95067: "Six sessions, 240 minutes. For couples ready to move past the problem of the moment.",
			fb5438b: "$995",
			f474bfd: "Deluxe",
			f07a038: "Twelve sessions, 480 minutes, built on Partners for Life, Thomas’ original program. For couples ready for deeper, lasting change.",
			f395d30: "$1,595",
			fc513d1: "Relationship ReFresh",
			f27c5f3: "A structured 90 days of private coaching, guided conversations, assessments and practices, with up to 900 minutes of coaching.",
			f7c6fad: "$2,500",
			f319c94: "Also offered",
			fc4d4db: "Emotional Resolution",
			fee05d3: "A short, quiet session that helps the body let go of one stuck emotional reaction. One session with a follow-up, for individuals or partners. <a href=\"emotional-resolution.html\">Learn more about Emotional Resolution</a>",
			fc63574: "$325",
			f794de9: {
				label: "Talk it over with Thomas first",
				href: "https://thestagesoflove.as.me/?appointmentType=18096655"
			}
		}
	},
	"couples-a-map-for-what-is-happening-be": {
		label: "A map for what is happening…",
		description: "3 texts, 8 buttons or links, 1 photo",
		maxCopies: 1,
		required: !1,
		fields: {
			f489220: {
				type: "text",
				label: "Section heading: “A map for what is happening…”",
				max: 68,
				multiline: !1,
				direct: !1
			},
			f1449de: {
				type: "text",
				label: "Paragraph: “Thomas’ work is built on The…”",
				max: 363,
				multiline: !0,
				direct: !1
			},
			f672bc8: {
				type: "link",
				label: "Link: “H.I.G.H.”",
				labelMax: 40
			},
			f922cc0: {
				type: "link",
				label: "Link: “Coming Down”",
				labelMax: 40
			},
			f58fbe2: {
				type: "link",
				label: "Link: “Reality or Choice”",
				labelMax: 40
			},
			f489bed: {
				type: "link",
				label: "Link: “The Brain Dance”",
				labelMax: 40
			},
			f5b8acc: {
				type: "link",
				label: "Link: “Co-Creating”",
				labelMax: 40
			},
			f1f0570: {
				type: "link",
				label: "Link: “The Itch”",
				labelMax: 40
			},
			fa806e7: {
				type: "link",
				label: "Link: “The Awakening”",
				labelMax: 40
			},
			f5684ff: {
				type: "link",
				label: "Link: “Read about all seven stages”",
				labelMax: 49
			},
			f967420: {
				type: "richtext",
				label: "Paragraph: “Thomas has coached couples…”",
				max: 300
			},
			f9a7bd0: {
				type: "image",
				label: "Photo: Thomas Kuster smiling, with his…",
				decorative: !1
			}
		},
		defaults: {
			f489220: "A map for what is happening between you.",
			f1449de: "Thomas’ work is built on The Seven Stages of Love, a method for the patterns, issues and behaviors that get in the way of being happy and keeping your peace of mind. Seeing where you are is often the first relief.",
			f672bc8: {
				label: "H.I.G.H.",
				href: "/seven-stages.html#high"
			},
			f922cc0: {
				label: "Coming Down",
				href: "/seven-stages.html#coming-down"
			},
			f58fbe2: {
				label: "Reality or Choice",
				href: "/seven-stages.html#reality-or-choice"
			},
			f489bed: {
				label: "The Brain Dance",
				href: "/seven-stages.html#brain-dance"
			},
			f5b8acc: {
				label: "Co-Creating",
				href: "/seven-stages.html#co-creating"
			},
			f1f0570: {
				label: "The Itch",
				href: "/seven-stages.html#the-itch"
			},
			fa806e7: {
				label: "The Awakening",
				href: "/seven-stages.html#awakening"
			},
			f5684ff: {
				label: "Read about all seven stages",
				href: "/seven-stages.html"
			},
			f967420: "Thomas has coached couples since 1995. <a href=\"about.html\">More about Thomas</a>",
			f9a7bd0: {
				src: "/assets/photos/thomas-garden.jpg",
				alt: "Thomas Kuster smiling, with his arms around a friend, in a garden at dusk"
			}
		}
	},
	"couples-good-questions": {
		label: "Good questions.",
		description: "13 texts, 1 photo",
		maxCopies: 1,
		required: !1,
		fields: {
			fed4d32: {
				type: "image",
				label: "Photo: A couple walking hand in hand…",
				decorative: !1
			},
			f5d09ae: {
				type: "text",
				label: "Section heading: “Good questions.”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f9aa909: {
				type: "text",
				label: "Question: “Is this therapy?”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f08c521: {
				type: "text",
				label: "Answer: “No. Thomas is an Educator and…”",
				max: 400,
				multiline: !0,
				direct: !1
			},
			f3aab96: {
				type: "text",
				label: "Question: “Do we both have to come?”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f57d09d: {
				type: "richtext",
				label: "Answer: “Many couples come together. If…”",
				max: 300
			},
			f829e31: {
				type: "text",
				label: "Question: “Do the minutes really never…”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f72ca63: {
				type: "text",
				label: "Answer: “Sessions are used in 15-minute…”",
				max: 203,
				multiline: !0,
				direct: !1
			},
			f69a524: {
				type: "text",
				label: "Question: “Where do we meet?”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fbab2e3: {
				type: "text",
				label: "Answer: “By Zoom or FaceTime, or in…”",
				max: 87,
				multiline: !0,
				direct: !1
			},
			f5d5c49: {
				type: "text",
				label: "Question: “Who is welcome?”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f211127: {
				type: "text",
				label: "Answer: “Everyone, whatever your faith…”",
				max: 102,
				multiline: !0,
				direct: !1
			},
			f3d967b: {
				type: "text",
				label: "Question: “What happens in the free…”",
				max: 65,
				multiline: !1,
				direct: !1
			},
			f35a462: {
				type: "text",
				label: "Answer: “You talk with Thomas about what…”",
				max: 369,
				multiline: !0,
				direct: !1
			}
		},
		defaults: {
			fed4d32: {
				src: "/assets/photos/couple-beach-sunset.jpg",
				alt: "A couple walking hand in hand on a beach at sunset"
			},
			f5d09ae: "Good questions.",
			f9aa909: "Is this therapy?",
			f08c521: "No. Thomas is an Educator and Coach; this work is not a substitute for mental health care. He will not diagnose you, label you or take a side. If you are in an unsafe situation, please call the National Domestic Violence Hotline at 1-800-799-7233.",
			f3aab96: "Do we both have to come?",
			f57d09d: "Many couples come together. If your partner is not sure yet, you can start on your own. <a href=\"individuals.html\">Thomas works with individuals too</a>.",
			f829e31: "Do the minutes really never expire?",
			f72ca63: "Sessions are used in 15-minute pieces, and minutes never expire, so you can spend them the way your relationship needs.",
			f69a524: "Where do we meet?",
			fbab2e3: "By Zoom or FaceTime, or in person in San Francisco.",
			f5d5c49: "Who is welcome?",
			f211127: "Everyone, whatever your faith or none, and whoever you love.",
			f3d967b: "What happens in the free conversation?",
			f35a462: "You talk with Thomas about what is happening, what you would like to change, and whether working together feels like the right fit. If it is not right for you, you walk away with a clearer picture of what is going on."
		}
	},
	"couples-start-with-a-conversation": {
		label: "Start with a conversation.",
		description: "3 texts, 1 button or link",
		maxCopies: 1,
		required: !1,
		fields: {
			fca16c1: {
				type: "text",
				label: "Section heading: “Start with a conversation.”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f624031: {
				type: "text",
				label: "Paragraph: “It is free, and you will know…”",
				max: 104,
				multiline: !0,
				direct: !1
			},
			ff3cac3: {
				type: "link",
				label: "Button: “Schedule a complimentary session”",
				labelMax: 58
			},
			f1c62ff: {
				type: "richtext",
				label: "Paragraph: “Or call 916-459-5704, or write…”",
				max: 300
			}
		},
		defaults: {
			fca16c1: "Start with a conversation.",
			f624031: "It is free, and you will know more afterward than you do now.",
			ff3cac3: {
				label: "Schedule a complimentary session",
				href: "https://thestagesoflove.as.me/?appointmentType=18096655"
			},
			f1c62ff: "Or call 916-459-5704, or write <a href=\"mailto:TheStagesofLove@gmail.com\">TheStagesofLove@gmail.com</a>. Thomas replies within 24 hours."
		}
	},
	"new-couples-in-the-beginning": {
		label: "Top banner",
		description: "3 texts, 1 button or link, 1 photo",
		maxCopies: 1,
		required: !1,
		fields: {
			f794054: {
				type: "text",
				label: "Main heading: “In the Beginning”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fd8414b: {
				type: "text",
				label: "Paragraph: “After the Love Cocktail”",
				max: 60,
				multiline: !0,
				direct: !1
			},
			fa42512: {
				type: "text",
				label: "Paragraph: “Falling in love may happen…”",
				max: 155,
				multiline: !0,
				direct: !1
			},
			ff3cac3: {
				type: "link",
				label: "Button: “Schedule a complimentary session”",
				labelMax: 58
			},
			f0dd8d1: {
				type: "image",
				label: "Photo: A young couple dancing on a…",
				decorative: !1
			}
		},
		defaults: {
			f794054: "In the Beginning",
			fd8414b: "After the Love Cocktail",
			fa42512: "Falling in love may happen naturally. Creating a love that lasts is something we can learn.",
			ff3cac3: {
				label: "Schedule a complimentary session",
				href: "https://thestagesoflove.as.me/?appointmentType=18096655"
			},
			f0dd8d1: {
				src: "/assets/photos/couple-dancing-woods.jpg",
				alt: "A young couple dancing on a path in the woods"
			}
		}
	},
	"new-couples-video": {
		label: "A word from Thomas.",
		description: "2 texts, 1 list you can add to",
		maxCopies: 1,
		required: !1,
		fields: {
			f5e4420: {
				type: "text",
				label: "Section heading: “A word from Thomas.”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f5c1ae6: {
				type: "text",
				label: "Paragraph: “Thomas’ video is coming soon.”",
				max: 60,
				multiline: !0,
				direct: !1
			},
			"list-videos": {
				type: "list",
				label: "Videos",
				min: 0,
				max: 60,
				blank: {
					video: "",
					name: ""
				},
				item: {
					type: "group",
					fields: {
						video: {
							type: "youtube",
							label: "YouTube link"
						},
						name: {
							type: "text",
							label: "Name shown on the video",
							max: 60
						}
					}
				}
			}
		},
		defaults: {
			f5e4420: "A word from Thomas.",
			f5c1ae6: "Thomas’ video is coming soon.",
			"list-videos": [{
				video: "https://youtu.be/wqcw67O685o",
				name: "In the Beginning"
			}]
		}
	},
	"new-couples-shift": {
		label: "Then something begins to shift.",
		description: "4 texts, 1 photo",
		maxCopies: 1,
		required: !1,
		fields: {
			f0249f6: {
				type: "text",
				label: "Section heading: “Then something begins to shift.”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fdd2cf6: {
				type: "text",
				label: "Paragraph: “In the beginning, everything…”",
				max: 272,
				multiline: !0,
				direct: !1
			},
			f58a8bb: {
				type: "text",
				label: "Paragraph: “As the honeymoon phase gives…”",
				max: 337,
				multiline: !0,
				direct: !1
			},
			f3b3ffa: {
				type: "text",
				label: "Paragraph: “This doesn’t necessarily mean…”",
				max: 206,
				multiline: !0,
				direct: !1
			},
			f8a77be: {
				type: "image",
				label: "Photo: A couple talking in their…",
				decorative: !1
			}
		},
		defaults: {
			f0249f6: "Then something begins to shift.",
			fdd2cf6: "In the beginning, everything seems effortless. You’re fascinated by each other, differences are intriguing, and finding time to be together is rarely a problem.",
			f58a8bb: "As the honeymoon phase gives way to everyday life, differences become more apparent, expectations emerge, and some of the very things that once attracted you to each other may begin to irritate you.",
			f3b3ffa: "This doesn’t necessarily mean something is wrong with your relationship. It may mean you’re entering a new stage of love.",
			f8a77be: {
				src: "/assets/photos/couple-breakfast.jpg",
				alt: "A couple talking in their kitchen over breakfast"
			}
		}
	},
	"new-couples-program": {
		label: "IN THE BEGINNING",
		description: "13 texts",
		maxCopies: 1,
		required: !1,
		fields: {
			f55f6ed: {
				type: "text",
				label: "Section heading: “IN THE BEGINNING”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f0e17d2: {
				type: "text",
				label: "Paragraph: “IN THE BEGINNING is a…”",
				max: 339,
				multiline: !0,
				direct: !1
			},
			fedeaf1: {
				type: "text",
				label: "Sub-heading: “Together, you will discover how…”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f221b56: {
				type: "text",
				label: "List item: “Understand each other’s Deepest…”",
				max: 67,
				multiline: !1,
				direct: !1
			},
			fdbed65: {
				type: "text",
				label: "List item: “Become a WE without losing the ME.”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fd20413: {
				type: "text",
				label: "List item: “Appreciate your differences…”",
				max: 116,
				multiline: !1,
				direct: !1
			},
			ff47c05: {
				type: "text",
				label: "List item: “Communicate honestly before…”",
				max: 102,
				multiline: !1,
				direct: !1
			},
			fae93dc: {
				type: "text",
				label: "List item: “Become each other’s safe place…”",
				max: 87,
				multiline: !1,
				direct: !1
			},
			f991b0e: {
				type: "text",
				label: "List item: “Recover quickly when things go…”",
				max: 68,
				multiline: !1,
				direct: !1
			},
			fa29e66: {
				type: "text",
				label: "List item: “Create something meaningful…”",
				max: 63,
				multiline: !1,
				direct: !1
			},
			fb94f55: {
				type: "text",
				label: "List item: “Keep discovering, courting and…”",
				max: 87,
				multiline: !1,
				direct: !1
			},
			f06462f: {
				type: "text",
				label: "Paragraph: “Each chapter includes an…”",
				max: 312,
				multiline: !0,
				direct: !1
			},
			fb6a3a0: {
				type: "text",
				label: "Paragraph: “The intention is not to hang on…”",
				max: 170,
				multiline: !0,
				direct: !1
			}
		},
		defaults: {
			f55f6ed: "IN THE BEGINNING",
			f0e17d2: "IN THE BEGINNING is a ten-chapter transformational program designed for couples who want to consciously create their relationship while it’s still young, rather than waiting until it needs repairing.",
			fedeaf1: "Together, you will discover how to:",
			f221b56: "Understand each other’s Deepest Desire.",
			fdbed65: "Become a WE without losing the ME.",
			fd20413: "Appreciate your differences rather than trying to change each other.",
			ff47c05: "Communicate honestly before little things become big things.",
			fae93dc: "Become each other’s safe place for self-expression.",
			f991b0e: "Recover quickly when things go sideways.",
			fa29e66: "Create something meaningful together.",
			fb94f55: "Keep discovering, courting and choosing each other.",
			f06462f: "Each chapter includes an approximately 15-minute video with Thomas Kuster, accompanied by a reflection worksheet and practical opportunities to apply what you’re discovering together.",
			fb6a3a0: "The intention is not to hang on to the honeymoon phase. It is to discover what’s possible beyond it."
		}
	},
	"new-couples-k-band": {
		label: "Section",
		description: "1 text, 1 photo",
		maxCopies: 1,
		required: !1,
		fields: {
			fed4d32: {
				type: "image",
				label: "Photo: A couple holding hands on the…",
				decorative: !1
			},
			f3be039: {
				type: "text",
				label: "Quote: “Don’t just fall in love. Learn…”",
				max: 82,
				multiline: !1,
				direct: !1
			}
		},
		defaults: {
			fed4d32: {
				src: "/assets/photos/couple-beach-sunset.jpg",
				alt: "A couple holding hands on the beach at sunset"
			},
			f3be039: "Don’t just fall in love. Learn how to create it."
		}
	},
	"new-couples-start": {
		label: "Ready when you are.",
		description: "1 text, 2 buttons or links",
		maxCopies: 1,
		required: !1,
		fields: {
			f161fa3: {
				type: "text",
				label: "Section heading: “Ready when you are.”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			ff3cac3: {
				type: "link",
				label: "Button: “Schedule a complimentary session”",
				labelMax: 58
			},
			f038e5b: {
				type: "link",
				label: "Link: “Already enrolled? Open the…”",
				labelMax: 74
			}
		},
		defaults: {
			f161fa3: "Ready when you are.",
			ff3cac3: {
				label: "Schedule a complimentary session",
				href: "https://thestagesoflove.as.me/?appointmentType=18096655"
			},
			f038e5b: {
				label: "Already enrolled? Open the Client Library",
				href: "/members.html"
			}
		}
	},
	"individuals-you-do-not-need-a-partner-in-t": {
		label: "Top banner",
		description: "4 texts, 2 buttons or links, 1 photo",
		maxCopies: 1,
		required: !1,
		fields: {
			ffeb7f3: {
				type: "text",
				label: "Paragraph: “Coaching for individuals”",
				max: 60,
				multiline: !0,
				direct: !1
			},
			f7d1442: {
				type: "richtext",
				label: "Main heading: “You do not need a partner in…”",
				max: 300
			},
			fce4d7e: {
				type: "text",
				label: "Paragraph: “Half of Thomas’ clients come on…”",
				max: 322,
				multiline: !0,
				direct: !1
			},
			ff3cac3: {
				type: "link",
				label: "Button: “Schedule a complimentary session”",
				labelMax: 58
			},
			ff50d7d: {
				type: "link",
				label: "Link: “Who this is for”",
				labelMax: 40
			},
			f575ab7: {
				type: "text",
				label: "Paragraph: “The first conversation is free.…”",
				max: 155,
				multiline: !0,
				direct: !1
			},
			f8f2145: {
				type: "image",
				label: "Photo: Thomas Kuster, relaxed and smiling",
				decorative: !1
			}
		},
		defaults: {
			ffeb7f3: "Coaching for individuals",
			f7d1442: "You do not need a partner in the room to <em>change your relationships.</em>",
			fce4d7e: "Half of Thomas’ clients come on their own. Maybe your partner is not ready, maybe something has ended, maybe life has simply changed. You are welcome here, and there is a real reason to be.",
			ff3cac3: {
				label: "Schedule a complimentary session",
				href: "https://thestagesoflove.as.me/?appointmentType=18096655"
			},
			ff50d7d: {
				label: "Who this is for",
				href: "#who"
			},
			f575ab7: "The first conversation is free. No pressure, no obligation. Thomas replies within 24 hours.",
			f8f2145: {
				src: "/assets/photos/thomas-casual.jpg",
				alt: "Thomas Kuster, relaxed and smiling"
			}
		}
	},
	"individuals-a-minute-and-a-half-with-thoma": {
		label: "A minute and a half with Thomas.",
		description: "2 texts, 1 button or link, 1 list you can add to",
		maxCopies: 1,
		required: !1,
		fields: {
			"list-shorts": {
				type: "list",
				label: "Videos",
				min: 0,
				max: 60,
				blank: {
					video: "",
					name: ""
				},
				item: {
					type: "group",
					fields: {
						video: {
							type: "youtube",
							label: "YouTube link"
						},
						name: {
							type: "text",
							label: "Name shown on the video",
							max: 60
						}
					}
				}
			},
			f901378: {
				type: "text",
				label: "Section heading: “A minute and a half with Thomas.”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fb0e6b4: {
				type: "text",
				label: "Paragraph: “If you only have a minute,…”",
				max: 196,
				multiline: !0,
				direct: !1
			},
			f3a337b: {
				type: "link",
				label: "Button: “Talk it over with Thomas”",
				labelMax: 44
			}
		},
		defaults: {
			"list-shorts": [{
				video: "https://youtu.be/Z08lvF4YTCw",
				name: "Here on your own?"
			}],
			f901378: "A minute and a half with Thomas.",
			fb0e6b4: "If you only have a minute, watch this. He explains exactly who he works with and what it is like, in his own words.",
			f3a337b: {
				label: "Talk it over with Thomas",
				href: "https://thestagesoflove.as.me/?appointmentType=18096655"
			}
		}
	},
	"individuals-who": {
		label: "You might be here if…",
		description: "9 texts",
		maxCopies: 1,
		required: !1,
		fields: {
			f9efb43: {
				type: "text",
				label: "Section heading: “You might be here if…”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f83ea9f: {
				type: "text",
				label: "Sub-heading: “Your partner is not ready”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f164261: {
				type: "text",
				label: "Paragraph: “You want to work on your…”",
				max: 261,
				multiline: !0,
				direct: !1
			},
			f2b9cd6: {
				type: "text",
				label: "Sub-heading: “Something has ended or broken”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f598987: {
				type: "text",
				label: "Paragraph: “A betrayal, a breakup, a…”",
				max: 186,
				multiline: !0,
				direct: !1
			},
			f3e1415: {
				type: "text",
				label: "Sub-heading: “Your life is changing”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fc8e399: {
				type: "text",
				label: "Paragraph: “A new chapter, an empty house,…”",
				max: 191,
				multiline: !0,
				direct: !1
			},
			fe00cca: {
				type: "text",
				label: "Sub-heading: “It is family, not a partner”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f076e66: {
				type: "text",
				label: "Paragraph: “Adult children, a parent, a…”",
				max: 203,
				multiline: !0,
				direct: !1
			}
		},
		defaults: {
			f9efb43: "You might be here if…",
			f83ea9f: "Your partner is not ready",
			f164261: "You want to work on your relationship, and they have no interest right now. You can still change your side of it, and that often changes the whole thing.",
			f2b9cd6: "Something has ended or broken",
			f598987: "A betrayal, a breakup, a divorce, a loss. Grief, anger and starting over all at once is a lot to carry alone.",
			f3e1415: "Your life is changing",
			fc8e399: "A new chapter, an empty house, a different you. You want help getting your footing and choosing what comes next.",
			fe00cca: "It is family, not a partner",
			f076e66: "Adult children, a parent, a household stuck in old patterns. Thomas began his work with families, and he still does it."
		}
	},
	"individuals-k-band": {
		label: "Section",
		description: "1 text, 1 photo",
		maxCopies: 1,
		required: !1,
		fields: {
			f582c88: {
				type: "image",
				label: "Photo: A woman sitting by a sunny…",
				decorative: !1
			},
			fee0643: {
				type: "text",
				label: "Quote: “The relationship becomes the…”",
				max: 128,
				multiline: !1,
				direct: !1
			}
		},
		defaults: {
			f582c88: {
				src: "/assets/photos/alone-window.jpg",
				alt: "A woman sitting by a sunny window, lost in thought"
			},
			fee0643: "The relationship becomes the classroom. The individual becomes the student."
		}
	},
	"individuals-how-it-works": {
		label: "How it works.",
		description: "7 texts",
		maxCopies: 1,
		required: !1,
		fields: {
			f114d8a: {
				type: "text",
				label: "Section heading: “How it works.”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f758639: {
				type: "text",
				label: "Sub-heading: “A free conversation”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fe573d4: {
				type: "text",
				label: "Paragraph: “Tell Thomas what is happening.…”",
				max: 210,
				multiline: !0,
				direct: !1
			},
			f0e0e48: {
				type: "text",
				label: "Sub-heading: “He recommends a path”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f9f8685: {
				type: "richtext",
				label: "Paragraph: “Some people need six sessions,…”",
				max: 390
			},
			f1dee4c: {
				type: "text",
				label: "Sub-heading: “Sessions at your pace”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f208c6d: {
				type: "text",
				label: "Paragraph: “Meet by Zoom or FaceTime, or in…”",
				max: 186,
				multiline: !0,
				direct: !1
			}
		},
		defaults: {
			f114d8a: "How it works.",
			f758639: "A free conversation",
			fe573d4: "Tell Thomas what is happening. He tells you honestly what he sees, and you both decide whether it feels like the right fit.",
			f0e0e48: "He recommends a path",
			f9f8685: "Some people need six sessions, some twelve, some a longer program. Thomas will tell you honestly which he thinks fits, with no pressure. The packages are the ones on the <a href=\"couples.html#packages\">couples page</a>, and he can talk through the details with you.",
			f1dee4c: "Sessions at your pace",
			f208c6d: "Meet by Zoom or FaceTime, or in person in San Francisco. Your Client Library opens with your own access code."
		}
	},
	"individuals-good-questions": {
		label: "Good questions.",
		description: "11 texts, 1 photo",
		maxCopies: 1,
		required: !1,
		fields: {
			f506a6e: {
				type: "image",
				label: "Photo: A man walking alone on a quiet…",
				decorative: !1
			},
			f5d09ae: {
				type: "text",
				label: "Section heading: “Good questions.”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f9aa909: {
				type: "text",
				label: "Question: “Is this therapy?”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			ff994bb: {
				type: "text",
				label: "Answer: “No. Thomas is an Educator and…”",
				max: 398,
				multiline: !0,
				direct: !1
			},
			f637cb2: {
				type: "text",
				label: "Question: “Do I need to be in a relationship?”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f51312c: {
				type: "text",
				label: "Answer: “No. Many people come after a…”",
				max: 184,
				multiline: !0,
				direct: !1
			},
			fce71cc: {
				type: "text",
				label: "Question: “What if my partner wants to…”",
				max: 67,
				multiline: !1,
				direct: !1
			},
			f9bbcaf: {
				type: "richtext",
				label: "Answer: “That happens often. You can…”",
				max: 300
			},
			f69a524: {
				type: "text",
				label: "Question: “Where do we meet?”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fbab2e3: {
				type: "text",
				label: "Answer: “By Zoom or FaceTime, or in…”",
				max: 87,
				multiline: !0,
				direct: !1
			},
			f5d5c49: {
				type: "text",
				label: "Question: “Who is welcome?”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f211127: {
				type: "text",
				label: "Answer: “Everyone, whatever your faith…”",
				max: 102,
				multiline: !0,
				direct: !1
			}
		},
		defaults: {
			f506a6e: {
				src: "/assets/photos/man-walking-path.jpg",
				alt: "A man walking alone on a quiet wooded path"
			},
			f5d09ae: "Good questions.",
			f9aa909: "Is this therapy?",
			ff994bb: "No. Thomas is an Educator and Coach; this work is not a substitute for mental health care. He will not diagnose you or label you. If you are in an unsafe situation, please call the National Domestic Violence Hotline at 1-800-799-7233.",
			f637cb2: "Do I need to be in a relationship?",
			f51312c: "No. Many people come after a relationship has ended, or to understand why the same patterns keep showing up.",
			fce71cc: "What if my partner wants to join later?",
			f9bbcaf: "That happens often. You can start on your own, and your partner can join whenever they are ready. <a href=\"couples.html\">Learn about couples coaching</a>.",
			f69a524: "Where do we meet?",
			fbab2e3: "By Zoom or FaceTime, or in person in San Francisco.",
			f5d5c49: "Who is welcome?",
			f211127: "Everyone, whatever your faith or none, and whoever you love."
		}
	},
	"individuals-start-with-a-conversation": {
		label: "Start with a conversation.",
		description: "3 texts, 1 button or link",
		maxCopies: 1,
		required: !1,
		fields: {
			fca16c1: {
				type: "text",
				label: "Section heading: “Start with a conversation.”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f624031: {
				type: "text",
				label: "Paragraph: “It is free, and you will know…”",
				max: 104,
				multiline: !0,
				direct: !1
			},
			ff3cac3: {
				type: "link",
				label: "Button: “Schedule a complimentary session”",
				labelMax: 58
			},
			f1c62ff: {
				type: "richtext",
				label: "Paragraph: “Or call 916-459-5704, or write…”",
				max: 300
			}
		},
		defaults: {
			fca16c1: "Start with a conversation.",
			f624031: "It is free, and you will know more afterward than you do now.",
			ff3cac3: {
				label: "Schedule a complimentary session",
				href: "https://thestagesoflove.as.me/?appointmentType=18096655"
			},
			f1c62ff: "Or call 916-459-5704, or write <a href=\"mailto:TheStagesofLove@gmail.com\">TheStagesofLove@gmail.com</a>. Thomas replies within 24 hours."
		}
	},
	"about-meet-thomas": {
		label: "Top banner",
		description: "4 texts, 1 button or link, 1 photo",
		maxCopies: 1,
		required: !1,
		fields: {
			fdb19cc: {
				type: "text",
				label: "Main heading: “Meet Thomas.”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f051182: {
				type: "text",
				label: "Paragraph: “Transformational educator and…”",
				max: 60,
				multiline: !0,
				direct: !1
			},
			f945519: {
				type: "text",
				label: "Paragraph: “For more than 30 years, Thomas…”",
				max: 279,
				multiline: !0,
				direct: !1
			},
			f545acf: {
				type: "text",
				label: "Paragraph: “He has coached since 1995. His…”",
				max: 400,
				multiline: !0,
				direct: !1
			},
			ff3cac3: {
				type: "link",
				label: "Button: “Schedule a complimentary session”",
				labelMax: 58
			},
			f9e80ed: {
				type: "image",
				label: "Photo: Thomas Kuster smiling",
				decorative: !1
			}
		},
		defaults: {
			fdb19cc: "Meet Thomas.",
			f051182: "Transformational educator and coach",
			f945519: "For more than 30 years, Thomas has helped people understand themselves, their relationships, and the patterns that keep them from the love and connection they want.",
			f545acf: "He has coached since 1995. His approach has helped hundreds of couples and thousands of individuals find new possibilities for themselves and for the people they love. Clients tend to describe him the same way: direct, compassionate, insightful.",
			ff3cac3: {
				label: "Schedule a complimentary session",
				href: "https://thestagesoflove.as.me/?appointmentType=18096655"
			},
			f9e80ed: {
				src: "/assets/thomas-headshot.jpg",
				alt: "Thomas Kuster smiling"
			}
		}
	},
	"about-teaching-creates-the-insight-c": {
		label: "Teaching creates the insight.…",
		description: "4 texts",
		maxCopies: 1,
		required: !1,
		fields: {
			f91b39c: {
				type: "text",
				label: "Section heading: “Teaching creates the insight.…”",
				max: 123,
				multiline: !1,
				direct: !1
			},
			f069c14: {
				type: "text",
				label: "Paragraph: “For Thomas, personal…”",
				max: 400,
				multiline: !0,
				direct: !1
			},
			fc81afa: {
				type: "richtext",
				label: "Paragraph: “He built The Heart Path to put…”",
				max: 322
			},
			f1b339f: {
				type: "richtext",
				label: "Quote: “The relationship becomes the…”",
				max: 300
			}
		},
		defaults: {
			f91b39c: "Teaching creates the insight. Coaching turns it into something you live.",
			f069c14: "For Thomas, personal transformation is the foundation of an extraordinary relationship. He uses relationships as one of the most powerful ways to learn about yourself, and he shows people how changing their relationship to their circumstances opens new possibilities for living and loving.",
			fc81afa: "He built <strong>The Heart Path</strong> to put that into practice: a step-by-step approach that combines emotional awareness, personal responsibility, communication, and practical tools for lasting change.",
			f1b339f: "The relationship becomes the classroom.<br>The individual becomes the student.<br>Life becomes the practice."
		}
	},
	"about-a-lifetime-of-developing-peopl": {
		label: "A lifetime of developing people.",
		description: "11 texts",
		maxCopies: 1,
		required: !1,
		fields: {
			fc4d607: {
				type: "text",
				label: "Section heading: “A lifetime of developing people.”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f3ba433: {
				type: "text",
				label: "Paragraph: “For 17 years, Thomas led…”",
				max: 400,
				multiline: !0,
				direct: !1
			},
			f031c89: {
				type: "text",
				label: "Paragraph: “He began coaching in 1995 and…”",
				max: 400,
				multiline: !0,
				direct: !1
			},
			f724edc: {
				type: "richtext",
				label: "Paragraph: “At the foundation of all of it…”",
				max: 300
			},
			f26b18e: {
				type: "text",
				label: "Sub-heading: “Training and certifications”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f4cfbf3: {
				type: "text",
				label: "List item: “Peter K. Gerlach’s Parts and…”",
				max: 84,
				multiline: !1,
				direct: !1
			},
			f374e44: {
				type: "text",
				label: "List item: “Patricia McDade’s Consulting…”",
				max: 63,
				multiline: !1,
				direct: !1
			},
			f7b30b5: {
				type: "text",
				label: "List item: “Nonviolent Communication”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f36a108: {
				type: "text",
				label: "List item: “HeartMath Institute”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			ff77665: {
				type: "text",
				label: "List item: “Awakening Coaching Alliance”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f641d70: {
				type: "text",
				label: "List item: “Emotional Health Institute”",
				max: 60,
				multiline: !1,
				direct: !1
			}
		},
		defaults: {
			fc4d607: "A lifetime of developing people.",
			f3ba433: "For 17 years, Thomas led transformational programs for one of the world’s largest personal-development organizations. He worked closely with people facing the beliefs, behaviors, and emotional patterns that limited what was possible in their lives and relationships.",
			f031c89: "He began coaching in 1995 and has since designed and produced more than 25 training and development programs, including The Seven Stages of Love, The Next Best Version of Yourself, Breathtaking Relationships, The Emotional Body, and The Date Night Project.",
			f724edc: "At the foundation of all of it is his original program, <strong>Partners for Life</strong>, an invitation to create an experience of aliveness for yourself and for others.",
			f26b18e: "Training and certifications",
			f4cfbf3: "Peter K. Gerlach’s Parts and Internal Family work",
			f374e44: "Patricia McDade’s Consulting Alliance",
			f7b30b5: "Nonviolent Communication",
			f36a108: "HeartMath Institute",
			ff77665: "Awakening Coaching Alliance",
			f641d70: "Emotional Health Institute"
		}
	},
	"about-a-moment": {
		label: "Section",
		description: "1 photo",
		maxCopies: 1,
		required: !1,
		fields: { f6964db: {
			type: "image",
			label: "Photo: Thomas Kuster taking a selfie…",
			decorative: !1
		} },
		defaults: { f6964db: {
			src: "/assets/photos/thomas-boat.jpg",
			alt: "Thomas Kuster taking a selfie on a boat, smiling, with two friends and a green hillside behind"
		} }
	},
	"about-what-this-work-is-really-about": {
		label: "What this work is really about.",
		description: "4 texts, 1 photo",
		maxCopies: 1,
		required: !1,
		fields: {
			f8abf4c: {
				type: "text",
				label: "Section heading: “What this work is really about.”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f4e0e88: {
				type: "text",
				label: "Paragraph: “You want to feel heard, valued,…”",
				max: 245,
				multiline: !0,
				direct: !1
			},
			f0faa45: {
				type: "text",
				label: "Paragraph: “Thomas helps you notice the…”",
				max: 400,
				multiline: !0,
				direct: !1
			},
			fc6870a: {
				type: "text",
				label: "Paragraph: “Even when circumstances haven’t…”",
				max: 409,
				multiline: !0,
				direct: !1
			},
			f28c144: {
				type: "image",
				label: "Photo: An older couple laughing together",
				decorative: !1
			}
		},
		defaults: {
			f8abf4c: "What this work is really about.",
			f4e0e88: "You want to feel heard, valued, and connected. You want more peace, trust, affection, and aliveness, in your relationships and in your own life.",
			f0faa45: "Thomas helps you notice the emotional habits and familiar interpretations that shape what you experience. You learn new ways of seeing, find out how they apply to your life, and practice responding with more awareness, compassion, and intention.",
			fc6870a: "Even when circumstances haven’t changed, changing your relationship to them opens space for clearer choices and meaningful action. For couples, that means exploring who each of you can become and what you can create together. For individuals, it means a more conscious and fulfilling relationship with yourself and with others.",
			f28c144: {
				src: "/assets/photos/older-couple-laughing.jpg",
				alt: "An older couple laughing together"
			}
		}
	},
	"about-books": {
		label: "Books by Thomas Kuster",
		description: "1 text, 1 list you can add to",
		maxCopies: 1,
		required: !1,
		fields: {
			f9349b2: {
				type: "text",
				label: "Section heading: “Books by Thomas Kuster”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			"list-shelf": {
				type: "list",
				label: "Books",
				min: 0,
				max: 60,
				blank: {
					title: "",
					cover: {
						src: "",
						alt: ""
					},
					url: ""
				},
				item: {
					type: "group",
					fields: {
						title: {
							type: "text",
							label: "Title",
							max: 120
						},
						cover: {
							type: "image",
							label: "Cover picture",
							decorative: !0
						},
						url: {
							type: "url",
							label: "Where it goes"
						}
					}
				}
			}
		},
		defaults: {
			f9349b2: "Books by Thomas Kuster",
			"list-shelf": [
				{
					title: "Love Sparks: Igniting Relationships",
					cover: {
						src: "/assets/cover-lovesparks.jpg",
						alt: "Love Sparks by Thomas Kuster"
					},
					url: "https://www.amazon.com/dp/B0GC7TD2PQ?tag=TKuster104-20"
				},
				{
					title: "The 7 Habits of a Breathtaking Relationship",
					cover: {
						src: "/assets/cover-ebook.jpg",
						alt: "The 7 Habits of a Breathtaking Relationship"
					},
					url: "https://www.amazon.com/7-Habits-Breathtaking-Relationship-ebook/dp/B0971ZJHZX?tag=TKuster104-20"
				},
				{
					title: "The Heart Path",
					cover: {
						src: "/assets/cover-heartpath.jpg",
						alt: "The Heart Path by Thomas Kuster"
					},
					url: "/books.html"
				},
				{
					title: "Relationship Refresh",
					cover: {
						src: "/assets/cover-rr.jpg",
						alt: "Relationship Refresh by Thomas Kuster"
					},
					url: "https://www.amazon.com/Relationship-Refresh-Achieve-Deepest-Experience-ebook/dp/B09GCG4ZQW?tag=TKuster104-20"
				}
			]
		}
	},
	"about-listen": {
		label: "Listen and watch.",
		description: "8 texts",
		maxCopies: 1,
		required: !1,
		fields: {
			fc67dc6: {
				type: "text",
				label: "Section heading: “Listen and watch.”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fa39350: {
				type: "text",
				label: "Paragraph: “Hear how Thomas talks about…”",
				max: 87,
				multiline: !0,
				direct: !1
			},
			f92b145: {
				type: "text",
				label: "Sub-heading: “The Shout Radio interview”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fb00271: {
				type: "text",
				label: "Paragraph: “Thomas on the “Thank God It’s…”",
				max: 70,
				multiline: !0,
				direct: !1
			},
			f8c579f: {
				type: "text",
				label: "Sub-heading: “The Stages of Love podcast”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f488df9: {
				type: "text",
				label: "Paragraph: “Episodes on Podbean.”",
				max: 60,
				multiline: !0,
				direct: !1
			},
			f3959bb: {
				type: "text",
				label: "Sub-heading: “The Mirror”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f200522: {
				type: "text",
				label: "Paragraph: “A short clip on seeing yourself…”",
				max: 82,
				multiline: !0,
				direct: !1
			}
		},
		defaults: {
			fc67dc6: "Listen and watch.",
			fa39350: "Hear how Thomas talks about love, in his own voice.",
			f92b145: "The Shout Radio interview",
			fb00271: "Thomas on the “Thank God It’s Toby” show.",
			f8c579f: "The Stages of Love podcast",
			f488df9: "Episodes on Podbean.",
			f3959bb: "The Mirror",
			f200522: "A short clip on seeing yourself in your partner."
		}
	},
	"about-a-personal-invitation": {
		label: "A personal invitation.",
		description: "8 texts, 1 button or link",
		maxCopies: 1,
		required: !1,
		fields: {
			f439b3e: {
				type: "text",
				label: "Section heading: “A personal invitation.”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f0f65bc: {
				type: "text",
				label: "Paragraph: “After more than 30 years of…”",
				max: 342,
				multiline: !0,
				direct: !1
			},
			f577d1a: {
				type: "text",
				label: "Paragraph: “We want to matter to the people…”",
				max: 305,
				multiline: !0,
				direct: !1
			},
			f77302e: {
				type: "text",
				label: "Paragraph: “That is where I want to meet…”",
				max: 400,
				multiline: !0,
				direct: !1
			},
			fc1890e: {
				type: "richtext",
				label: "Paragraph: “So I will start with a…”",
				max: 300
			},
			f3a726c: {
				type: "text",
				label: "Paragraph: “If you do not yet know the…”",
				max: 123,
				multiline: !0,
				direct: !1
			},
			f619bbf: {
				type: "text",
				label: "Paragraph: “Thomas”",
				max: 60,
				multiline: !0,
				direct: !1
			},
			ff3cac3: {
				type: "link",
				label: "Button: “Schedule a complimentary session”",
				labelMax: 58
			},
			f2f874c: {
				type: "text",
				label: "Paragraph: “No pressure, no obligation.…”",
				max: 101,
				multiline: !0,
				direct: !1
			}
		},
		defaults: {
			f439b3e: "A personal invitation.",
			f0f65bc: "After more than 30 years of doing this work, I have learned that underneath the arguments, disappointments, defenses, and stories, there is usually something much simpler: we want to love and be loved.",
			f577d1a: "We want to matter to the people we love. We want to feel safe enough to be ourselves. And we want our relationships to be a place where we experience more of who we are, not less.",
			f77302e: "That is where I want to meet you. I am not interested in deciding who is right or wrong. I am interested in what you are longing for, what is getting in the way, and what becomes possible when you stop fighting for the old relationship and begin creating the one you actually want.",
			fc1890e: "So I will start with a question: <em>What does your heart truly long for?</em>",
			f3a726c: "If you do not yet know the answer, that is a good place for us to begin.",
			f619bbf: "Thomas",
			ff3cac3: {
				label: "Schedule a complimentary session",
				href: "https://thestagesoflove.as.me/?appointmentType=18096655"
			},
			f2f874c: "No pressure, no obligation. Thomas replies within 24 hours."
		}
	},
	"testimonials-what-couples-say-after": {
		label: "Top banner",
		description: "5 texts, 1 photo",
		maxCopies: 1,
		required: !1,
		fields: {
			fca685c: {
				type: "richtext",
				label: "Main heading: “What couples say after.”",
				max: 300
			},
			f9aaaa6: {
				type: "text",
				label: "Paragraph: “Real words from people who sat…”",
				max: 215,
				multiline: !0,
				direct: !1
			},
			fe44e54: {
				type: "text",
				label: "Button: “Everyone”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f0e5d34: {
				type: "text",
				label: "Button: “Couples”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f869606: {
				type: "text",
				label: "Button: “On their own”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f8a77be: {
				type: "image",
				label: "Photo: A couple sharing breakfast…",
				decorative: !1
			}
		},
		defaults: {
			fca685c: "What couples say <em>after.</em>",
			f9aaaa6: "Real words from people who sat where you might be sitting now. Thomas asked for first names only, so that is all you will see.",
			fe44e54: "Everyone",
			f0e5d34: "Couples",
			f869606: "On their own",
			f8a77be: {
				src: "/assets/photos/couple-breakfast.jpg",
				alt: "A couple sharing breakfast together"
			}
		}
	},
	"testimonials-in-their-own-voices": {
		label: "In their own voices.",
		description: "2 texts, 1 button or link, 1 list you can add to",
		maxCopies: 1,
		required: !1,
		fields: {
			f7c108b: {
				type: "text",
				label: "Section heading: “In their own voices.”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			"list-videos": {
				type: "list",
				label: "Videos",
				min: 0,
				max: 60,
				blank: {
					video: "",
					name: "",
					audience: "Couple"
				},
				item: {
					type: "group",
					fields: {
						video: {
							type: "youtube",
							label: "YouTube link"
						},
						name: {
							type: "text",
							label: "Name shown on the video",
							max: 60
						},
						audience: {
							type: "choice",
							label: "Shows under",
							options: ["Couple", "Individual"]
						}
					}
				}
			},
			fe4b2ce: {
				type: "text",
				label: "Paragraph: “If you like what you hear,…”",
				max: 116,
				multiline: !0,
				direct: !1
			},
			ff3cac3: {
				type: "link",
				label: "Button: “Schedule a complimentary session”",
				labelMax: 58
			}
		},
		defaults: {
			f7c108b: "In their own voices.",
			"list-videos": [
				{
					video: "https://youtu.be/1w6-Kt6HD38",
					name: "Blanca and Greg",
					audience: "Couple"
				},
				{
					video: "https://youtu.be/kOgyTx9Muac",
					name: "Jim and Cathy",
					audience: "Couple"
				},
				{
					video: "https://youtu.be/kjiZ-4Sqgyo",
					name: "Antonia and Cliff",
					audience: "Couple"
				},
				{
					video: "https://youtu.be/8lCYrTJVPaM",
					name: "Brandon and Megan",
					audience: "Couple"
				},
				{
					video: "https://youtu.be/kdhyrYneQxY",
					name: "Rasha and Ed",
					audience: "Couple"
				},
				{
					video: "https://youtu.be/01ba_1FLil4",
					name: "Maria",
					audience: "Individual"
				},
				{
					video: "https://youtu.be/omiScnjF9D0",
					name: "Cara",
					audience: "Individual"
				},
				{
					video: "https://youtu.be/_QQnWFqjYMw",
					name: "Shawn",
					audience: "Individual"
				},
				{
					video: "https://youtu.be/zIc4CYZzon4",
					name: "Deb Sue",
					audience: "Individual"
				},
				{
					video: "https://youtu.be/OHhLXOudtko",
					name: "Robert",
					audience: "Individual"
				},
				{
					video: "https://youtu.be/8w6nh-_Wg1U",
					name: "Teri",
					audience: "Individual"
				},
				{
					video: "https://youtu.be/wIO7P3QMsrA",
					name: "Mark",
					audience: "Individual"
				},
				{
					video: "https://youtu.be/-4Pv7rqFOTM",
					name: "Ariana",
					audience: "Individual"
				},
				{
					video: "https://youtu.be/d2tSkQ230Z8",
					name: "Tamie",
					audience: "Individual"
				},
				{
					video: "https://youtu.be/bZWiWd-tLh0",
					name: "Amelia",
					audience: "Individual"
				},
				{
					video: "https://youtu.be/2f5ZhPaX1KI",
					name: "Jo Anne",
					audience: "Individual"
				},
				{
					video: "https://youtu.be/IAI3z9ZEoig",
					name: "Dagmar",
					audience: "Individual"
				},
				{
					video: "https://youtu.be/0KFtk9xnNrM",
					name: "Kimberly",
					audience: "Individual"
				}
			],
			fe4b2ce: "If you like what you hear, schedule your free complimentary session.",
			ff3cac3: {
				label: "Schedule a complimentary session",
				href: "https://thestagesoflove.as.me/?appointmentType=18096655"
			}
		}
	},
	"testimonials-in-their-own-words": {
		label: "In their own words.",
		description: "35 texts",
		maxCopies: 1,
		required: !1,
		fields: {
			f651ccc: {
				type: "text",
				label: "Section heading: “In their own words.”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fd9f3c0: {
				type: "text",
				label: "Quote: “After 9 years I took my partner…”",
				max: 414,
				multiline: !0,
				direct: !1
			},
			f3d467f: {
				type: "text",
				label: "Caption: “David”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fe5e758: {
				type: "text",
				label: "Quote: “Thomas made such a difference…”",
				max: 373,
				multiline: !0,
				direct: !1
			},
			f46ffd2: {
				type: "text",
				label: "Caption: “Alan and Ronda”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f277bb0: {
				type: "text",
				label: "Quote: “When we hit a rough spot long…”",
				max: 400,
				multiline: !0,
				direct: !1
			},
			f23d4de: {
				type: "text",
				label: "Caption: “George and Cindy”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f689bc3: {
				type: "text",
				label: "Quote: “Thomas’ face I will never…”",
				max: 400,
				multiline: !0,
				direct: !1
			},
			f3ac5ed: {
				type: "text",
				label: "Caption: “Chelsea”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f8c40fd: {
				type: "text",
				label: "Quote: “Working with Thomas turned out…”",
				max: 390,
				multiline: !0,
				direct: !1
			},
			f5e9aa4: {
				type: "text",
				label: "Caption: “Geoff”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f9e452a: {
				type: "text",
				label: "Quote: “Thomas, I have nothing but…”",
				max: 400,
				multiline: !0,
				direct: !1
			},
			fc39489: {
				type: "text",
				label: "Caption: “Blanca”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f3dc16d: {
				type: "text",
				label: "Quote: “I have grown and expanded not…”",
				max: 245,
				multiline: !0,
				direct: !1
			},
			f7d0bf9: {
				type: "text",
				label: "Caption: “Robert”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fe9ec0f: {
				type: "text",
				label: "Quote: “Thank you for the Coaching…”",
				max: 261,
				multiline: !0,
				direct: !1
			},
			f125a5a: {
				type: "text",
				label: "Caption: “Barbara”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f2a765d: {
				type: "text",
				label: "Quote: “I don’t know anyone I feel as…”",
				max: 176,
				multiline: !0,
				direct: !1
			},
			f239862: {
				type: "text",
				label: "Caption: “Cheryl”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fe3f921: {
				type: "text",
				label: "Quote: “I cannot begin to express how…”",
				max: 301,
				multiline: !0,
				direct: !1
			},
			f8b2dbb: {
				type: "text",
				label: "Caption: “Deirdre”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f80ddb0: {
				type: "text",
				label: "Quote: “He said the work we’re doing is…”",
				max: 344,
				multiline: !0,
				direct: !1
			},
			f19def5: {
				type: "text",
				label: "Caption: “Mark”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f962e7f: {
				type: "text",
				label: "Quote: “There are risks I would not…”",
				max: 218,
				multiline: !0,
				direct: !1
			},
			f18781b: {
				type: "text",
				label: "Caption: “Valerie”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f3a06f9: {
				type: "text",
				label: "Quote: “Thomas has given me so much.…”",
				max: 303,
				multiline: !0,
				direct: !1
			},
			f5d3f33: {
				type: "text",
				label: "Caption: “Kim”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f8d474c: {
				type: "text",
				label: "Quote: “You have really helped me with…”",
				max: 274,
				multiline: !0,
				direct: !1
			},
			faa078f: {
				type: "text",
				label: "Caption: “Amelia”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			ffc478c: {
				type: "text",
				label: "Quote: “Thomas is incredible,…”",
				max: 131,
				multiline: !1,
				direct: !1
			},
			fc65290: {
				type: "text",
				label: "Caption: “Sheryl”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f1d0838: {
				type: "text",
				label: "Quote: “Thomas’ love, insights, wisdom,…”",
				max: 160,
				multiline: !0,
				direct: !1
			},
			fcc644d: {
				type: "text",
				label: "Caption: “Carol”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f5360aa: {
				type: "text",
				label: "Quote: “Thomas’ words transformed my…”",
				max: 72,
				multiline: !1,
				direct: !1
			},
			f006ed0: {
				type: "text",
				label: "Caption: “Barry”",
				max: 60,
				multiline: !1,
				direct: !1
			}
		},
		defaults: {
			f651ccc: "In their own words.",
			fd9f3c0: "After 9 years I took my partner to dinner intending to end our relationship. Four years later we were married. We recently celebrated our 24th anniversary. This breakthrough is due to the relationship coaching provided by Thomas. He is a rare gift in Life and offers extraordinary coaching! We are forever grateful for his support.",
			f3d467f: "David",
			fe5e758: "Thomas made such a difference in both our lives. Under his watch, we’ve formed an amazing marriage based on extraordinary love, respect, and integrity. And we’ve created a thriving new business. He is a true hero to us.",
			f46ffd2: "Alan and Ronda",
			f277bb0: "When we hit a rough spot long ago, Thomas met with us and helped us work through it. Because of him, we were able to focus on what was truly important and from that, we chose each other. We’ve been happily married ever since with 3 wonderful children. Life has never been so incredibly wonderful and complete.",
			f23d4de: "George and Cindy",
			f689bc3: "Thomas’ face I will never forget. It is etched in my heart and on my brain. While I consider myself a spiritual person, I find his logic and brutal honesty delivered with a perfect blend of compassion and humor comforting. Thomas thank you for the next chapter in my life.",
			f3ac5ed: "Chelsea",
			f8c40fd: "Working with Thomas turned out to be one of the best things I’ve ever done. He made our sessions where I looked forward week after week. Thank you for everything you’ve given me and for everything you are. You’ve changed my life.",
			f5e9aa4: "Geoff",
			f9e452a: "Thomas, I have nothing but gratitude for all you do. My life is so full and wonderful because of your leadership. The influence of you in my life is priceless. Not only as a Seminar Leader, a Life Coach, an inspiration, also as our crazy, fun friend.",
			fc39489: "Blanca",
			f3dc16d: "I have grown and expanded not only my own standards and goals for myself but also the compassion I feel for all life. I recommend Thomas 1,000%!",
			f7d0bf9: "Robert",
			fe9ec0f: "Thank you for the Coaching Call. It made such a difference for me. It gave me access to look at my special gifts and also to look at the gifts of others.",
			f125a5a: "Barbara",
			f2a765d: "I don’t know anyone I feel as confident as Thomas to bare my soul and not feel self-conscious doing so.",
			f239862: "Cheryl",
			fe3f921: "I cannot begin to express how much I appreciated and how fortunate I was to have had the opportunity to be coached by Thomas. I would not be who I am today without his guidance.",
			f8b2dbb: "Deirdre",
			f80ddb0: "He said the work we’re doing is pulling transformation to ourselves. I appreciate his transparency, it gives me permission to be transparent and not significant in all the details I thought I had to be.",
			f19def5: "Mark",
			f962e7f: "There are risks I would not have taken without Thomas’ influence on my life. My word and my worlds have expanded because of him.",
			f18781b: "Valerie",
			f3a06f9: "Thomas has given me so much. Without his spirit, enthusiasm, and presence I would not be who I am today. He is one of those people who gave me the courage to be who I want to be.",
			f5d3f33: "Kim",
			f8d474c: "You have really helped me with some things about myself and, I’m a better person because of it. I still have a long way to go and I’m eager to take this journey.",
			faa078f: "Amelia",
			ffc478c: "Thomas is incredible, inspirational, and playful. Thank you, Thomas, for you!",
			fc65290: "Sheryl",
			f1d0838: "Thomas’ love, insights, wisdom, and energy are such a gift. Thank you, Thomas, for who you be.",
			fcc644d: "Carol",
			f5360aa: "Thomas’ words transformed my life forever.",
			f006ed0: "Barry"
		}
	},
	"testimonials-your-story-could-start-with-a": {
		label: "Closing call to action",
		description: "3 texts, 1 button or link",
		maxCopies: 1,
		required: !1,
		fields: {
			f3384b6: {
				type: "text",
				label: "Section heading: “Your story could start with a…”",
				max: 74,
				multiline: !1,
				direct: !1
			},
			fb43652: {
				type: "text",
				label: "Paragraph: “The first conversation with…”",
				max: 249,
				multiline: !0,
				direct: !1
			},
			ff3cac3: {
				type: "link",
				label: "Button: “Schedule a complimentary session”",
				labelMax: 58
			},
			ff518d4: {
				type: "text",
				label: "Paragraph: “Thomas replies within 24 hours.”",
				max: 60,
				multiline: !0,
				direct: !1
			}
		},
		defaults: {
			f3384b6: "Your story could start with a conversation.",
			fb43652: "The first conversation with Thomas is free. You talk about what is happening and whether working together feels right. No pressure, no obligation.",
			ff3cac3: {
				label: "Schedule a complimentary session",
				href: "https://thestagesoflove.as.me/?appointmentType=18096655"
			},
			ff518d4: "Thomas replies within 24 hours."
		}
	},
	"books-books-by-thomas-kuster": {
		label: "Top banner",
		description: "2 texts",
		maxCopies: 1,
		required: !1,
		fields: {
			f15aaee: {
				type: "richtext",
				label: "Main heading: “Books by Thomas Kuster.”",
				max: 300
			},
			f8ae553: {
				type: "text",
				label: "Paragraph: “Thirty years of coaching…”",
				max: 121,
				multiline: !0,
				direct: !1
			}
		},
		defaults: {
			f15aaee: "Books by <em>Thomas Kuster.</em>",
			f8ae553: "Thirty years of coaching couples, written down so you can take it home."
		}
	},
	"books-b-list": {
		label: "Our books",
		description: "1 list you can add to",
		maxCopies: 1,
		required: !1,
		fields: { "list-books": {
			type: "list",
			label: "Books",
			min: 0,
			max: 60,
			blank: {
				title: "",
				cover: {
					src: "",
					alt: ""
				},
				words: "",
				url: ""
			},
			item: {
				type: "group",
				fields: {
					title: {
						type: "text",
						label: "Title",
						max: 120
					},
					cover: {
						type: "image",
						label: "Cover picture",
						decorative: !0
					},
					words: {
						type: "text",
						label: "Button words",
						max: 40
					},
					url: {
						type: "url",
						label: "Where it goes"
					}
				}
			}
		} },
		defaults: { "list-books": [
			{
				title: "Love Sparks: Igniting Relationships",
				cover: {
					src: "/assets/cover-lovesparks.jpg",
					alt: "Love Sparks by Thomas Kuster"
				},
				words: "On Amazon",
				url: "https://www.amazon.com/dp/B0GC7TD2PQ?tag=TKuster104-20"
			},
			{
				title: "The 7 Habits of a Breathtaking Relationship",
				cover: {
					src: "/assets/cover-ebook.jpg",
					alt: "The 7 Habits of a Breathtaking Relationship by Thomas Kuster"
				},
				words: "On Amazon",
				url: "https://www.amazon.com/7-Habits-Breathtaking-Relationship-ebook/dp/B0971ZJHZX?tag=TKuster104-20"
			},
			{
				title: "Relationship Refresh",
				cover: {
					src: "/assets/cover-rr.jpg",
					alt: "Relationship Refresh by Thomas Kuster"
				},
				words: "On Amazon",
				url: "https://www.amazon.com/Relationship-Refresh-Achieve-Deepest-Experience-ebook/dp/B09GCG4ZQW?tag=TKuster104-20"
			},
			{
				title: "The Heart Path",
				cover: {
					src: "/assets/cover-heartpath.jpg",
					alt: "The Heart Path by Thomas Kuster"
				},
				words: "Free download",
				url: "/files/heart-path/the-heart-path.pdf"
			},
			{
				title: "The Stages of Love",
				cover: {
					src: "/assets/cover-stagesoflove.jpg",
					alt: "The Stages of Love by Thomas Kuster"
				},
				words: "Free download",
				url: "/files/stages-of-love/the-stages-of-love.pdf"
			}
		] }
	},
	"books-books-thomas-recommends": {
		label: "Books Thomas recommends.",
		description: "2 texts, 1 list you can add to",
		maxCopies: 1,
		required: !1,
		fields: {
			f23df92: {
				type: "richtext",
				label: "Section heading: “Books Thomas recommends.”",
				max: 300
			},
			f9ec140: {
				type: "text",
				label: "Text: “See the list”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			"list-reads": {
				type: "list",
				label: "Recommended books",
				min: 0,
				max: 60,
				blank: {
					title: "",
					author: "",
					url: ""
				},
				item: {
					type: "group",
					fields: {
						title: {
							type: "text",
							label: "Title",
							max: 120
						},
						author: {
							type: "text",
							label: "Author",
							max: 80
						},
						url: {
							type: "url",
							label: "Where it goes"
						}
					}
				}
			}
		},
		defaults: {
			f23df92: "Books Thomas <em>recommends.</em>",
			f9ec140: "See the list",
			"list-reads": [
				{
					title: "Love Is Letting Go Of Fear",
					author: "Dr. Gerald Jampolsky",
					url: "https://www.amazon.com/dp/1587611961?tag=TKuster104-20"
				},
				{
					title: "Teach Only Love",
					author: "Dr. Gerald Jampolsky",
					url: "https://www.amazon.com/dp/1582700338?tag=TKuster104-20"
				},
				{
					title: "Letting Go, the Pathway to Surrender",
					author: "David Hawkins",
					url: "https://www.amazon.com/dp/1401945015?tag=TKuster104-20"
				},
				{
					title: "The Untethered Soul",
					author: "Michael Singer",
					url: "https://www.amazon.com/dp/1572245379?tag=TKuster104-20"
				},
				{
					title: "Mindfulness",
					author: "Michael Singer",
					url: "https://www.amazon.com/s?k=Mindfulness+Michael+Singer&tag=TKuster104-20"
				},
				{
					title: "The Surrender Experiment",
					author: "Michael Singer",
					url: "https://www.amazon.com/dp/080414110X?tag=TKuster104-20"
				},
				{
					title: "The Eye of the I",
					author: "David Hawkins",
					url: "https://www.amazon.com/dp/0964326191?tag=TKuster104-20"
				},
				{
					title: "Transcending the Levels of Consciousness",
					author: "David Hawkins",
					url: "https://www.amazon.com/dp/1401945058?tag=TKuster104-20"
				},
				{
					title: "Einstein’s Dreams",
					author: "Alan Lightman",
					url: "https://www.amazon.com/dp/140007780X?tag=TKuster104-20"
				},
				{
					title: "Who’s Really Running Your Life",
					author: "Peter K. Gerlach",
					url: "https://www.amazon.com/dp/0738836311?tag=TKuster104-20"
				},
				{
					title: "Reality Is a Buffet of Frequencies",
					author: "Kidest Om",
					url: "https://www.amazon.com/dp/1493690124?tag=TKuster104-20"
				},
				{
					title: "Breaking the Habit of Being Yourself",
					author: "Joe Dispenza",
					url: "https://www.amazon.com/dp/1401938094?tag=TKuster104-20"
				},
				{
					title: "Leap Before You Look",
					author: "Arjuna Ardagh",
					url: "https://www.amazon.com/dp/1591796369?tag=TKuster104-20"
				},
				{
					title: "The Biology of Desire",
					author: "Marc Lewis, PhD",
					url: "https://www.amazon.com/dp/1610394372?tag=TKuster104-20"
				},
				{
					title: "The Body Keeps the Score",
					author: "Bessel van der Kolk, MD",
					url: "https://www.amazon.com/dp/0143127748?tag=TKuster104-20"
				},
				{
					title: "Start with Why",
					author: "Simon Sinek",
					url: "https://www.amazon.com/dp/1591844517?tag=TKuster104-20"
				},
				{
					title: "Atomic Habits",
					author: "James Clear",
					url: "https://www.amazon.com/dp/0735211299?tag=TKuster104-20"
				},
				{
					title: "Letting Go",
					author: "David Hawkins",
					url: "https://www.amazon.com/dp/1401945015?tag=TKuster104-20"
				}
			]
		}
	},
	"webinars-short-webinars-from-thomas": {
		label: "Top banner",
		description: "2 texts",
		maxCopies: 1,
		required: !1,
		fields: {
			f787398: {
				type: "richtext",
				label: "Main heading: “Short webinars from Thomas.”",
				max: 300
			},
			f533bd9: {
				type: "text",
				label: "Paragraph: “Fifteen-minute talks on the…”",
				max: 259,
				multiline: !0,
				direct: !1
			}
		},
		defaults: {
			f787398: "Short <em>webinars</em> from Thomas.",
			f533bd9: "Fifteen-minute talks on the ideas couples ask about most, each with a worksheet to go with it. Watch one, try the worksheet, and come back for the next."
		}
	},
	"webinars-trust": {
		label: "Trust",
		description: "1 list you can add to",
		maxCopies: 1,
		required: !1,
		fields: { "list-webinars": {
			type: "list",
			label: "Webinars",
			min: 0,
			max: 60,
			blank: {
				title: "",
				video: "",
				worksheet: ""
			},
			item: {
				type: "group",
				fields: {
					title: {
						type: "text",
						label: "Title",
						max: 80
					},
					video: {
						type: "youtube",
						label: "YouTube link"
					},
					worksheet: {
						type: "url",
						label: "Worksheet link (optional)"
					}
				}
			}
		} },
		defaults: { "list-webinars": [
			{
				title: "Trust",
				video: "https://youtu.be/PoIRzuGMoyY",
				worksheet: "/worksheet.html?w=ls-trust"
			},
			{
				title: "Conscious Commitment",
				video: "https://youtu.be/1cGU3CVLnbA",
				worksheet: "/worksheet.html?w=ls-conscious-commitment"
			},
			{
				title: "Bad Relationship Habits",
				video: "https://youtu.be/K9vahGHK4Z4",
				worksheet: "/worksheet.html?w=ls-bad-habits"
			},
			{
				title: "Underneath Our Stories",
				video: "https://youtu.be/zrf6OZRG6Ws",
				worksheet: "/worksheet.html?w=ls-underneath-stories"
			},
			{
				title: "The Resentful Yes",
				video: "https://youtu.be/estzssgpXjU",
				worksheet: "/worksheet.html?w=ls-resentful-yes"
			},
			{
				title: "The Power Pause",
				video: "https://youtu.be/MTJQxp0r8Wo",
				worksheet: "/worksheet.html?w=ls-power-pause"
			},
			{
				title: "Protecting The Us",
				video: "https://youtu.be/ZhbfTZTdjIU",
				worksheet: "/worksheet.html?w=ls-protecting-us"
			},
			{
				title: "True Love",
				video: "https://youtu.be/80e-izk0nko",
				worksheet: "/worksheet.html?w=ls-true-love"
			},
			{
				title: "The Language of Love",
				video: "https://youtu.be/6gUIfNYHjDw",
				worksheet: "/worksheet.html?w=ls-language-of-love"
			},
			{
				title: "The Feeling Habit",
				video: "https://youtu.be/E0h1dcGzOcg",
				worksheet: "/worksheet.html?w=ls-feeling-habit"
			},
			{
				title: "Ask For What You Want",
				video: "https://youtu.be/b7ZZ1mIhufM",
				worksheet: "/worksheet.html?w=ls-ask-for-what-you-want"
			},
			{
				title: "Why",
				video: "https://youtu.be/vqHQ-PSDXMo",
				worksheet: "/worksheet.html?w=ls-why"
			},
			{
				title: "What We Step Over",
				video: "https://youtu.be/c__EngTL-nM",
				worksheet: "/worksheet.html?w=ls-what-we-step-over"
			},
			{
				title: "The Do-over Game",
				video: "https://youtu.be/_2RbqDVYSoM",
				worksheet: "/worksheet.html?w=ls-do-over-game"
			},
			{
				title: "Your Deepest Desire",
				video: "https://youtu.be/0_2H3XaLjt0",
				worksheet: "/worksheet.html?w=ls-deepest-desire"
			},
			{
				title: "The Mirror",
				video: "https://youtu.be/ZBSy7bf9xDI",
				worksheet: "/worksheet.html?w=ls-the-mirror"
			},
			{
				title: "Why They No Longer Tell You",
				video: "https://youtu.be/RcmdmJU_jYA",
				worksheet: "/worksheet.html?w=ls-why-they-no-longer-tell-you"
			}
		] }
	},
	"webinars-want-company-with-what-you-lea": {
		label: "Want company with what you learn?",
		description: "2 texts, 1 button or link",
		maxCopies: 1,
		required: !1,
		fields: {
			f0b5635: {
				type: "text",
				label: "Section heading: “Want company with what you learn?”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fdabe15: {
				type: "text",
				label: "Paragraph: “Thomas offers a free first…”",
				max: 116,
				multiline: !0,
				direct: !1
			},
			ff3cac3: {
				type: "link",
				label: "Button: “Schedule a complimentary session”",
				labelMax: 58
			}
		},
		defaults: {
			f0b5635: "Want company with what you learn?",
			fdabe15: "Thomas offers a free first conversation. No pressure, no obligation.",
			ff3cac3: {
				label: "Schedule a complimentary session",
				href: "https://thestagesoflove.as.me/?appointmentType=18096655"
			}
		}
	},
	"emotional-resolution-viscero-somatic-quieting": {
		label: "Top banner",
		description: "3 texts, 1 button or link, 1 photo",
		maxCopies: 1,
		required: !1,
		fields: {
			f8fca34: {
				type: "text",
				label: "Paragraph: “What is Emotional Resolution®”",
				max: 60,
				multiline: !0,
				direct: !1
			},
			f174058: {
				type: "richtext",
				label: "Main heading: “Viscero-somatic Quieting”",
				max: 300
			},
			f810e49: {
				type: "text",
				label: "Paragraph: “At the base of Emotional…”",
				max: 179,
				multiline: !0,
				direct: !1
			},
			f79ffaa: {
				type: "link",
				label: "Button: “Book a Consultation”",
				labelMax: 40
			},
			f7be093: {
				type: "image",
				label: "Photo: Gentle ripples spreading across…",
				decorative: !1
			}
		},
		defaults: {
			f8fca34: "What is Emotional Resolution®",
			f174058: "Viscero-somatic <em>Quieting</em>",
			f810e49: "At the base of Emotional Resolution® or EmRes® is a precise process that we call viscero-somatic quieting",
			f79ffaa: {
				label: "Book a Consultation",
				href: "https://thestagesoflove.as.me/?appointmentType=18096655"
			},
			f7be093: {
				src: "/assets/photos/calm-ripples.jpg",
				alt: "Gentle ripples spreading across still water at dusk"
			}
		}
	},
	"emotional-resolution-k-for": {
		label: "Section",
		description: "3 texts, 1 photo",
		maxCopies: 1,
		required: !1,
		fields: {
			f7f3637: {
				type: "text",
				label: "Paragraph: “Our body keeps somatic traces…”",
				max: 388,
				multiline: !0,
				direct: !1
			},
			fbb3975: {
				type: "text",
				label: "Paragraph: “When exposed to a stimulus that…”",
				max: 310,
				multiline: !0,
				direct: !1
			},
			fdd4992: {
				type: "text",
				label: "Paragraph: “The Stages Of Love uses EmRes®…”",
				max: 378,
				multiline: !0,
				direct: !1
			},
			f6eb772: {
				type: "image",
				label: "Photo: An older couple holding each…",
				decorative: !1
			}
		},
		defaults: {
			f7f3637: "Our body keeps somatic traces of all our experiences and especially those that seem traumatic. Traumatic by definition is something unbearable. Highly stressful situations can seem traumatic to an individual, especially a child.",
			fbb3975: "When exposed to a stimulus that reminds the body of a past event the viscero-somatic memory linked to this event is reactivated, creating the base of a disruptive emotional response.",
			fdd4992: "The Stages Of Love uses EmRes® to fulfill our commitment for couples and individuals having the experience of Love present more often and resolving difficulties they have in cohabitating, raising children, and growing old.",
			f6eb772: {
				src: "/assets/photos/older-couple-embrace.jpg",
				alt: "An older couple holding each other close"
			}
		}
	},
	"emotional-resolution-k-method": {
		label: "Section",
		description: "2 texts, 1 button or link",
		maxCopies: 1,
		required: !1,
		fields: {
			f7be47e: {
				type: "text",
				label: "Paragraph: “We deal directly and…”",
				max: 833,
				multiline: !0,
				direct: !1
			},
			f7cdcd9: {
				type: "text",
				label: "Paragraph: “One session, including, a…”",
				max: 75,
				multiline: !0,
				direct: !1
			},
			f79ffaa: {
				type: "link",
				label: "Button: “Book a Consultation”",
				labelMax: 40
			}
		},
		defaults: {
			f7be47e: "We deal directly and effectively with Phobias, Inhibitions, Loss, Anxiety, Grief, Anger, Depression, Stress, and Avoidance. Everything that might make an individual or couple feel stuck, become aggressive, run from issues, feel annoyed, frustrated, or unhappy can be brought to your EmRes® session. You and your partner are not at the effect of your emotions, regardless of their intensity. We will work with your natural ability to resolve them permanently. Once resolved the stressful emotion or trigger will not return. Dealing with any or all of these issues or behaviors removes barriers once in the way of you having a happy life and love-filled relationships.",
			f7cdcd9: "One session, including, a follow up is $325.",
			f79ffaa: {
				label: "Book a Consultation",
				href: "https://thestagesoflove.as.me/?appointmentType=18096655"
			}
		}
	},
	"emotional-resolution-k-band": {
		label: "Section",
		description: "1 text, 1 photo",
		maxCopies: 1,
		required: !1,
		fields: {
			f273ed9: {
				type: "image",
				label: "Photo: A quiet lake in the morning mist",
				decorative: !1
			},
			f3beedc: {
				type: "text",
				label: "Quote: “You and your partner are not at…”",
				max: 155,
				multiline: !0,
				direct: !1
			}
		},
		defaults: {
			f273ed9: {
				src: "/assets/photos/misty-lake.jpg",
				alt: "A quiet lake in the morning mist"
			},
			f3beedc: "You and your partner are not at the effect of your emotions, regardless of their intensity."
		}
	},
	"emotional-resolution-how-does-emres-work": {
		label: "How does EmRes® Work?",
		description: "4 texts",
		maxCopies: 1,
		required: !1,
		fields: {
			f51992f: {
				type: "text",
				label: "Section heading: “How does EmRes® Work?”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fde15ab: {
				type: "text",
				label: "Paragraph: “EmRes® connects you to the…”",
				max: 388,
				multiline: !0,
				direct: !1
			},
			fd1678b: {
				type: "text",
				label: "Paragraph: “Emotional Resolution (EmRes®)…”",
				max: 697,
				multiline: !0,
				direct: !1
			},
			f68623d: {
				type: "text",
				label: "Paragraph: “The Emotional Health Institute…”",
				max: 618,
				multiline: !0,
				direct: !1
			}
		},
		defaults: {
			f51992f: "How does EmRes® Work?",
			fde15ab: "EmRes® connects you to the origin of a difficult emotion through your physical sensations and modulates the unwanted emotional response permanently. This simple yet rarely used physiologic capacity is innate to all human beings.",
			fd1678b: "Emotional Resolution (EmRes®) is grounded in the latest findings of neuroscience researchers and authors such as Lisa Barrett Feldman, Bruce McEwen, Joseph Ledoux, and Peter Levine. The method is a natural, safe, and durable process. The brain has long been recognized as capable of self-regulatory activity. This process serves as the basis of Milton Erickson’s “Hypnotherapy: An Exploratory Casebook”, in which he describes the creative, solution-generating power of the unconscious mind working in parallel with and independently from the conscious mind.",
			f68623d: "The Emotional Health Institute was founded by a group of international professionals fascinated by the understanding of our emotional functioning and specifically how the body can naturally resolve disruptive emotional patterns. Today, through their research, studies, and practices they are committed to creating communities where individuals, children, and families are thriving emotionally; free from disruptive emotional patterns and the otherwise long-lasting effects of trauma and stress."
		}
	},
	"emotional-resolution-k-faq": {
		label: "Section",
		description: "7 texts, 1 photo",
		maxCopies: 1,
		required: !1,
		fields: {
			f4dfbcc: {
				type: "image",
				label: "Photo: An older couple smiling…",
				decorative: !1
			},
			f37189e: {
				type: "text",
				label: "Question: “Does it work with \"deep-seated\"…”",
				max: 89,
				multiline: !1,
				direct: !1
			},
			f5e8e5f: {
				type: "text",
				label: "Answer: “To the brain and body, all…”",
				max: 388,
				multiline: !0,
				direct: !1
			},
			f9888de: {
				type: "text",
				label: "Question: “How long do the results last?”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fe6117b: {
				type: "text",
				label: "Answer: “Once the natural capacity to…”",
				max: 334,
				multiline: !0,
				direct: !1
			},
			fa1f6c0: {
				type: "text",
				label: "Question: “How many sessions are needed?”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fe45c6a: {
				type: "text",
				label: "Answer: “One EmRes® session permanently…”",
				max: 325,
				multiline: !0,
				direct: !1
			},
			fc0c053: {
				type: "text",
				label: "Answer: “Often, there are several…”",
				max: 724,
				multiline: !0,
				direct: !1
			}
		},
		defaults: {
			f4dfbcc: {
				src: "/assets/photos/older-couple-outdoors.jpg",
				alt: "An older couple smiling together outdoors"
			},
			f37189e: "Does it work with \"deep-seated\" or intense emotions?",
			f5e8e5f: "To the brain and body, all emotions are equal and can be quickly resolved. Although the emotional pattern may be been present for years or decades, the stressful emotions related to the specific situation can easily be resolved.",
			f9888de: "How long do the results last?",
			fe6117b: "Once the natural capacity to resolve the emotional stress is accessed through the EmRes® session, the emotional reaction to the specific trigger will not return. It is the design of the body-mind.",
			fa1f6c0: "How many sessions are needed?",
			fe45c6a: "One EmRes® session permanently resolves the emotional behavior to a specific trigger. After some time has passed, a follow-up appointment is scheduled to ensure the emotion is fully resolved.",
			fc0c053: "Often, there are several aspects of life affected by a person's anxiety, depression, PTSD, and anger, to name a few. It is unrealistic to assume one EmRes session will resolve all anxiety or all depression. However, people often report an improvement in their anxiety in other areas of life. We simply ask our clients, \"How is your anxiety (or any emotional reaction or thought) affecting your present-day life?\" From there the client chooses which area in life they would like to permanently resolve and experience positive change. It is a simple approach with profound results."
		}
	},
	"emotional-resolution-what-happens-during-an-emres-s": {
		label: "What happens during an EmRes®…",
		description: "9 texts",
		maxCopies: 1,
		required: !1,
		fields: {
			f1372bb: {
				type: "text",
				label: "Section heading: “What happens during an EmRes®…”",
				max: 65,
				multiline: !1,
				direct: !1
			},
			f1423b0: {
				type: "text",
				label: "Paragraph: “Emotional Resolution sessions…”",
				max: 138,
				multiline: !0,
				direct: !1
			},
			f3e1e4d: {
				type: "text",
				label: "Paragraph: “You will be sitting comfortably.”",
				max: 60,
				multiline: !0,
				direct: !1
			},
			f215e22: {
				type: "text",
				label: "Paragraph: “You are fully conscious during…”",
				max: 74,
				multiline: !0,
				direct: !1
			},
			f33bfeb: {
				type: "text",
				label: "Paragraph: “There is no need to share any…”",
				max: 113,
				multiline: !0,
				direct: !1
			},
			fa70ffd: {
				type: "text",
				label: "Paragraph: “There is no physical contact.”",
				max: 60,
				multiline: !0,
				direct: !1
			},
			feb9a71: {
				type: "text",
				label: "Paragraph: “The process is like having a…”",
				max: 84,
				multiline: !0,
				direct: !1
			},
			f86d459: {
				type: "text",
				label: "Paragraph: “A typical session is 15-45…”",
				max: 60,
				multiline: !0,
				direct: !1
			},
			f2a0bb6: {
				type: "text",
				label: "Paragraph: “After the session, a follow-up…”",
				max: 133,
				multiline: !0,
				direct: !1
			}
		},
		defaults: {
			f1372bb: "What happens during an EmRes® Session?",
			f1423b0: "Emotional Resolution sessions are facilitated by Zoom video, phone, or in person.",
			f3e1e4d: "You will be sitting comfortably.",
			f215e22: "You are fully conscious during the session.",
			f33bfeb: "There is no need to share any private details or personal history.",
			fa70ffd: "There is no physical contact.",
			feb9a71: "The process is like having a casual conversation.",
			f86d459: "A typical session is 15-45 minutes.",
			f2a0bb6: "After the session, a follow-up appointment is made to ensure positive results."
		}
	},
	"emotional-resolution-in-their-own-voices": {
		label: "In their own voices.",
		description: "1 text, 1 list you can add to",
		maxCopies: 1,
		required: !1,
		fields: {
			f7c108b: {
				type: "text",
				label: "Section heading: “In their own voices.”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			"list-videos": {
				type: "list",
				label: "Videos",
				min: 0,
				max: 60,
				blank: {
					video: "",
					name: ""
				},
				item: {
					type: "group",
					fields: {
						video: {
							type: "youtube",
							label: "YouTube link"
						},
						name: {
							type: "text",
							label: "Name shown on the video",
							max: 60
						}
					}
				}
			}
		},
		defaults: {
			f7c108b: "In their own voices.",
			"list-videos": [
				{
					video: "https://youtu.be/wIO7P3QMsrA",
					name: "Mark"
				},
				{
					video: "https://youtu.be/-4Pv7rqFOTM",
					name: "Ariana"
				},
				{
					video: "https://youtu.be/01ba_1FLil4",
					name: "Maria"
				},
				{
					video: "https://youtu.be/d2tSkQ230Z8",
					name: "Tamie"
				},
				{
					video: "https://youtu.be/bZWiWd-tLh0",
					name: "Amelia"
				},
				{
					video: "https://youtu.be/2f5ZhPaX1KI",
					name: "Jo Anne"
				},
				{
					video: "https://youtu.be/IAI3z9ZEoig",
					name: "Dagmar"
				},
				{
					video: "https://youtu.be/0KFtk9xnNrM",
					name: "Kimberly"
				}
			]
		}
	},
	"emotional-resolution-finale": {
		label: "Section",
		description: "1 button or link",
		maxCopies: 1,
		required: !1,
		fields: { f79ffaa: {
			type: "link",
			label: "Button: “Book a Consultation”",
			labelMax: 40
		} },
		defaults: { f79ffaa: {
			label: "Book a Consultation",
			href: "https://thestagesoflove.as.me/?appointmentType=18096655"
		} }
	},
	"seven-stages-where-are-you-right-now": {
		label: "Top banner",
		description: "3 texts, 7 buttons or links, 1 photo",
		maxCopies: 1,
		required: !1,
		fields: {
			f7f8df8: {
				type: "text",
				label: "Paragraph: “The Seven Stages of Love”",
				max: 60,
				multiline: !0,
				direct: !1
			},
			f6c8452: {
				type: "richtext",
				label: "Main heading: “Where are you right now?”",
				max: 300
			},
			f72d837: {
				type: "text",
				label: "Paragraph: “Every relationship moves…”",
				max: 206,
				multiline: !0,
				direct: !1
			},
			fe9c0ec: {
				type: "link",
				label: "Link: “H.I.G.H.”",
				labelMax: 40
			},
			f221c0c: {
				type: "link",
				label: "Link: “Coming Down”",
				labelMax: 40
			},
			f93d95d: {
				type: "link",
				label: "Link: “Reality or Choice”",
				labelMax: 40
			},
			ff67870: {
				type: "link",
				label: "Link: “The Brain Dance”",
				labelMax: 40
			},
			f896707: {
				type: "link",
				label: "Link: “Co-Creating”",
				labelMax: 40
			},
			f3e8c5d: {
				type: "link",
				label: "Link: “The Itch”",
				labelMax: 40
			},
			f3f07be: {
				type: "link",
				label: "Link: “The Awakening”",
				labelMax: 40
			},
			fed4d32: {
				type: "image",
				label: "Photo: A couple walking hand in hand…",
				decorative: !1
			}
		},
		defaults: {
			f7f8df8: "The Seven Stages of Love",
			f6c8452: "Where are you <em>right now?</em>",
			f72d837: "Every relationship moves through stages. Seeing where you are is often the first relief. Choose a stage to read about it.",
			fe9c0ec: {
				label: "H.I.G.H.",
				href: "#high"
			},
			f221c0c: {
				label: "Coming Down",
				href: "#coming-down"
			},
			f93d95d: {
				label: "Reality or Choice",
				href: "#reality-or-choice"
			},
			ff67870: {
				label: "The Brain Dance",
				href: "#brain-dance"
			},
			f896707: {
				label: "Co-Creating",
				href: "#co-creating"
			},
			f3e8c5d: {
				label: "The Itch",
				href: "#the-itch"
			},
			f3f07be: {
				label: "The Awakening",
				href: "#awakening"
			},
			fed4d32: {
				src: "/assets/photos/couple-beach-sunset.jpg",
				alt: "A couple walking hand in hand on a beach at sunset"
			}
		}
	},
	"seven-stages-why-relationships": {
		label: "Why relationships?",
		description: "18 texts",
		maxCopies: 1,
		required: !1,
		fields: {
			f49536a: {
				type: "text",
				label: "Section heading: “Why relationships?”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f770148: {
				type: "text",
				label: "Paragraph: “There is one thing that we all…”",
				max: 543,
				multiline: !0,
				direct: !1
			},
			f602f3c: {
				type: "text",
				label: "Paragraph: “The intention here, in THE…”",
				max: 413,
				multiline: !0,
				direct: !1
			},
			f494958: {
				type: "text",
				label: "Paragraph: “For some, this isn’t easy to…”",
				max: 318,
				multiline: !0,
				direct: !1
			},
			fb8fa69: {
				type: "text",
				label: "Paragraph: “Consider this, there is a…”",
				max: 261,
				multiline: !0,
				direct: !1
			},
			f00c99b: {
				type: "text",
				label: "Paragraph: “Every relationship, especially…”",
				max: 468,
				multiline: !0,
				direct: !1
			},
			f7af51d: {
				type: "text",
				label: "Paragraph: “The failure then, was the lack…”",
				max: 400,
				multiline: !0,
				direct: !1
			},
			f03287b: {
				type: "text",
				label: "Paragraph: “Think back to past…”",
				max: 400,
				multiline: !0,
				direct: !1
			},
			fcbc608: {
				type: "text",
				label: "Paragraph: “When we leave a break-up of…”",
				max: 306,
				multiline: !0,
				direct: !1
			},
			ffd60c2: {
				type: "text",
				label: "Paragraph: “If we look at the past without…”",
				max: 790,
				multiline: !0,
				direct: !1
			},
			fa34c9d: {
				type: "text",
				label: "Paragraph: “There are more single people…”",
				max: 568,
				multiline: !0,
				direct: !1
			},
			f5785bc: {
				type: "text",
				label: "Paragraph: “So why then, why relationships?”",
				max: 60,
				multiline: !0,
				direct: !1
			},
			fdc7ee7: {
				type: "text",
				label: "Paragraph: “There is the obvious responses,…”",
				max: 432,
				multiline: !0,
				direct: !1
			},
			f192115: {
				type: "text",
				label: "Paragraph: “It’s not that the childhood was…”",
				max: 400,
				multiline: !0,
				direct: !1
			},
			f5154d1: {
				type: "text",
				label: "Paragraph: “These are aspects of our…”",
				max: 400,
				multiline: !0,
				direct: !1
			},
			f2b2096: {
				type: "text",
				label: "Paragraph: “We are not going to be a very…”",
				max: 194,
				multiline: !0,
				direct: !1
			},
			f26cbf6: {
				type: "text",
				label: "Paragraph: “Adaptation and growth is the…”",
				max: 532,
				multiline: !0,
				direct: !1
			},
			f66ac2a: {
				type: "text",
				label: "Paragraph: “So nature took care of that…”",
				max: 593,
				multiline: !0,
				direct: !1
			}
		},
		defaults: {
			f49536a: "Why relationships?",
			f770148: "There is one thing that we all have in common in this relationship road of life, and that is all of us, every one of us has a past. This includes for most of us, a past of relationships, intimate relationships. In our culture, those past relationships, that are “past”, not current, are regarded as failures. It doesn’t matter the circumstances, in our culture when there is a break-up it is regarded as, and related to as, a failure.",
			f602f3c: "The intention here, in THE STAGES OF LOVE, is to alter the relationship you have to your past. Specifically the relationship you have to your past about “past” relationships. Those that, for one reason or another are “not” the relationship you are in now. Consider for a moment that no relationship you have ever had is a failure.",
			f494958: "For some, this isn’t easy to try on. It isn’t easy to relate to it this way. You might see one of the relationship break ups “not” a failure, while others you will see “only” as failures.",
			fb8fa69: "Consider this, there is a failure, the failure however, is not the relationship. If it’s not the relationship what might I be pointing to as the failure?",
			f00c99b: "Every relationship, especially the intimate ones, the ones where you fall in love, creates an opportunity, a possibility to shift, to transform and to expand who you really are, the true “SELF “. They each had something that served you, the right thing at the right time. It isn’t ours to understand or even know at the time, but simply “to be” and “to get” that that is so.",
			f7af51d: "The failure then, was the lack of awareness, or the where with-all, the distinction to use it (the opportunity) to its fullest capacity, to be a bigger, brighter, extraordinary you. Better, simply because you walked down that path with another human being.",
			f03287b: "Think back to past relationships you’ve been in, and look in your mind’s eye to see, what did you take away, or what did you “miss ” that would have served you or given you more of yourself, had you just had the where with all to be present?",
			fcbc608: "When we leave a break-up of some sort , if we are upset and leave mad we hang onto that tightly, and then we start to build strategies so as to never have to experience that again.",
			ffd60c2: "If we look at the past without pretense we will see we missed an opportunity to be who we really could be. Authentic, straight communication, in most relationships is displaced by distancing, withholding communication, and pretending that everything is ok. While it may very well be ok, not practicing communication is a huge loss and has a huge impact on everyone involved. And, IN OUR CULTURE this is how we play relationship. It is a defensive game, a competition. To be authentic, real, inside a relationship, could look like, where can I not blame you, for me being the child over here, upset, like I was when I was 6 yrs. old.",
			fa34c9d: "There are more single people now than ever in history. It is simply the culture; more couples live together longer and many never marry. They aren’t accounted for in our statistics. The statistics read as though relationships are less important than they once were while in fact this couldn’t be further from the truth. It is so important that we no longer want to risk the failure divorce can bring, splitting up as a couple unmarried is failure enough.",
			f5785bc: "So why then, why relationships?",
			fdc7ee7: "There is the obvious responses, companionship, intimacy and raising a family. But then consider the not so obvious answer, most probably overlooked by most, hidden in the background. It’s a set-up; a set-up by nature, and the set-up is a provision of the opportunity, the possibility, of altering ones’ self in relationship to his/her childhood.",
			f192115: "It’s not that the childhood was “good ” or “bad “, we all had a childhood, and there are aspects and characteristics of our personality that got developed as that child in that childhood. Some of those aspects you probably would hope is either gone or at least way behind you.",
			f5154d1: "These are aspects of our personality that clearly don’t serve us. So naturally as we move through a relationship, those old aspects start to show up and now they are a little brighter and louder and bigger than we remember them ‘ever’ being before.",
			f2b2096: "We are not going to be a very happy with the other person who seems to be reason all of this stuff showing up now.",
			f26cbf6: "Adaptation and growth is the plan of nature. For adaptation and growth the relationship becomes the necessary friction to drive up all aspects of our personality, our childhood that should we heal, the true YOU, the biggest, brightest, most powerful you, the who we really are, that was suppressed over time through life, gets to show up. Who wouldn’t want that? We all want that but as well we all resist and avoid friction.",
			f66ac2a: "So nature took care of that dichotomy. Consider that you and I are attracted to; we desire and want the most incompatible person on the planet for us. And once the attraction happens we don’t realize that he/she is the most incompatible person. Because by the time we are attracted, and infatuated when we have ” fallen in love ” it’s not obvious to us, in that moment, that our brains have drugged us. It drugged us to get us through the process. That brings about STAGE 1."
		}
	},
	"seven-stages-high": {
		label: "H.I.G.H.",
		description: "12 texts, 1 button or link, 1 photo",
		maxCopies: 1,
		required: !1,
		fields: {
			fc3f530: {
				type: "text",
				label: "Paragraph: “Stage 1 of 7”",
				max: 60,
				multiline: !0,
				direct: !1
			},
			f6f1001: {
				type: "text",
				label: "Section heading: “H.I.G.H.”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f0dd8d1: {
				type: "image",
				label: "Photo: A couple dancing together in…",
				decorative: !1
			},
			f7edb29: {
				type: "text",
				label: "Paragraph: “This is a very important stage,…”",
				max: 570,
				multiline: !0,
				direct: !1
			},
			fb0add7: {
				type: "text",
				label: "List item: “You play up the similarities in…”",
				max: 109,
				multiline: !1,
				direct: !1
			},
			f47adde: {
				type: "text",
				label: "List item: “You play down any of the…”",
				max: 62,
				multiline: !1,
				direct: !1
			},
			f8b992e: {
				type: "text",
				label: "List item: “80% of your thought in this…”",
				max: 150,
				multiline: !1,
				direct: !1
			},
			f1a97f7: {
				type: "text",
				label: "List item: “Your inhibitions are lowered…”",
				max: 242,
				multiline: !0,
				direct: !1
			},
			f0d7f6f: {
				type: "text",
				label: "List item: “You have more energy”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f46ae5e: {
				type: "text",
				label: "List item: “You need less sleep”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f3e63df: {
				type: "text",
				label: "Paragraph: “This is a beautiful period and…”",
				max: 1200,
				multiline: !0,
				direct: !1
			},
			f09c4e5: {
				type: "text",
				label: "Paragraph: “There is no experience of me…”",
				max: 929,
				multiline: !0,
				direct: !1
			},
			fa1a26a: {
				type: "text",
				label: "Paragraph: “As well, during this period the…”",
				max: 558,
				multiline: !0,
				direct: !1
			},
			ff39d0e: {
				type: "link",
				label: "Link: “Next: Coming Down”",
				labelMax: 40
			}
		},
		defaults: {
			fc3f530: "Stage 1 of 7",
			f6f1001: "H.I.G.H.",
			f0dd8d1: {
				src: "/assets/photos/couple-dancing-woods.jpg",
				alt: "A couple dancing together in the woods"
			},
			f7edb29: "This is a very important stage, not only because it starts a romantic surge but it’s also the stage where loves seems to be the most potent. It seems the most real, there is a bonding taking place. The brain releases OXYTOCIN and DOPAMINE in large doses so I call this stage “H.I.G.H.” as an acronym standing for: Highly Intoxicated Giddy and Happy. Stage 1 is pretty much all biology, all hormones. It’s a euphoric period filled with romance and intimacy.",
			fb0add7: "You play up the similarities in the relationship with each other",
			f47adde: "You play down any of the differences",
			f8b992e: "80% of your thought in this stage is on the other person, missing them and desiring them",
			f1a97f7: "Your inhibitions are lowered (later on you may even be embarrassed about the things you said or did as a result of those lowered inhibitions).",
			f0d7f6f: "You have more energy",
			f46ae5e: "You need less sleep",
			f3e63df: "This is a beautiful period and a period where making big decisions for the relationship make no sense, like moving into together, getting married, making babies, burning bridges with other people in your life. During this stage it’s not uncommon to cut other people out of your life for a while. It’s a very hormone driven stage and as long as it’s distinguished, you will have power. People in this stage tend to think this is the real deal and in our culture we call it “falling in love”. We don’t relate to it as driven by biology, and the euphoric experiences feel like it’s never going to end, it’s going to last forever. It’s a beautiful experience as long you know you are H.I.G.H. This stage is a “kind” of regression, meaning when we were babies bonding with our mothers oxytocin was released by our brains. Oxytocin is a bonding hormone, the cuddling hormone. When we were babies the experience is that “I am” all there is in fact there is no “I am”.",
			f09c4e5: "There is no experience of me versus mother, me versus world, me versus others, there’s just me (and not even “me”) and everything that is happening. Everything is connected. Then the baby develops, he/she starts to experience itself as separate, there is mother and there is me, there are other things impacting me. There becomes this identity that has got boundaries and separateness. We continue growing up and there is this sense of loneliness and we want to fill that. We are anxious to experience the ONENESS again. And we fall in love; the oxytocin gets released in our systems (as it did when we were infants) and we begin to bond, we regress to the experience of being united and one with everything just as we did when we were babies.",
			fa1a26a: "As well, during this period the brain adds a dose of dopamine, creating rose colored glasses and fire in the loins. It’s a beautiful experience that we crave. The regression as an adult falling in love is comforting, but you can’t stay there for a very long time, not if a nurturing and loving, lasting relationship is to develop. It must be moved through and it must be distinguished from. During this stage create truthfulness and togetherness.",
			ff39d0e: {
				label: "Next: Coming Down",
				href: "#coming-down"
			}
		}
	},
	"seven-stages-coming-down": {
		label: "Coming Down",
		description: "11 texts, 2 buttons or links, 1 photo",
		maxCopies: 1,
		required: !1,
		fields: {
			faa520d: {
				type: "text",
				label: "Paragraph: “Stage 2 of 7”",
				max: 60,
				multiline: !0,
				direct: !1
			},
			f3c9d1b: {
				type: "text",
				label: "Section heading: “Coming Down”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f3e59b7: {
				type: "image",
				label: "Photo: A couple laughing together over…",
				decorative: !1
			},
			fbc3b1f: {
				type: "text",
				label: "Paragraph: “By the time you get to stage 2,…”",
				max: 363,
				multiline: !0,
				direct: !1
			},
			f030306: {
				type: "text",
				label: "List item: “Who are we?”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f1e0f34: {
				type: "text",
				label: "List item: “Who are you?”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			ff5251c: {
				type: "text",
				label: "List item: “Who am I?”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f9b72e0: {
				type: "text",
				label: "Paragraph: “You are bonded and now you are…”",
				max: 400,
				multiline: !0,
				direct: !1
			},
			ff6ca83: {
				type: "text",
				label: "Paragraph: “In order to distinguish the…”",
				max: 767,
				multiline: !0,
				direct: !1
			},
			fb62822: {
				type: "text",
				label: "Paragraph: “We all understand what I am…”",
				max: 474,
				multiline: !0,
				direct: !1
			},
			f90951a: {
				type: "text",
				label: "Paragraph: “When reality sets in and we…”",
				max: 400,
				multiline: !0,
				direct: !1
			},
			fa7c0b4: {
				type: "text",
				label: "Paragraph: “A relationship is the friction…”",
				max: 400,
				multiline: !0,
				direct: !1
			},
			f5e56a7: {
				type: "link",
				label: "Link: “Back: H.I.G.H.”",
				labelMax: 40
			},
			f1d8910: {
				type: "link",
				label: "Link: “Next: Reality or Choice”",
				labelMax: 42
			}
		},
		defaults: {
			faa520d: "Stage 2 of 7",
			f3c9d1b: "Coming Down",
			f3e59b7: {
				src: "/assets/photos/couple-window-coffee.jpg",
				alt: "A couple laughing together over coffee by a window"
			},
			fbc3b1f: "By the time you get to stage 2, also referred to as “the coming down stage “, the dopamine and oxytocin are subsiding a little in our bodies and reality is showing up. In this stage you start to ask the questions:",
			f030306: "Who are we?",
			f1e0f34: "Who are you?",
			ff5251c: "Who am I?",
			f9b72e0: "You are bonded and now you are beginning to see glimpses of the “SELF IMAGE” shadowed against the “PROJECTED IMAGE”. You experience oneness, but just as the baby had to distinguish itself from Mother it comes time to distinguish yourself from the OTHER.",
			ff6ca83: "In order to distinguish the “we” in the equation, a new IMAGE begins to develop, an IMAGE of “WE”. And for that to get done fully there has to be a healing of me. In childhood we deal with stuff and we create personalities and characteristics to protect us. This creation doesn’t always work in human interactions and mostly backfires in “love” relationships. This especially shows up when you connect intimately with another person, one that you are choosing to love. In this new realm that arises in stage 2 we start to deal with that personality of ours, those characteristics we developed that get in the way.",
			fb62822: "We all understand what I am pointing to here. These seem to be the stumbling blocks in a lot of relationships. In stage 1 we think things are going to be great forever, we forget that who we think we are in love with is an image we created in our own mind, a “fantasy dance” supported by the brain. Perhaps forgetting is inaccurate, it is more closely that we simply do not know.",
			f90951a: "When reality sets in and we have to reconcile what we “thought” versus what is “so” it can be challenging. Who we are in relationship with is not “me”. They don’t see things our way, perhaps don’t agree with our perceptions. It brings up being right and defending ourselves.",
			fa7c0b4: "A relationship is the friction that gives one the opportunity to heal the bruises of the emotional body. Undistinguished this can come as a surprise and get the couple stuck in a positional stance, dug in to their view unable and unwilling to budge.",
			f5e56a7: {
				label: "Back: H.I.G.H.",
				href: "#high"
			},
			f1d8910: {
				label: "Next: Reality or Choice",
				href: "#reality-or-choice"
			}
		}
	},
	"seven-stages-reality-or-choice": {
		label: "Reality or Choice",
		description: "18 texts, 2 buttons or links, 1 photo",
		maxCopies: 1,
		required: !1,
		fields: {
			f034c64: {
				type: "text",
				label: "Paragraph: “Stage 3 of 7”",
				max: 60,
				multiline: !0,
				direct: !1
			},
			fbbeca8: {
				type: "text",
				label: "Section heading: “Reality or Choice”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f200562: {
				type: "text",
				label: "Paragraph: “Also called the “Reality” Stage…”",
				max: 106,
				multiline: !0,
				direct: !1
			},
			f96f2d4: {
				type: "image",
				label: "Photo: A couple talking on the stairs",
				decorative: !1
			},
			f5028fe: {
				type: "text",
				label: "Paragraph: “This stage is LOADED. There are…”",
				max: 400,
				multiline: !0,
				direct: !1
			},
			fe76cc9: {
				type: "text",
				label: "List item: “Annoyances start showing up;…”",
				max: 136,
				multiline: !1,
				direct: !1
			},
			fd28f56: {
				type: "text",
				label: "List item: “The differences are now being…”",
				max: 68,
				multiline: !1,
				direct: !1
			},
			f0d174f: {
				type: "text",
				label: "List item: “The similarities are now being…”",
				max: 74,
				multiline: !1,
				direct: !1
			},
			ffcb01e: {
				type: "text",
				label: "List item: “If resentments weren’t dealt…”",
				max: 262,
				multiline: !0,
				direct: !1
			},
			f7e6f51: {
				type: "text",
				label: "List item: “There might be some…”",
				max: 393,
				multiline: !0,
				direct: !1
			},
			f53c1d7: {
				type: "text",
				label: "List item: “Real disagreements can turn…”",
				max: 203,
				multiline: !0,
				direct: !1
			},
			f7a62e7: {
				type: "text",
				label: "Paragraph: “Half of all relationships will…”",
				max: 398,
				multiline: !0,
				direct: !1
			},
			ff42d07: {
				type: "text",
				label: "List item: “Distance”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f38259c: {
				type: "text",
				label: "List item: “Arguing/Make up sex”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f1340c3: {
				type: "text",
				label: "List item: “A build-up of regret and…”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f64391f: {
				type: "text",
				label: "List item: “Broken agreements and promises”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f33951d: {
				type: "text",
				label: "Paragraph: “This stage is in fact a very…”",
				max: 829,
				multiline: !0,
				direct: !1
			},
			f335258: {
				type: "text",
				label: "Paragraph: “Stages 1 through 3 are the…”",
				max: 545,
				multiline: !0,
				direct: !1
			},
			fc7f2c7: {
				type: "text",
				label: "Paragraph: “A true acceptance of your own…”",
				max: 349,
				multiline: !0,
				direct: !1
			},
			f407344: {
				type: "link",
				label: "Link: “Back: Coming Down”",
				labelMax: 40
			},
			fd70e73: {
				type: "link",
				label: "Link: “Next: The Brain Dance”",
				labelMax: 40
			}
		},
		defaults: {
			f034c64: "Stage 3 of 7",
			fbbeca8: "Reality or Choice",
			f200562: "Also called the “Reality” Stage or the “Power Struggle” Stage.",
			f96f2d4: {
				src: "/assets/photos/couple-stairs-talking.jpg",
				alt: "A couple talking on the stairs"
			},
			f5028fe: "This stage is LOADED. There are numerous emotions and experiences of the relationship. Biologically you may feel chemically depleted, an exhaustion likened to a “hang over”. The hormones have subsided and reality shows up. This can be confusing; it’s a very awkward stage.",
			fe76cc9: "Annoyances start showing up; what once may have been “cute” is now crazy making.",
			fd28f56: "The differences are now being played up.",
			f0d174f: "The similarities are now being played down.",
			ffcb01e: "If resentments weren’t dealt with powerfully and forgiven when they originated then this is the stage where they take root and cause issues in the couple.",
			f7e6f51: "There might be some embarrassment from stage 1, when you were fully uninhibited. You may have fed the ego of the other and now see an egotistical side. You may wish you had not done or said some of what you did in that early stage.",
			f53c1d7: "Real disagreements can turn into big fights if your demeanor is one that tends to argue, this is where it will show up.",
			f7a62e7: "Half of all relationships will end in stage 3. Of the remainder some will be well grounded, continuing through the future stages and cycles. The rest will become STUCK undistinguished creating a future of some or all of the following:",
			ff42d07: "Distance",
			f38259c: "Arguing/Make up sex",
			f1340c3: "A build-up of regret and resentment",
			f64391f: "Broken agreements and promises",
			f33951d: "This stage is in fact a very positive stage unless all the signs were ignored or misinterpreted along the way. Some will try to fight for what was never wanted to begin with. Sometimes people fight for it because they want the connection so bad. Generally speaking no one wants to be alone; however the interpretation of loneliness due to not being coupled is a disempowering one. If distinguished, this can be overcome by loving, accepting and healing oneself. This opens the opportunity for many connections, one being a contribution within their families and communities. Creating friendships that last a lifetime in this capacity is satisfying and fulfilling.",
			f335258: "Stages 1 through 3 are the period of determination. The friction provided by the couple has you ask yourself, what can I tolerate? What will I tolerate within myself or the couple? What will I heal within my own emotional body? Looking for ANY change in the other is a sure sign that unless I clearly CHOOSE him/her exactly as they are (and how they are not) then our future will be turbulent or silent, both killers of self-expression.",
			fc7f2c7: "A true acceptance of your own and the others individuality and separateness is critical. When this comes to pass, then the real foundation upon which a mature loving relationship can be based materializes.",
			f407344: {
				label: "Back: Coming Down",
				href: "#coming-down"
			},
			fd70e73: {
				label: "Next: The Brain Dance",
				href: "#brain-dance"
			}
		}
	},
	"seven-stages-brain-dance": {
		label: "The Brain Dance",
		description: "12 texts, 2 buttons or links, 1 photo",
		maxCopies: 1,
		required: !1,
		fields: {
			f4c700c: {
				type: "text",
				label: "Paragraph: “Stage 4 of 7”",
				max: 60,
				multiline: !0,
				direct: !1
			},
			fa95729: {
				type: "text",
				label: "Section heading: “The Brain Dance”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f39f4a1: {
				type: "image",
				label: "Photo: A couple cooking together",
				decorative: !1
			},
			f51d3c6: {
				type: "text",
				label: "Paragraph: “This is a magnificent stage for…”",
				max: 447,
				multiline: !0,
				direct: !1
			},
			f79447d: {
				type: "text",
				label: "Paragraph: “The brain dance is a brain…”",
				max: 989,
				multiline: !0,
				direct: !1
			},
			f2b944c: {
				type: "text",
				label: "Paragraph: “Learning your partner’s rhythm…”",
				max: 293,
				multiline: !0,
				direct: !1
			},
			f5e7c6c: {
				type: "text",
				label: "Paragraph: “Most everyone will relate to…”",
				max: 610,
				multiline: !0,
				direct: !1
			},
			f02616b: {
				type: "text",
				label: "Paragraph: “The good news is you don’t have…”",
				max: 468,
				multiline: !0,
				direct: !1
			},
			f6f8713: {
				type: "text",
				label: "Paragraph: “The rhythm to the heart brings…”",
				max: 162,
				multiline: !0,
				direct: !1
			},
			f362c42: {
				type: "text",
				label: "Paragraph: “Intimacy means to be…”",
				max: 172,
				multiline: !0,
				direct: !1
			},
			f895af8: {
				type: "text",
				label: "Paragraph: “Deepak Choprah says “when you…”",
				max: 225,
				multiline: !0,
				direct: !1
			},
			f7d8b1d: {
				type: "text",
				label: "Paragraph: ““To have intimacy, there is an…”",
				max: 218,
				multiline: !0,
				direct: !1
			},
			f3c0b8b: {
				type: "text",
				label: "Paragraph: “IN-TO-ME-SEE. If you lack…”",
				max: 199,
				multiline: !0,
				direct: !1
			},
			f846ff0: {
				type: "link",
				label: "Link: “Back: Reality or Choice”",
				labelMax: 42
			},
			fa3f0f4: {
				type: "link",
				label: "Link: “Next: Co-Creating”",
				labelMax: 40
			}
		},
		defaults: {
			f4c700c: "Stage 4 of 7",
			fa95729: "The Brain Dance",
			f39f4a1: {
				src: "/assets/photos/couple-cooking.jpg",
				alt: "A couple cooking together"
			},
			f51d3c6: "This is a magnificent stage for a relationship and lives in the background for the life of the relationship. You cannot have the beauty of this stage without powerfully moving through stage 3. When you are stuck in stage 3 stage 4 cannot come alive. By now you’ve chosen the partner, you’ve chosen the relationship and stages 1-3 are complete in this cycle.",
			f79447d: "The brain dance is a brain syncing. You start to think alike, the couple has a mind of its own. It does not minimize individuality; on the contrary it thrives on individuality. Thinking alike doesn’t mean always agreeing, it means though honoring your differences of opinion. You are in sync, a harmony of rhythm to the dance. Team players, playmates and during the brain dance we never want one partner against the other. If one partner tries to control the dance, he destroys it, think of it this way, two different views of the same reality adds a level of depth and dimension to that reality and by the same token two different rhythms of the heart add depth and dimension to the brain dance. There are 6-rhythms of the heart adapted from THE FIVE LOVE LANGUAGES written by Gary Chapman.",
			f2b944c: "Learning your partner’s rhythm of the heart is an access to a long lasting experience of love. Teach your partner the rhythm of your heart by learning and playing his/hers.",
			f5e7c6c: "Most everyone will relate to all rhythms, but ONE will stand out as the ONE that really makes your brain dance. It’s the one you cannot live without. If you aren’t sure right off, ask yourself the question “What do I most complain about not getting enough of?” That will likely be the one. What does your partner complain about not getting enough of? That’s likely theirs. And you can also go down the list and ask yourself, which, can I do without. Yours is the one you can’t do without.",
			f02616b: "The good news is you don’t have to give any rhythms up; in fact you will want to practice them all in your relationships. But if want a peaceful, fulfilling, satisfying and lasting love you better learn your partners number 1 and give it everything you got. When times get rough it’s how much of the rhythm got played over the years that will help you to powerfully sustain.",
			f6f8713: "The rhythm to the heart brings about the brain dance and the brain dance brings about intimacy.",
			f362c42: "Intimacy means to be vulnerable; to feel neither superior, nor inferior; to be authentically present.",
			f895af8: "Deepak Choprah says “when you are truly being intimate, you enter a state of timelessness – an orgasmic, ecstatic state of oneness.”",
			f7d8b1d: "“To have intimacy, there is an unfoldment of surrender – where you have no desire to manipulate/cajole/seduce the other person.”",
			f3c0b8b: "IN-TO-ME-SEE. If you lack harmony in the brain dance or you are holding onto resentments or regrets intimacy is LOST.",
			f846ff0: {
				label: "Back: Reality or Choice",
				href: "#reality-or-choice"
			},
			fa3f0f4: {
				label: "Next: Co-Creating",
				href: "#co-creating"
			}
		}
	},
	"seven-stages-co-creating": {
		label: "Co-Creating",
		description: "20 texts, 2 buttons or links, 1 photo",
		maxCopies: 1,
		required: !1,
		fields: {
			fb5c048: {
				type: "text",
				label: "Paragraph: “Stage 5 of 7”",
				max: 60,
				multiline: !0,
				direct: !1
			},
			fe2fe19: {
				type: "text",
				label: "Section heading: “Co-Creating”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f58c063: {
				type: "image",
				label: "Photo: A couple sitting together on a…",
				decorative: !1
			},
			f1dd56b: {
				type: "text",
				label: "Paragraph: “Look at your past…”",
				max: 482,
				multiline: !0,
				direct: !1
			},
			fde5e8e: {
				type: "text",
				label: "Paragraph: “This is where the “lights” come…”",
				max: 400,
				multiline: !0,
				direct: !1
			},
			f9d3b4a: {
				type: "text",
				label: "Paragraph: “Scientific research shows that…”",
				max: 291,
				multiline: !0,
				direct: !1
			},
			f36b00e: {
				type: "text",
				label: "Paragraph: “Martin Seligman – the founder…”",
				max: 364,
				multiline: !0,
				direct: !1
			},
			f1e1f86: {
				type: "text",
				label: "Paragraph: “There lives within us a…”",
				max: 838,
				multiline: !0,
				direct: !1
			},
			f729f15: {
				type: "text",
				label: "Paragraph: “Life is precious. The benefit…”",
				max: 443,
				multiline: !0,
				direct: !1
			},
			f45efb3: {
				type: "text",
				label: "Paragraph: “Life, as we know it is short.…”",
				max: 400,
				multiline: !0,
				direct: !1
			},
			fc2acfd: {
				type: "text",
				label: "Paragraph: “Something bigger. We are a very…”",
				max: 400,
				multiline: !0,
				direct: !1
			},
			fae5e7f: {
				type: "text",
				label: "Paragraph: “We are unique. We are part of a…”",
				max: 400,
				multiline: !0,
				direct: !1
			},
			f1b39f4: {
				type: "text",
				label: "Paragraph: “Being truthful and loving…”",
				max: 400,
				multiline: !0,
				direct: !1
			},
			fd325ac: {
				type: "text",
				label: "Paragraph: “Some couples said this about…”",
				max: 89,
				multiline: !0,
				direct: !1
			},
			f80710f: {
				type: "text",
				label: "List item: ““The answer to this question…”",
				max: 363,
				multiline: !0,
				direct: !1
			},
			f3a36f1: {
				type: "text",
				label: "List item: ““Last year, my husband and I…”",
				max: 363,
				multiline: !0,
				direct: !1
			},
			f0a9784: {
				type: "text",
				label: "List item: ““Living in integrity gives my…”",
				max: 317,
				multiline: !0,
				direct: !1
			},
			f522898: {
				type: "text",
				label: "List item: ““Knowing that we will soon be…”",
				max: 342,
				multiline: !0,
				direct: !1
			},
			f69c90d: {
				type: "text",
				label: "List item: ““We were brought up in…”",
				max: 525,
				multiline: !0,
				direct: !1
			},
			f13da68: {
				type: "text",
				label: "List item: ““My wife and I write music…”",
				max: 266,
				multiline: !0,
				direct: !1
			},
			f18fdf8: {
				type: "text",
				label: "List item: ““My partner and I tried…”",
				max: 465,
				multiline: !0,
				direct: !1
			},
			f375839: {
				type: "link",
				label: "Link: “Back: The Brain Dance”",
				labelMax: 40
			},
			f55a15e: {
				type: "link",
				label: "Link: “Next: The Itch”",
				labelMax: 40
			}
		},
		defaults: {
			fb5c048: "Stage 5 of 7",
			fe2fe19: "Co-Creating",
			f58c063: {
				src: "/assets/photos/couple-bench.jpg",
				alt: "A couple sitting together on a bench"
			},
			f1dd56b: "Look at your past relationships, you may see that you have rushed into this stage at one time or another, trying to save it or make it work. This stage, when it occurs naturally, happens around year 5 or year 6. It will make itself evident and will grow from a deep and meaningful foundation. When ignored, the couple will experience boredom, insignificance and a lack of real passion.",
			fde5e8e: "This is where the “lights” come on, and you are looking for your unique contribution to be expressed in the world, beyond just being a couple. People who have meaning and purpose in their lives are happier, feel more in control and get more out of what they do. They also experience less stress, anxiety and depression.",
			f9d3b4a: "Scientific research shows that having a connection to something bigger than ourselves, a religious belief, or a spiritual side to our lives makes us happier and healthier.",
			f36b00e: "Martin Seligman – the founder of positive psychology – describes meaning as a vital component of happiness and well-being. Studies of couples who believe their lives ‘have meaning’ show big benefits for well-being.",
			f1e1f86: "There lives within us a passion, a passion for something, a motivation to make some kind of difference, to leave a mark, a legacy. Although finding meaning is about connecting to something beyond ourselves, it also seems to tap into to something fundamental within all of us. For some people this becomes obvious early on – for example a calling to teach or become a doctor or to follow a particular faith, raising a family. For many however it is a search that can take a lifetime. Sometimes a practice, such as meditation, can help us become more in touch with our feelings and deepest selves. The following statements will begin to ring within you as stage 5 evolves:",
			f729f15: "Life is precious. The benefit we have over all other life on earth is the conscious awareness of our ‘self”, our “life”. We don’t just breath, eat, and sleep. We have the ability to use our talents and desires in fantastic ways. We need-we want to accomplish something. We may not be sure what that something is, but it exists and we want to investigate.",
			f45efb3: "Life, as we know it is short. When we are young, time has little meaning to us. Through our adult years, life fills up with the process of living. Time for reflection has to be “taken”, it’s rarely available otherwise. And at some point, mortality stares us in the face. The time to accomplish is “now”.",
			fc2acfd: "Something bigger. We are a very small part of a very large universe. When we die, most of the other 7-billion plus people on earth won’t notice. We are part of a larger cosmic existence and are connected. We want our connection to account for something that contributes in some way.",
			fae5e7f: "We are unique. We are part of a larger whole and yet we are still unique. Everything on earth is unique in some way or another. There is no one else who has the exact makeup that we do, and no one ever will. We have a unique contribution to this planet (to this universe?), one that makes a difference.",
			f1b39f4: "Being truthful and loving matters. Loving me teaches those around me to love me. Loving “me” authentically has love experienced, expressed and expanded around me. The couple we are, is that expression, experience and expansion in reality.",
			fd325ac: "Some couples said this about their “couple purpose”:",
			f80710f: "“The answer to this question has changed over the years. In the past, we have done animal rescue. At one point we worked to raise awareness about the rise in antibiotic resistant infections in mainstream society.”",
			f3a36f1: "“Last year, my husband and I donated some weeping willow trees to a local park that had lost some over the winter. I think that I feel like my life has meaning when I am able to act in accordance with my beliefs.”",
			f0a9784: "“Living in integrity gives my life meaning. Being able to help steer my kids in the right direction, knowing that they are able to talk to me about anything and know I won’t judge them.”",
			f522898: "“Knowing that we will soon be teaching people the science of happiness through our 12-step program and change not only where we live but hopefully the whole culture of the UK and eventually the world.”",
			f69c90d: "“We were brought up in religious families and, although we don’t follow any religion now, we are spiritual people. We’re all part of a bigger web of life and much more inter-connected than we realize. For us meaning and purpose come from doing a job that we feel makes a positive contribution, trying to be great parents – and doing what we can to care for the world around us – the environment, other people and so on.”",
			f13da68: "“My wife and I write music together and perform. Our children are grown. This keeps us close and gives us a sense of purpose. Our lives are happy and full.”",
			f18fdf8: "“My partner and I tried starting a business together, but it wasn’t as fulfilling as we had hoped. It didn’t make the kind of difference we needed. But that lead to coaching others in starting their businesses and getting off on the right foot. We’ve now been doing this for 6-years and have found it to be an extraordinary expression of our talents and our contribution.”",
			f375839: {
				label: "Back: The Brain Dance",
				href: "#brain-dance"
			},
			f55a15e: {
				label: "Next: The Itch",
				href: "#the-itch"
			}
		}
	},
	"seven-stages-the-itch": {
		label: "The Itch",
		description: "19 texts, 2 buttons or links, 1 photo",
		maxCopies: 1,
		required: !1,
		fields: {
			fa4f39e: {
				type: "text",
				label: "Paragraph: “Stage 6 of 7”",
				max: 60,
				multiline: !0,
				direct: !1
			},
			f7ee1c9: {
				type: "text",
				label: "Section heading: “The Itch”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f582c88: {
				type: "image",
				label: "Photo: A person looking out of a…",
				decorative: !1
			},
			fb6c8a0: {
				type: "text",
				label: "Paragraph: “There’s no consensus among…”",
				max: 619,
				multiline: !0,
				direct: !1
			},
			f14a87f: {
				type: "text",
				label: "Paragraph: “At the gym someone catches…”",
				max: 514,
				multiline: !0,
				direct: !1
			},
			f10f3bc: {
				type: "text",
				label: "Paragraph: “The seven-year itch, they used…”",
				max: 482,
				multiline: !0,
				direct: !1
			},
			ff78a63: {
				type: "text",
				label: "Paragraph: “Suddenly the couple is plunged…”",
				max: 455,
				multiline: !0,
				direct: !1
			},
			fdb5c4f: {
				type: "text",
				label: "Paragraph: “Some theories suggest that our…”",
				max: 1718,
				multiline: !0,
				direct: !1
			},
			ffcf694: {
				type: "text",
				label: "Paragraph: “The three key ingredients in…”",
				max: 448,
				multiline: !0,
				direct: !1
			},
			f0e5708: {
				type: "text",
				label: "Paragraph: “It’s hard to imagine that after…”",
				max: 512,
				multiline: !0,
				direct: !1
			},
			f7bfcc4: {
				type: "text",
				label: "List item: “Strategy #1: Break relationship…”",
				max: 96,
				multiline: !1,
				direct: !1
			},
			fab0831: {
				type: "text",
				label: "List item: “Strategy #2: Carve out quality…”",
				max: 85,
				multiline: !1,
				direct: !1
			},
			fe0b067: {
				type: "text",
				label: "List item: “Strategy #3: Maintain your own…”",
				max: 67,
				multiline: !1,
				direct: !1
			},
			f1081c5: {
				type: "text",
				label: "List item: “Strategy #4: Keep the lines of…”",
				max: 84,
				multiline: !1,
				direct: !1
			},
			f695869: {
				type: "text",
				label: "List item: “Strategy #5: Rebuild intimacy…”",
				max: 63,
				multiline: !1,
				direct: !1
			},
			f17f403: {
				type: "text",
				label: "List item: “Strategy #6: Express your needs”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fd7b38d: {
				type: "text",
				label: "List item: “Strategy #7: Choose happiness…”",
				max: 96,
				multiline: !1,
				direct: !1
			},
			f8a87f3: {
				type: "text",
				label: "Paragraph: “The key to experiencing a…”",
				max: 915,
				multiline: !0,
				direct: !1
			},
			fd1cbb7: {
				type: "text",
				label: "Paragraph: “Couples who stay together…”",
				max: 400,
				multiline: !0,
				direct: !1
			},
			f18175d: {
				type: "text",
				label: "Paragraph: “A couple is at the greatest…”",
				max: 418,
				multiline: !0,
				direct: !1
			},
			fb08318: {
				type: "link",
				label: "Link: “Back: Co-Creating”",
				labelMax: 40
			},
			f07a0f6: {
				type: "link",
				label: "Link: “Next: The Awakening”",
				labelMax: 40
			}
		},
		defaults: {
			fa4f39e: "Stage 6 of 7",
			f7ee1c9: "The Itch",
			f582c88: {
				src: "/assets/photos/alone-window.jpg",
				alt: "A person looking out of a window, thinking"
			},
			fb6c8a0: "There’s no consensus among experts as to why the itch may occur. Perhaps it’s a matter of timing; some couples will have successfully raised one or two children, only to realize that they don’t really want to be together any longer. Or, some couples may have spent enough time together that the relationship is no longer exciting and all of those pesky habits and traits that were tolerable through the first few years of the relationship are now like nails on a chalkboard (a.k.a. intolerable).",
			f14a87f: "At the gym someone catches “your” eye. And they are funny or think you are funny. There’s a glint in their eye as they flirt and flatter in a way your partner hasn’t for quite some time, and for parents it may be since before the kids were born. Meanwhile, your partner is getting to know the 24-year-old in marketing, who still has the fresh, dewy optimism of youth. Not to mention a firm, tight youthful body.",
			f10f3bc: "The seven-year itch, they used to call it, timing those years from the start of the romance. Except that it’s not really an itch. More like a vivid, festering sore. Still, possibly dreaming of better things bored by his/her increasingly dull, lifeless, sexless partner. While the other is wondering whether there isn’t just enough time for one last shot at something hotter and better.",
			ff78a63: "Suddenly the couple is plunged into a hell of furious arguments. For parents they are conducted in a whisper in the hope that the children won’t hear. Accusations and counter-accusations, denials and rebuttals, lies and half-truths fly back and forth, while their love lay bleeding on the kitchen floor. From here, there are not too many ways for the couple to go.",
			fdb5c4f: "Some theories suggest that our bodies and minds develop and change every seven years. Austrian philosopher and teacher Rudolf Steiner created a theory of human development based on seven-year cycles that were associated with astrology. According to his theories, humans experience changes physically and mentally every seven years. It makes some sense that if we experience large changes in personal growth, experience, knowledge and goals every seven years, that these changes will make a couple less stable and increase the probability of infidelity. A cooperative relationship involving co-parenting can potentially suffer from the commitment problem, which means that when the costs of being in a relationship outweigh its benefits for one of the partners, this person may be tempted to call it quits. Economist Robert Frank has suggested—in a book titled Passions Within Reason: The Strategic Role of the Emotions—that romantic love evolved to provide the ultimate solution to the commitment problem, the only one that can ensure that two people stay together. Love is an irrational force that makes people want to be together no matter what the circumstances are, no matter how bad the cost-benefits ratios are. Frank argued that relationships motivated by irrational love are more successful than those motivated by material self-interest or exchange and cooperation.",
			ffcf694: "The three key ingredients in any lasting relationship are truthfulness, forgiveness and commitment. The couple hangs on through the tough times and reaps the rewards. Their jobs are going well. They’re as cash-rich as they ever have been and the possibility of Stage 7, the Awakening stage becomes available and offers the couple more than they ever dreamed.",
			f0e5708: "It’s hard to imagine that after all the time, energy, and work that goes into finding the right long term relationship, things could ever go south. But with statistics pointing to over half of all unions ending, and the itch scratching at many a long term relationship’s door, how can couples fail-safe their chances of happily ever after? The following 7-strategies may hold the answer to that very question.",
			f7bfcc4: "Strategy #1: Break relationship patterns that don’t work",
			fab0831: "Strategy #2: Carve out quality time for each other",
			fe0b067: "Strategy #3: Maintain your own identity",
			f1081c5: "Strategy #4: Keep the lines of communication open",
			f695869: "Strategy #5: Rebuild intimacy ongoing",
			f17f403: "Strategy #6: Express your needs",
			fd7b38d: "Strategy #7: Choose happiness over your need to be right",
			f8a87f3: "The key to experiencing a successful relationship future lies in one simple question: Would you rather be right, or would you rather be happy? Chances are, you know those people in relationships who would much rather be right than happy. They’re the ones who constantly nag, belittle and fight with their partner over every little thing. Do you want to be that person or the kind of person whose relationship is blissful because they’ve let go of the need to always have the last word, the right answer, or prove their partner wrong? By letting go of the desire to always be right at any cost, you give yourself and your partner permission to enjoy life again. Happier relationship, more love and less stress? Sounds like a win-win!",
			fd1cbb7: "Couples who stay together and/or married for seven years are likely to be together for good, experts say. A study found that by the time a couple has been together that long their union is increasingly likely to last. After ten years their chance of separating has diminished to half what it was when they committed.",
			f18175d: "A couple is at the greatest risk of separating after they have been together for four or five years, the report said, and after that their chances of a lifetime together improve. After ten years, the chance of divorce is down to 20%, and only one in 100-couples who have been married for 40-years will be parted by anything but death.",
			fb08318: {
				label: "Back: Co-Creating",
				href: "#co-creating"
			},
			f07a0f6: {
				label: "Next: The Awakening",
				href: "#awakening"
			}
		}
	},
	"seven-stages-awakening": {
		label: "The Awakening",
		description: "29 texts, 2 buttons or links, 1 photo",
		maxCopies: 1,
		required: !1,
		fields: {
			f2de781: {
				type: "text",
				label: "Paragraph: “Stage 7 of 7”",
				max: 60,
				multiline: !0,
				direct: !1
			},
			f03f5b2: {
				type: "text",
				label: "Section heading: “The Awakening”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f28c144: {
				type: "image",
				label: "Photo: An older couple laughing together",
				decorative: !1
			},
			fd197db: {
				type: "text",
				label: "Paragraph: “Awakening for a couple can be…”",
				max: 400,
				multiline: !0,
				direct: !1
			},
			fecfa5a: {
				type: "text",
				label: "Paragraph: “The couple after having…”",
				max: 447,
				multiline: !0,
				direct: !1
			},
			ffb1a73: {
				type: "text",
				label: "Paragraph: “Couples rediscover each other.…”",
				max: 104,
				multiline: !0,
				direct: !1
			},
			fb225a7: {
				type: "text",
				label: "Paragraph: “the flat refusal to ever give…”",
				max: 106,
				multiline: !0,
				direct: !1
			},
			f00e841: {
				type: "text",
				label: "Paragraph: “Love is expressed and…”",
				max: 400,
				multiline: !0,
				direct: !1
			},
			f8dd806: {
				type: "text",
				label: "Paragraph: “My motto for our marriage is we…”",
				max: 128,
				multiline: !0,
				direct: !1
			},
			f4fe2f5: {
				type: "text",
				label: "Paragraph: “always assume that his…”",
				max: 373,
				multiline: !0,
				direct: !1
			},
			fc89a48: {
				type: "text",
				label: "Paragraph: “Key characteristics of the…”",
				max: 67,
				multiline: !0,
				direct: !1
			},
			f943038: {
				type: "text",
				label: "List item: “Both partners attention is…”",
				max: 97,
				multiline: !1,
				direct: !1
			},
			fbbe0fb: {
				type: "text",
				label: "List item: “There is a heightened sense of…”",
				max: 67,
				multiline: !1,
				direct: !1
			},
			f64a7f1: {
				type: "text",
				label: "List item: “An enhanced visual…”",
				max: 116,
				multiline: !1,
				direct: !1
			},
			f46d724: {
				type: "text",
				label: "List item: “Ultimate experiences of the…”",
				max: 89,
				multiline: !1,
				direct: !1
			},
			f3186ea: {
				type: "text",
				label: "List item: “Enhanced empathy.”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fec4b30: {
				type: "text",
				label: "List item: “Nonjudgemental attitude.”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f554a99: {
				type: "text",
				label: "List item: “Increased creativity and joy.”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fbe6fde: {
				type: "text",
				label: "List item: “Awareness of a benevolent…”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f50d7f0: {
				type: "text",
				label: "List item: “Powerful methods of dealing…”",
				max: 72,
				multiline: !1,
				direct: !1
			},
			f626531: {
				type: "text",
				label: "List item: “Dreams are more coherent.”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fc77ce9: {
				type: "text",
				label: "List item: “Authentic, accessible, sense of…”",
				max: 118,
				multiline: !1,
				direct: !1
			},
			fe6a4d7: {
				type: "text",
				label: "List item: “Perception that every moment is…”",
				max: 62,
				multiline: !1,
				direct: !1
			},
			f2cb3c3: {
				type: "text",
				label: "List item: “Modest and content with the…”",
				max: 123,
				multiline: !1,
				direct: !1
			},
			f4e6716: {
				type: "text",
				label: "List item: “Impartial, detached, peaceful…”",
				max: 75,
				multiline: !1,
				direct: !1
			},
			fa6a8ca: {
				type: "text",
				label: "List item: “Ability to adapt and experience…”",
				max: 128,
				multiline: !1,
				direct: !1
			},
			fc55a19: {
				type: "text",
				label: "Paragraph: “Perhaps consciousness is always…”",
				max: 845,
				multiline: !0,
				direct: !1
			},
			f87885e: {
				type: "text",
				label: "Paragraph: “a spiritual awakening is a…”",
				max: 470,
				multiline: !0,
				direct: !1
			},
			f9d4689: {
				type: "text",
				label: "Paragraph: “What really matters is what…”",
				max: 410,
				multiline: !0,
				direct: !1
			},
			f8a9a49: {
				type: "text",
				label: "Paragraph: “Enlightenment or awakening is a…”",
				max: 913,
				multiline: !0,
				direct: !1
			},
			f7b17fc: {
				type: "link",
				label: "Link: “Back: The Itch”",
				labelMax: 40
			},
			f9a8f0f: {
				type: "link",
				label: "Link: “Back to the top”",
				labelMax: 40
			}
		},
		defaults: {
			f2de781: "Stage 7 of 7",
			f03f5b2: "The Awakening",
			f28c144: {
				src: "/assets/photos/older-couple-laughing.jpg",
				alt: "An older couple laughing together"
			},
			fd197db: "Awakening for a couple can be described as a realization that there is a higher dimension of reality. Such a realization is inevitably accompanied with a heightened positive emotional state. Feelings of joy, appreciation, an outpouring of love and frequently intense ecstasy.",
			fecfa5a: "The couple after having traveled through many of life's tribulations arrive at this place. A space that equals accomplishment while offering a future. A future where the common conflicts between two people have no power. The first cycle enters this stage around year ten. This couple stands out, the partnership is unique, extraordinary and yet very common.",
			ffb1a73: "Couples rediscover each other. The lessons are in the journey",
			fb225a7: "the flat refusal to ever give up on each other, on the couple.",
			f00e841: "Love is expressed and experienced in the simple, small gestures each day. Grateful to be here in this part of our journey, as it gets better with the passing of the years; if you have cultivated and communicated it grows to be stronger than steel and your safe haven.",
			f8dd806: "My motto for our marriage is we are not perfect just perfect for each other",
			f4fe2f5: "always assume that his intention is for whatever is in your best interest even if the intent somehow gets lost in the translation of his actions. 9 times out of 10, there is a misunderstanding that needs to be clarified",
			fc89a48: "Key characteristics of the AWAKE stage.",
			f943038: "Both partners attention is focused on the present moment.",
			fbbe0fb: "There is a heightened sense of reality.",
			f64a7f1: "An enhanced visual appreciation. (of surroundings, art, nature etc.)",
			f46d724: "Ultimate experiences of the common in everyday life.",
			f3186ea: "Enhanced empathy.",
			fec4b30: "Nonjudgemental attitude.",
			f554a99: "Increased creativity and joy.",
			fbe6fde: "Awareness of a benevolent presence.",
			f50d7f0: "Powerful methods of dealing with conflict.",
			f626531: "Dreams are more coherent.",
			fc77ce9: "Authentic, accessible, sense of humor, tolerant, perceptive and wise.",
			fe6a4d7: "Perception that every moment is new.",
			f2cb3c3: "Modest and content with the ordinary while a viewpoint of extraordinary.",
			f4e6716: "Impartial, detached, peaceful and objective.",
			fa6a8ca: "Ability to adapt and experience any viewpoint from the viewers perspective.",
			fc55a19: "Perhaps consciousness is always awake and enlightened, but the amount of awake, or aware consciousness, that is present in any moment will vary. This definition acknowledges that there's a difference in the amount of awakeness, or enlightened consciousness, that different people experience or that one person experiences at different times but still suggests that the potential for full awareness or becoming enlightened is the same for everybody. If every apparent individual consciousness is infinite in its potential, then each can also be infinite both in its capacity to expand or awaken and in its capacity to contract or identify with a narrow or limited experience...",
			f87885e: "a spiritual awakening is a sudden expansion or shift in consciousness, especially a more dramatic one (we don't usually refer to a minor realization as a spiritual awakening). Enlightenment, on the other hand can be used to mark a particular level of realization or awakeness, even if the exact definition varies depending on who is using the word, as it does with every word.",
			f9d4689: "What really matters is what your awareness is doing right now. How is your consciousness appearing or shifting in this moment? Are you realizing more of your experience and Essence right now? Or are you contracting and limiting your awareness with thoughts and identification? Is any shifting happening from reading these words?",
			f8a9a49: "Enlightenment or awakening is a profound mystery, and the best definition may be found in the actual experience of your own shifts in consciousness. Just as it's more nourishing to eat an apple than read about one, so it can be more rewarding to explore the movements of your own awareness than to try to understand these things mentally. While definitions of such things can be helpful, it can also be beneficial to not have too many concepts, which could interfere with your actual experience. It's a good thing that language isn't so fixed or defined when it comes to spiritual unfoldment. Maybe the best definition of enlightenment is no definition. Then there is only what is found in your own direct experience of awareness.",
			f7b17fc: {
				label: "Back: The Itch",
				href: "#the-itch"
			},
			f9a8f0f: {
				label: "Back to the top",
				href: "#top"
			}
		}
	},
	"seven-stages-start-with-a-conversation": {
		label: "Start with a conversation.",
		description: "2 texts, 1 button or link",
		maxCopies: 1,
		required: !1,
		fields: {
			fca16c1: {
				type: "text",
				label: "Section heading: “Start with a conversation.”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f624031: {
				type: "text",
				label: "Paragraph: “It is free, and you will know…”",
				max: 104,
				multiline: !0,
				direct: !1
			},
			ff3cac3: {
				type: "link",
				label: "Button: “Schedule a complimentary session”",
				labelMax: 58
			}
		},
		defaults: {
			fca16c1: "Start with a conversation.",
			f624031: "It is free, and you will know more afterward than you do now.",
			ff3cac3: {
				label: "Schedule a complimentary session",
				href: "https://thestagesoflove.as.me/?appointmentType=18096655"
			}
		}
	},
	"datenight-the-date-night-project": {
		label: "The Date Night Project.",
		description: "5 texts, 2 buttons or links, 4 photos",
		maxCopies: 1,
		required: !1,
		fields: {
			f39e9f9: {
				type: "richtext",
				label: "Main heading: “The Date Night Project.”",
				max: 300
			},
			f62d8b0: {
				type: "text",
				label: "Paragraph: “Simply punch the buttons,…”",
				max: 298,
				multiline: !0,
				direct: !1
			},
			f8a087f: {
				type: "image",
				label: "Photo 1",
				decorative: !0
			},
			fa515f1: {
				type: "image",
				label: "Photo 2",
				decorative: !0
			},
			f375911: {
				type: "image",
				label: "Photo 3",
				decorative: !0
			},
			f6c190d: {
				type: "image",
				label: "Photo 4",
				decorative: !0
			},
			f2b1f7a: {
				type: "text",
				label: "Button: “Roll all at once”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f62850d: {
				type: "text",
				label: "Button: “New game”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			ffc0567: {
				type: "text",
				label: "Button: “Sound: on”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fff3b7c: {
				type: "link",
				label: "Link: “See how it works”",
				labelMax: 40
			},
			fc88cb4: {
				type: "link",
				label: "Link: “Get the printed cards”",
				labelMax: 40
			}
		},
		defaults: {
			f39e9f9: "The Date Night <em>Project.</em>",
			f62d8b0: "Simply punch the buttons, almost like a slot machine, and let The Date Night Project create the possibilities. It’s simple. It’s fun. And most importantly, you do it together.",
			f8a087f: {
				src: "/assets/dn/date/01.jpg",
				alt: ""
			},
			fa515f1: {
				src: "/assets/dn/conversation/01.jpg",
				alt: ""
			},
			f375911: {
				src: "/assets/dn/creativity/01.jpg",
				alt: ""
			},
			f6c190d: {
				src: "/assets/dn/byte/01.jpg",
				alt: ""
			},
			f2b1f7a: "Roll all at once",
			f62850d: "New game",
			ffc0567: "Sound: on",
			fff3b7c: {
				label: "See how it works",
				href: "#how"
			},
			fc88cb4: {
				label: "Get the printed cards",
				href: "#cards"
			}
		}
	},
	"datenight-how": {
		label: "Four decks. One card from each.",
		description: "14 texts",
		maxCopies: 1,
		required: !1,
		fields: {
			f0bf1d5: {
				type: "text",
				label: "Section heading: “Four decks. One card from each.”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fdb2837: {
				type: "text",
				label: "Paragraph: “A few days before date night,…”",
				max: 136,
				multiline: !0,
				direct: !1
			},
			fe416c7: {
				type: "text",
				label: "Text: “Deck one”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f6cbb5d: {
				type: "text",
				label: "Sub-heading: “The Date”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			ff9a0b6: {
				type: "text",
				label: "Paragraph: “The plan for the evening, like…”",
				max: 142,
				multiline: !0,
				direct: !1
			},
			f4fff76: {
				type: "text",
				label: "Text: “Deck two”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fddc24b: {
				type: "text",
				label: "Sub-heading: “The conversation starter”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f8782dd: {
				type: "text",
				label: "Paragraph: “A question that gets you…”",
				max: 148,
				multiline: !0,
				direct: !1
			},
			f376aff: {
				type: "text",
				label: "Text: “Deck three”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f5e6c97: {
				type: "text",
				label: "Sub-heading: “The creativity cards”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fd72653: {
				type: "text",
				label: "Paragraph: “A small twist to add, like…”",
				max: 131,
				multiline: !0,
				direct: !1
			},
			f50cb62: {
				type: "text",
				label: "Text: “Deck four”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f061e10: {
				type: "text",
				label: "Sub-heading: “The Love Byte”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f5441ee: {
				type: "text",
				label: "Paragraph: “A short thought about love that…”",
				max: 94,
				multiline: !0,
				direct: !1
			}
		},
		defaults: {
			f0bf1d5: "Four decks. One card from each.",
			fdb2837: "A few days before date night, choose a card from every deck. Then make it yours.",
			fe416c7: "Deck one",
			f6cbb5d: "The Date",
			ff9a0b6: "The plan for the evening, like cooking together and serving each other like guests.",
			f4fff76: "Deck two",
			fddc24b: "The conversation starter",
			f8782dd: "A question that gets you talking, like “What was the first good laugh we had together?”",
			f376aff: "Deck three",
			f5e6c97: "The creativity cards",
			fd72653: "A small twist to add, like watercolors, crayons or finger paint on your date.",
			f50cb62: "Deck four",
			f061e10: "The Love Byte",
			f5441ee: "A short thought about love that is unique to this game."
		}
	},
	"datenight-k-band": {
		label: "Section",
		description: "1 text, 1 photo",
		maxCopies: 1,
		required: !1,
		fields: {
			f0dd8d1: {
				type: "image",
				label: "Photo: A couple dancing together on a…",
				decorative: !1
			},
			f576daf: {
				type: "text",
				label: "Quote: “It’s not what you do. It’s the…”",
				max: 97,
				multiline: !1,
				direct: !1
			}
		},
		defaults: {
			f0dd8d1: {
				src: "/assets/photos/couple-dancing-woods.jpg",
				alt: "A couple dancing together on a wooded path"
			},
			f576daf: "It’s not what you do. It’s the spirit in which you do it."
		}
	},
	"datenight-date-night-is-an-investment-in": {
		label: "Date night is an investment in…",
		description: "3 texts, 1 photo",
		maxCopies: 1,
		required: !1,
		fields: {
			f43ea38: {
				type: "text",
				label: "Section heading: “Date night is an investment in…”",
				max: 79,
				multiline: !1,
				direct: !1
			},
			f8663e5: {
				type: "text",
				label: "Paragraph: “Intentional sharing and…”",
				max: 400,
				multiline: !0,
				direct: !1
			},
			ffb6667: {
				type: "text",
				label: "Paragraph: “Couples who have couple time…”",
				max: 237,
				multiline: !0,
				direct: !1
			},
			f509c09: {
				type: "image",
				label: "Photo: A couple holding hands across a…",
				decorative: !1
			}
		},
		defaults: {
			f43ea38: "Date night is an investment in the two of you.",
			f8663e5: "Intentional sharing and meaningful time together are important to the health of a relationship and should not be neglected. When a couple makes the effort to spend time together and keep developing their relationship, no matter what is going on, they are more likely to grow closer rather than apart.",
			ffb6667: "Couples who have couple time every week are 3.5 times more likely to report being “very happy” in their relationships than those who don’t.",
			f509c09: {
				src: "/assets/photos/candlelight-dinner.jpg",
				alt: "A couple holding hands across a candlelit dinner table"
			}
		}
	},
	"datenight-three-rules-of-the-project": {
		label: "Three rules of the project.",
		description: "7 texts",
		maxCopies: 1,
		required: !1,
		fields: {
			ff746b1: {
				type: "text",
				label: "Section heading: “Three rules of the project.”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f9988c3: {
				type: "text",
				label: "Sub-heading: “Do the date you draw.”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f1ff66f: {
				type: "text",
				label: "Paragraph: “Use the planned dates in order,…”",
				max: 371,
				multiline: !0,
				direct: !1
			},
			f866f6f: {
				type: "text",
				label: "Sub-heading: “Take turns.”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fea525f: {
				type: "text",
				label: "Paragraph: “The couple alternates…”",
				max: 400,
				multiline: !0,
				direct: !1
			},
			fdcd3e6: {
				type: "text",
				label: "Sub-heading: “Choose your rituals.”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			ffebce6: {
				type: "text",
				label: "Paragraph: “Rituals are symbols of intimacy…”",
				max: 257,
				multiline: !0,
				direct: !1
			}
		},
		defaults: {
			ff746b1: "Three rules of the project.",
			f9988c3: "Do the date you draw.",
			f1ff66f: "Use the planned dates in order, or draw one from a jar. No redos, even if you think “this isn’t for us.” Your job is to take the date as it is designed and then redesign it creatively to fit your desires and abilities.",
			f866f6f: "Take turns.",
			fea525f: "The couple alternates responsibility, and each of you gets creative control. If you don’t feel creative, you are probably resourceful, so ask someone who can help. It is not the date itself but everything that goes into it that expresses love.",
			fdcd3e6: "Choose your rituals.",
			ffebce6: "Rituals are symbols of intimacy and a shared sense of the couple. Choose at least three you can agree on and use them all day, every week, on your day."
		}
	},
	"datenight-a-few-rituals-to-start-with": {
		label: "A few rituals to start with.",
		description: "14 texts, 1 button or link",
		maxCopies: 1,
		required: !1,
		fields: {
			f3a35b8: {
				type: "text",
				label: "Section heading: “A few rituals to start with.”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f8b3cf7: {
				type: "text",
				label: "List item: “Coffee in bed”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fa8c102: {
				type: "text",
				label: "List item: “Special hidden notes”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			ff723fa: {
				type: "text",
				label: "List item: “Hold hands all day”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f11c151: {
				type: "text",
				label: "List item: “Play “your song””",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f34e4a8: {
				type: "text",
				label: "List item: “Candles”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f2cf009: {
				type: "text",
				label: "List item: “Flowers in a vase”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f90255d: {
				type: "text",
				label: "List item: “Dance, with or without music”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fd60dc8: {
				type: "text",
				label: "List item: “Unexpected acts of kindness”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f305d8b: {
				type: "text",
				label: "List item: “Compliment each other”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			ffdd597: {
				type: "text",
				label: "List item: “Count down to your evening”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fa7d0ce: {
				type: "text",
				label: "List item: “Bubble baths”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f47511e: {
				type: "text",
				label: "List item: “Steal kisses all day long”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fa694e7: {
				type: "text",
				label: "Paragraph: “Not sure which rituals fit the…”",
				max: 126,
				multiline: !0,
				direct: !1
			},
			f40bbef: {
				type: "link",
				label: "Button: “Set up a session”",
				labelMax: 40
			}
		},
		defaults: {
			f3a35b8: "A few rituals to start with.",
			f8b3cf7: "Coffee in bed",
			fa8c102: "Special hidden notes",
			ff723fa: "Hold hands all day",
			f11c151: "Play “your song”",
			f34e4a8: "Candles",
			f2cf009: "Flowers in a vase",
			f90255d: "Dance, with or without music",
			fd60dc8: "Unexpected acts of kindness",
			f305d8b: "Compliment each other",
			ffdd597: "Count down to your evening",
			fa7d0ce: "Bubble baths",
			f47511e: "Steal kisses all day long",
			fa694e7: "Not sure which rituals fit the two of you? Thomas will help you find them.",
			f40bbef: {
				label: "Set up a session",
				href: "https://thestagesoflove.as.me/?appointmentType=18096655"
			}
		}
	},
	"datenight-want-something-smaller-to-star": {
		label: "Want something smaller to start?",
		description: "4 texts, 2 buttons or links",
		maxCopies: 1,
		required: !1,
		fields: {
			f21a9dc: {
				type: "text",
				label: "Section heading: “Want something smaller to start?”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f3fda24: {
				type: "text",
				label: "Paragraph: “Fifty-two cards that inspire…”",
				max: 400,
				multiline: !0,
				direct: !0
			},
			f809115: {
				type: "text",
				label: "Text: “Love Bytes, Deck One.”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f482c77: {
				type: "text",
				label: "Text: “$35”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f583b14: {
				type: "link",
				label: "Link: “Buy Love Bytes”",
				labelMax: 40
			},
			fe4398e: {
				type: "link",
				label: "Link: “Refunds & shipping”",
				labelMax: 40
			}
		},
		defaults: {
			f21a9dc: "Want something smaller to start?",
			f3fda24: "Fifty-two cards that inspire simple but effective actions that help a couple feel closer and more intimate, with instructions for different ways to use them. Draw a card and take the action. Add a little creativity and it becomes a date night.",
			f809115: "Love Bytes, Deck One.",
			f482c77: "$35",
			f583b14: {
				label: "Buy Love Bytes",
				href: "https://square.link/u/5Ut8QH03"
			},
			fe4398e: {
				label: "Refunds & shipping",
				href: "/refunds"
			}
		}
	},
	"datenight-cards": {
		label: "Want the cards in your hands?",
		description: "5 texts, 2 buttons or links, 1 photo",
		maxCopies: 1,
		required: !1,
		fields: {
			f3d4dc3: {
				type: "text",
				label: "Section heading: “Want the cards in your hands?”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fb760a9: {
				type: "text",
				label: "Paragraph: “The Date Night Project is a…”",
				max: 325,
				multiline: !0,
				direct: !1
			},
			ff66ba0: {
				type: "text",
				label: "Text: “$75”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			ff259b0: {
				type: "text",
				label: "Text: “$99”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f219d67: {
				type: "text",
				label: "Text: “plus a flat $9.95 shipping…”",
				max: 96,
				multiline: !1,
				direct: !1
			},
			f438c8d: {
				type: "link",
				label: "Button: “Buy the Date Night Cards”",
				labelMax: 44
			},
			fe4398e: {
				type: "link",
				label: "Link: “Refunds & shipping”",
				labelMax: 40
			},
			f4671f6: {
				type: "image",
				label: "Photo: Four Date Night Project cards:…",
				decorative: !1
			}
		},
		defaults: {
			f3d4dc3: "Want the cards in your hands?",
			fb760a9: "The Date Night Project is a simple game of four decks of cards. Choose one from each a few days ahead, add a dash of your own creative twists, and you are ready. Date night was never so easy.",
			ff66ba0: "$75",
			ff259b0: "$99",
			f219d67: "plus a flat $9.95 shipping anywhere in the United States",
			f438c8d: {
				label: "Buy the Date Night Cards",
				href: "https://square.link/u/mZmEEWm6"
			},
			fe4398e: {
				label: "Refunds & shipping",
				href: "/refunds"
			},
			f4671f6: {
				src: "/assets/photos/date-night-cards.jpg",
				alt: "Four Date Night Project cards: a date, a creativity card, a conversation starter and a Love Byte"
			}
		}
	},
	"contact-let-s-start-with-a-conversatio": {
		label: "Top banner",
		description: "2 texts, 1 photo",
		maxCopies: 1,
		required: !1,
		fields: {
			f0befbe: {
				type: "richtext",
				label: "Main heading: “Let’s start with a conversation.”",
				max: 300
			},
			fe50fe5: {
				type: "text",
				label: "Paragraph: “The first conversation with…”",
				max: 325,
				multiline: !0,
				direct: !1
			},
			f7316d5: {
				type: "image",
				label: "Photo: Two people talking over coffee…",
				decorative: !1
			}
		},
		defaults: {
			f0befbe: "Let’s start with a <em>conversation.</em>",
			fe50fe5: "The first conversation with Thomas is free. You talk about what is happening, what you would like to change, and whether working together feels like the right fit. No pressure, no obligation.",
			f7316d5: {
				src: "/assets/photos/coffee-conversation.jpg",
				alt: "Two people talking over coffee at a table"
			}
		}
	},
	"contact-book-your-free-conversation": {
		label: "Book your free conversation.",
		description: "6 texts, 1 button or link",
		maxCopies: 1,
		required: !0,
		fields: {
			f711ee6: {
				type: "text",
				label: "Section heading: “Book your free conversation.”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f07d442: {
				type: "text",
				label: "Paragraph: “Pick a time that works for you.…”",
				max: 252,
				multiline: !0,
				direct: !1
			},
			fff0ed7: {
				type: "text",
				label: "List item: “You tell Thomas what is going…”",
				max: 89,
				multiline: !1,
				direct: !1
			},
			f7c9d83: {
				type: "text",
				label: "List item: “He listens and tells you…”",
				max: 80,
				multiline: !1,
				direct: !1
			},
			f35f47f: {
				type: "text",
				label: "List item: “You decide together whether to…”",
				max: 114,
				multiline: !1,
				direct: !1
			},
			ff3cac3: {
				type: "link",
				label: "Button: “Schedule a complimentary session”",
				labelMax: 58
			},
			ff518d4: {
				type: "text",
				label: "Paragraph: “Thomas replies within 24 hours.”",
				max: 60,
				multiline: !0,
				direct: !1
			}
		},
		defaults: {
			f711ee6: "Book your free conversation.",
			f07d442: "Pick a time that works for you. You can meet by Zoom or FaceTime, or in person in San Francisco. Coming as a couple or on your own are both welcome.",
			fff0ed7: "You tell Thomas what is going on, in your own words.",
			f7c9d83: "He listens and tells you honestly what he sees.",
			f35f47f: "You decide together whether to keep going. There is no pressure to.",
			ff3cac3: {
				label: "Schedule a complimentary session",
				href: "https://thestagesoflove.as.me/?appointmentType=18096655"
			},
			ff518d4: "Thomas replies within 24 hours."
		}
	},
	"contact-call": {
		label: "Section",
		description: "5 texts, 5 buttons or links",
		maxCopies: 1,
		required: !1,
		fields: {
			fcbe2f3: {
				type: "text",
				label: "Sub-heading: “Call”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fd15c24: {
				type: "link",
				label: "Link: “916-459-5704”",
				labelMax: 40
			},
			f35ddac: {
				type: "text",
				label: "Sub-heading: “Email”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f2c961e: {
				type: "link",
				label: "Link: “TheStagesofLove@gmail.com”",
				labelMax: 45
			},
			fe44500: {
				type: "text",
				label: "Sub-heading: “Where”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f01c226: {
				type: "text",
				label: "Paragraph: “Online by Zoom or FaceTime, or…”",
				max: 99,
				multiline: !0,
				direct: !1
			},
			f847309: {
				type: "text",
				label: "Sub-heading: “Follow”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f0d3d36: {
				type: "link",
				label: "Link: “Instagram”",
				labelMax: 40
			},
			ff764a3: {
				type: "link",
				label: "Link: “Facebook”",
				labelMax: 40
			},
			f010f9c: {
				type: "link",
				label: "Link: “TikTok”",
				labelMax: 40
			}
		},
		defaults: {
			fcbe2f3: "Call",
			fd15c24: {
				label: "916-459-5704",
				href: "tel:+19164595704"
			},
			f35ddac: "Email",
			f2c961e: {
				label: "TheStagesofLove@gmail.com",
				href: "mailto:TheStagesofLove@gmail.com"
			},
			fe44500: "Where",
			f01c226: "Online by Zoom or FaceTime, or in person in San Francisco.",
			f847309: "Follow",
			f0d3d36: {
				label: "Instagram",
				href: "https://www.instagram.com/thestagesoflove/"
			},
			ff764a3: {
				label: "Facebook",
				href: "https://www.facebook.com/breathtaking.relationships/"
			},
			f010f9c: {
				label: "TikTok",
				href: "https://www.tiktok.com/@thestagesoflove"
			}
		}
	},
	"contact-before-you-reach-out": {
		label: "Before you reach out.",
		description: "11 texts",
		maxCopies: 1,
		required: !1,
		fields: {
			f251371: {
				type: "text",
				label: "Section heading: “Before you reach out.”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fea483b: {
				type: "text",
				label: "Question: “Is the first conversation…”",
				max: 65,
				multiline: !1,
				direct: !1
			},
			feae2f0: {
				type: "text",
				label: "Answer: “Yes. It is a complimentary…”",
				max: 140,
				multiline: !0,
				direct: !1
			},
			fcb84e2: {
				type: "text",
				label: "Question: “Do we both need to come?”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f0cbecf: {
				type: "text",
				label: "Answer: “No. Many couples come together,…”",
				max: 211,
				multiline: !0,
				direct: !1
			},
			f9aa909: {
				type: "text",
				label: "Question: “Is this therapy?”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f361817: {
				type: "text",
				label: "Answer: “No. Thomas is an Educator and…”",
				max: 213,
				multiline: !0,
				direct: !1
			},
			f69a524: {
				type: "text",
				label: "Question: “Where do we meet?”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fbab2e3: {
				type: "text",
				label: "Answer: “By Zoom or FaceTime, or in…”",
				max: 87,
				multiline: !0,
				direct: !1
			},
			fdd48b8: {
				type: "text",
				label: "Question: “How soon will I hear back?”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			ff518d4: {
				type: "text",
				label: "Answer: “Thomas replies within 24 hours.”",
				max: 60,
				multiline: !0,
				direct: !1
			}
		},
		defaults: {
			f251371: "Before you reach out.",
			fea483b: "Is the first conversation really free?",
			feae2f0: "Yes. It is a complimentary session with no pressure and no obligation to continue.",
			fcb84e2: "Do we both need to come?",
			f0cbecf: "No. Many couples come together, and Thomas also works with individuals. If your partner is not sure yet, you can come first.",
			f9aa909: "Is this therapy?",
			f361817: "No. Thomas is an Educator and Coach; this work is not a substitute for mental health care. He does not diagnose or label you.",
			f69a524: "Where do we meet?",
			fbab2e3: "By Zoom or FaceTime, or in person in San Francisco.",
			fdd48b8: "How soon will I hear back?",
			ff518d4: "Thomas replies within 24 hours."
		}
	},
	"site-header": {
		label: "Menu at the top",
		description: "The menu links and the top button",
		maxCopies: 1,
		required: !0,
		fields: {
			f07f237: {
				type: "link",
				label: "Link: “Home”",
				labelMax: 40
			},
			fe66aed: {
				type: "link",
				label: "Link: “Couples Coaching”",
				labelMax: 40
			},
			f09b5b5: {
				type: "link",
				label: "Link: “New Couples”",
				labelMax: 40
			},
			f47fd80: {
				type: "link",
				label: "Link: “About Thomas”",
				labelMax: 40
			},
			f20b6ce: {
				type: "link",
				label: "Link: “Testimonials”",
				labelMax: 40
			},
			fb5eb9d: {
				type: "link",
				label: "Link: “Resources”",
				labelMax: 40
			},
			f9f67fd: {
				type: "link",
				label: "Link: “Books”",
				labelMax: 40
			},
			fcbf3b8: {
				type: "link",
				label: "Link: “Webinars”",
				labelMax: 40
			},
			fb9a3bd: {
				type: "link",
				label: "Link: “The Date Night Project”",
				labelMax: 40
			},
			f17ecca: {
				type: "link",
				label: "Link: “Contact”",
				labelMax: 40
			},
			fed52d2: {
				type: "link",
				label: "Link: “Client Library”",
				labelMax: 40
			},
			ff3cac3: {
				type: "link",
				label: "Button: “Schedule a complimentary session”",
				labelMax: 58
			},
			f1f09c8: {
				type: "text",
				label: "Text: “Menu”",
				max: 60,
				multiline: !1,
				direct: !1
			}
		},
		defaults: {
			f07f237: {
				label: "Home",
				href: "/index.html"
			},
			fe66aed: {
				label: "Couples Coaching",
				href: "/couples.html"
			},
			f09b5b5: {
				label: "New Couples",
				href: "/new-couples.html"
			},
			f47fd80: {
				label: "About Thomas",
				href: "/about.html"
			},
			f20b6ce: {
				label: "Testimonials",
				href: "/testimonials.html"
			},
			fb5eb9d: {
				label: "Resources",
				href: "/books.html"
			},
			f9f67fd: {
				label: "Books",
				href: "/books.html"
			},
			fcbf3b8: {
				label: "Webinars",
				href: "/webinars.html"
			},
			fb9a3bd: {
				label: "The Date Night Project",
				href: "/datenight.html"
			},
			f17ecca: {
				label: "Contact",
				href: "/contact.html"
			},
			fed52d2: {
				label: "Client Library",
				href: "/members.html"
			},
			ff3cac3: {
				label: "Schedule a complimentary session",
				href: "https://thestagesoflove.as.me/?appointmentType=18096655"
			},
			f1f09c8: "Menu"
		}
	},
	"site-footer": {
		label: "Footer at the bottom",
		description: "The closing line, links and contact details",
		maxCopies: 1,
		required: !0,
		fields: {
			ff23ed1: {
				type: "image",
				label: "Photo: The Stages of Love",
				decorative: !1
			},
			f6a8ed5: {
				type: "text",
				label: "Paragraph: “Online and in San Francisco.”",
				max: 60,
				multiline: !0,
				direct: !1
			},
			f1b5063: {
				type: "text",
				label: "Paragraph: “Thomas is an Educator and…”",
				max: 147,
				multiline: !0,
				direct: !1
			},
			f321378: {
				type: "link",
				label: "Link: “Coaching for individuals”",
				labelMax: 44
			},
			fb9a3bd: {
				type: "link",
				label: "Link: “The Date Night Project”",
				labelMax: 40
			},
			fd9e4ae: {
				type: "link",
				label: "Link: “Emotional Resolution”",
				labelMax: 40
			},
			fed52d2: {
				type: "link",
				label: "Link: “Client Library”",
				labelMax: 40
			},
			f0d3d36: {
				type: "link",
				label: "Link: “Instagram”",
				labelMax: 40
			},
			ff764a3: {
				type: "link",
				label: "Link: “Facebook”",
				labelMax: 40
			},
			f010f9c: {
				type: "link",
				label: "Link: “TikTok”",
				labelMax: 40
			},
			f4c7d13: {
				type: "link",
				label: "Link: “Privacy Policy”",
				labelMax: 40
			},
			f478ed8: {
				type: "link",
				label: "Link: “Terms of Use”",
				labelMax: 40
			},
			fd396af: {
				type: "link",
				label: "Link: “Refunds & Shipping”",
				labelMax: 40
			},
			f40d47e: {
				type: "link",
				label: "Link: “Affiliate Disclosure”",
				labelMax: 40
			},
			f775f8c: {
				type: "text",
				label: "Paragraph: “© 2026 The Stages of Love”",
				max: 60,
				multiline: !0,
				direct: !1
			}
		},
		defaults: {
			ff23ed1: {
				src: "/assets/wordmark.png",
				alt: "The Stages of Love"
			},
			f6a8ed5: "Online and in San Francisco.",
			f1b5063: "Thomas is an Educator and Coach; this work is not a substitute for mental health care.",
			f321378: {
				label: "Coaching for individuals",
				href: "/individuals.html"
			},
			fb9a3bd: {
				label: "The Date Night Project",
				href: "/datenight.html"
			},
			fd9e4ae: {
				label: "Emotional Resolution",
				href: "/emotional-resolution.html"
			},
			fed52d2: {
				label: "Client Library",
				href: "/members.html"
			},
			f0d3d36: {
				label: "Instagram",
				href: "https://www.instagram.com/thestagesoflove/"
			},
			ff764a3: {
				label: "Facebook",
				href: "https://www.facebook.com/breathtaking.relationships/"
			},
			f010f9c: {
				label: "TikTok",
				href: "https://www.tiktok.com/@thestagesoflove"
			},
			f4c7d13: {
				label: "Privacy Policy",
				href: "/privacy"
			},
			f478ed8: {
				label: "Terms of Use",
				href: "/terms"
			},
			fd396af: {
				label: "Refunds & Shipping",
				href: "/refunds"
			},
			f40d47e: {
				label: "Affiliate Disclosure",
				href: "/affiliate-disclosure"
			},
			f775f8c: "© 2026 The Stages of Love"
		}
	}
}, j = window.location.origin, M = (e) => window.parent.postMessage(e, j), N = [...document.body.children].filter((e) => e.tagName !== "SCRIPT").map((e) => e.cloneNode(!0)), P = {
	selectedId: null,
	hoveredId: null
}, F = {
	selected: null,
	hovered: null
}, I = (e) => e ? document.querySelector(`[${u.sec}="${CSS.escape(e)}"]`) : null;
function L() {
	for (let e of ["selected", "hovered"]) {
		F[e]?.remove(), F[e] = null;
		let t = I(e === "selected" ? P.selectedId : P.hoveredId);
		if (!t || t.style.display === "none") continue;
		let n = t.getBoundingClientRect();
		if (!n.height) continue;
		let r = document.createElement("div");
		r.setAttribute("aria-hidden", "true"), r.style.cssText = `position:absolute;left:0;right:0;top:${n.top + window.scrollY}px;height:${n.height}px;pointer-events:none;z-index:2147483000;box-sizing:border-box;` + (e === "selected" ? "border:3px solid #AB0F07;background:rgba(171,15,7,.06)" : "border:2px dashed #AB0F07"), document.body.appendChild(r), F[e] = r;
	}
}
function R(e) {
	let t = window.scrollY;
	document.body.querySelectorAll(":scope > :not(script)").forEach((e) => e.remove());
	let n = document.body.querySelector("script");
	for (let e of N) document.body.insertBefore(e.cloneNode(!0), n);
	let r = _(document);
	for (let t of [e.page, e.site]) {
		if (!t) continue;
		let { page: n } = T(t, A, {
			sanitize: k,
			mediaBaseUrl: e.mediaBaseUrl
		}, "draft");
		h(r, n, A, { normalizeRich: k.rich });
	}
	window.scrollTo(0, t), L();
}
window.addEventListener("message", (e) => {
	if (e.origin !== j || e.source !== window.parent) return;
	let t = e.data;
	if (t?.type === "cwd-preview-page") R(t);
	else if (t?.type === "cwd-preview-highlight") P = {
		selectedId: t.selectedId,
		hoveredId: t.hoveredId
	}, L();
	else if (t?.type === "cwd-preview-scroll") {
		let e = I(t.id)?.getBoundingClientRect();
		e && (e.top < 0 || e.top > window.innerHeight * .6) && window.scrollTo({
			top: e.top + window.scrollY - 80,
			behavior: "smooth"
		});
	}
});
var z = (e) => e.target.closest?.(`[${u.sec}]`)?.getAttribute(u.sec) ?? null;
document.addEventListener("click", (e) => {
	e.preventDefault(), e.stopPropagation();
	let t = z(e);
	t && M({
		type: "cwd-preview-select",
		id: t
	});
}, !0), document.addEventListener("submit", (e) => e.preventDefault(), !0);
var B = null;
document.addEventListener("mousemove", (e) => {
	let t = z(e);
	t !== B && (B = t, M({
		type: "cwd-preview-hover",
		id: t
	}));
}), window.addEventListener("resize", L), M({ type: "cwd-preview-ready" });
