// site-editor/static/apply-core.js
var e = {
	id: "data-ed",
	kind: "data-ed-k",
	direct: "data-ed-d",
	prop: "data-ed-p",
	sec: "data-ed-sec"
}, t = (e) => `url('${String(e).replace(/[\\'"()\s<>]/g, (e) => "%" + e.charCodeAt(0).toString(16).toUpperCase().padStart(2, "0"))}')`;
function n(e, n, r) {
	let i = `${n}:${t(r)}`, a = RegExp(`(^|;)(\\s*)${n.replace(/[-]/g, "\\-")}\\s*:\\s*[^;]+`, "i");
	return a.test(e || "") ? String(e).replace(a, (e, t, n) => `${t}${n}${i}`) : (e ? String(e).replace(/;?\s*$/, ";") : "") + i;
}
function r(e, t, n, r) {
	let i = (t, n) => t === n || r && e.type === "richtext" && t === r(n);
	switch (e.type) {
		case "text":
		case "richtext": return i(t, n);
		case "link": return !!n && t?.label === n.label && t?.href === n.href;
		case "image": return !!n && t?.src === n.src && (t?.alt ?? "") === (n.alt ?? "");
		default: return !1;
	}
}
function i(t, r, i, a) {
	let o = t.attr(r, e.direct) === "1";
	switch (i.type) {
		case "text":
			t.setText(r, a, o);
			break;
		case "richtext":
			t.setHtml(r, a);
			break;
		case "link":
			a?.label && t.setText(r, a.label, o), a?.href && t.setAttr(r, "href", a.href);
			break;
		case "image": {
			let i = t.attr(r, e.prop);
			i === "src" ? (a?.src && t.setAttr(r, "src", a.src.replace(/[\s()'"<>]/g, (e) => "%" + e.charCodeAt(0).toString(16).toUpperCase().padStart(2, "0"))), a?.alt !== void 0 && t.setAttr(r, "alt", a.alt)) : i && a?.src && t.setAttr(r, "style", n(t.attr(r, "style") || "", i, a.src));
		}
	}
}
function a(e, t, n, { normalizeRich: a } = {}) {
	let o = [];
	for (let s of t?.blocks ?? []) {
		let t = n[s.type];
		if (!t) continue;
		let c = e.sections(s.id);
		if (c.length) {
			if (s.hidden && !t.required) c.forEach((t) => e.hide(t));
			else {
				o.push(s.id);
				for (let [n, o] of Object.entries(t.fields)) {
					let l = s.data?.[n];
					if (!(l === void 0 || r(o, l, t.defaults[n], a))) for (let t of e.fieldEls(c, n)) i(e, t, o, l);
				}
			}
		}
	}
	o.length > 1 && e.reorder(o);
}
// site-editor/static/apply-dom.js
var o = (t) => `[${e.id}="${String(t).replace(/"/g, "")}"]`;
function s(t = document) {
	let n = {
		sections: (n) => [...t.querySelectorAll(`[${e.sec}="${String(n).replace(/"/g, "")}"]`)],
		fieldEls: (e, t) => {
			let n = [];
			for (let r of e) r.matches(o(t)) && n.push(r), n.push(...r.querySelectorAll(o(t)));
			return n;
		},
		attr: (e, t) => e.getAttribute(t) ?? void 0,
		setAttr: (e, t, n) => e.setAttribute(t, n),
		setText(e, n, r) {
			if (!r) {
				e.textContent = n;
				return;
			}
			let i = [...e.childNodes].filter((e) => e.nodeType === 3 && e.nodeValue.trim());
			if (!i.length) {
				e.insertBefore(t.createTextNode(n), e.firstChild);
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
			let t = e.map((e) => n.sections(e)[0]).filter(Boolean);
			if (t.length < 2) return;
			let r = t[0].parentElement, i = [...r.children], a = new Set(t), o = i.map((e, t) => a.has(e) ? t : -1).filter((e) => e >= 0);
			if (o.every((e, n) => i[e] === t[n])) return;
			let s = i.slice();
			o.forEach((e, n) => {
				s[e] = t[n];
			}), s.forEach((e) => r.appendChild(e));
		}
	};
	return n;
}
// site-editor/shared/allowlist.js
var c = [
	"b",
	"strong",
	"i",
	"em",
	"a",
	"br"
], l = [
	"http",
	"https",
	"mailto",
	"tel"
];
function u(e) {
	let t = String(e ?? "").trim();
	if (!t) return "";
	if (t.startsWith("/") && !t.startsWith("//") || t.startsWith("#")) return t;
	let n = t.match(/^([a-z][a-z0-9+.-]*):/i);
	return n && l.includes(n[1].toLowerCase()) ? t : "";
}
// site-editor/shared/fields.js
var d = (e, t = {}) => ({
	type: "group",
	fields: e,
	...t
}), f = (e) => Math.round(e * 2);
function p(e) {
	return `${e}-${globalThis.crypto?.randomUUID?.().slice(0, 8) ?? Math.random().toString(36).slice(2, 10)}`;
}
function m(e, t, n, r, i) {
	let a = [];
	switch (e.type) {
		case "text": {
			let r = n.sanitize.text(String(t ?? ""));
			return e.multiline || (r = r.replace(/\s*\n+\s*/g, " ")), {
				value: r.trim().slice(0, f(e.max)),
				errors: a
			};
		}
		case "richtext": {
			let r = n.sanitize.rich(String(t ?? "")), i = f(e.max) * 4;
			return {
				value: r.length > i ? n.sanitize.rich(r.slice(0, i)) : r,
				errors: a
			};
		}
		case "image": {
			let o = t && typeof t == "object" ? t : {}, s = String(o.src ?? "").trim(), c = s.startsWith("/") && !s.startsWith("//"), l = n.mediaBaseUrl && s.startsWith(n.mediaBaseUrl), u = s === "" || c || l, d = n.sanitize.text(String(o.alt ?? "")).replace(/\s+/g, " ").trim().slice(0, 200);
			return u || a.push(`${i}: that image address is not allowed`), u && s && !d && r === "publish" && !e.decorative && a.push(`${i}: add a short description (alt text) for this image`), {
				value: {
					src: u ? s : "",
					alt: d
				},
				errors: a
			};
		}
		case "link": {
			let r = t && typeof t == "object" ? t : {};
			return {
				value: {
					label: n.sanitize.text(String(r.label ?? "")).replace(/\s+/g, " ").trim().slice(0, f(e.labelMax)),
					href: u(r.href)
				},
				errors: a
			};
		}
		case "choice": {
			let n = e.options ?? [];
			return {
				value: n.includes(t) ? t : e.default ?? n[0] ?? "",
				errors: a
			};
		}
		case "icon": {
			let n = e.options ?? [];
			return {
				value: n.includes(t) ? t : n[0] ?? "",
				errors: a
			};
		}
		case "number": {
			let n = Number(t), r = e.min ?? 0, i = e.maxValue ?? 1e9;
			return {
				value: Number.isFinite(n) ? Math.min(i, Math.max(r, n)) : r,
				errors: a
			};
		}
		case "list": {
			let o = Array.isArray(t) ? t.slice(0, e.max) : [];
			return r === "publish" && o.length < e.min && a.push(`${i}: needs at least ${e.min} item${e.min === 1 ? "" : "s"}`), {
				value: o.map((t, o) => {
					let s = m(e.item, t, n, r, `${i} #${o + 1}`);
					return a.push(...s.errors), s.value;
				}),
				errors: a
			};
		}
		case "group": {
			let o = t && typeof t == "object" ? t : {}, s = {};
			for (let [t, c] of Object.entries(e.fields)) {
				let e = m(c, o[t], n, r, `${i}.${t}`);
				s[t] = e.value, a.push(...e.errors);
			}
			return {
				value: s,
				errors: a
			};
		}
		default: return {
			value: null,
			errors: [`${i}: unknown field type`]
		};
	}
}
function h(e, t, n, r, i) {
	let a = [], o = Array.isArray(e?.blocks) ? e.blocks : [];
	o.length > 40 && a.push("A page can have at most 40 sections.");
	let s = /* @__PURE__ */ new Set(), c = {}, l = [];
	for (let e of o.slice(0, 40)) {
		let i = t[e?.type];
		if (!i) continue;
		let o = typeof e.id == "string" && /^[a-z0-9_-]{1,60}$/i.test(e.id) ? e.id : null;
		if ((!o || s.has(o)) && (o = p(e.type)), s.add(o), c[e.type] = (c[e.type] ?? 0) + 1, i.maxCopies && c[e.type] > i.maxCopies) {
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
		let u = e.data && typeof e.data == "object" && Object.keys(e.data).length > 0, f = m(d(i.fields), u ? e.data : i.defaults, n, r, i.label);
		a.push(...f.errors), l.push({
			id: o,
			type: e.type,
			hidden: !i.required && !!e.hidden,
			userAdded: !!e.userAdded,
			data: f.value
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
var g = /* @__PURE__ */ new Set([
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
]), _ = /* @__PURE__ */ new Set([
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
function v(e, t) {
	let n = t.createDocumentFragment(), r = [...e.childNodes];
	return r.forEach((e, i) => {
		if (e.nodeType === 3) {
			n.appendChild(t.createTextNode(e.textContent));
			return;
		}
		if (e.nodeType !== 1) return;
		let a = e.tagName.toLowerCase();
		if (g.has(a)) return;
		if (a === "br") {
			n.appendChild(t.createElement("br"));
			return;
		}
		let o = v(e, t);
		if (c.includes(a)) {
			let r = t.createElement(a);
			if (a === "a") {
				let t = u(e.getAttribute("href"));
				t && (r.setAttribute("href", t), /^https?:/i.test(t) && (r.setAttribute("target", "_blank"), r.setAttribute("rel", "noopener noreferrer")));
			}
			r.appendChild(o), n.appendChild(r);
		} else n.appendChild(o), _.has(a) && i < r.length - 1 && n.appendChild(t.createElement("br"));
	}), n;
}
var y = {
	text: function(e) {
		let t = document.createElement("template");
		return t.innerHTML = String(e ?? ""), t.content.textContent ?? "";
	},
	rich: function(e) {
		let t = document.createElement("template");
		t.innerHTML = String(e ?? "");
		let n = document.createElement("div");
		return n.appendChild(v(t.content, document)), n.innerHTML;
	}
}, b = {
	"home-you-can-love-each-other-and-st": {
		label: "Top banner",
		description: "10 texts, 1 button or link, 1 photo",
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
			f2fbb58: {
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
			f6fa73c: {
				label: "Or schedule a complimentary session now",
				href: "https://thestagesoflove.as.me/?appointmentType=18096655"
			},
			fdaf8cb: "The first conversation is free, by Zoom or FaceTime or in person in San Francisco. No pressure, no obligation. Thomas replies within 24 hours.",
			f2fbb58: {
				src: "/assets/photos/couple-kitchen-table.jpg",
				alt: ""
			},
			fc01deb: "Direct, compassionate, insightful",
			fbb172c: "How clients describe Thomas"
		}
	},
	"home-welcome": {
		label: "Hear it from Thomas first.",
		description: "5 texts, 1 button or link",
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
			f3ccc8d: {
				type: "text",
				label: "Text: “For couples”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f4e8f7b: {
				type: "text",
				label: "Text: “Here on your own?”",
				max: 60,
				multiline: !1,
				direct: !1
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
			f3ccc8d: "For couples",
			f4e8f7b: "Here on your own?"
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
			f0bb5f9: {
				type: "text",
				label: "Paragraph: “You don’t need a perfect…”",
				max: 352,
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
			f0bb5f9: "You don’t need a perfect relationship. You need a new way forward. Thomas will not diagnose you, label you, or take a side. He is a coach, not a therapist, and he is honest with you in a way that feels kind.",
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
			f3b61b2: {
				type: "link",
				label: "Link: “More about Thomas and The Heart…”",
				labelMax: 65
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
			f3b61b2: {
				label: "More about Thomas and The Heart Path",
				href: "about.html"
			}
		}
	},
	"home-stories": {
		label: "What couples say after.",
		description: "10 texts, 2 buttons or links",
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
			fd1ada8: {
				type: "text",
				label: "Text: “Jim and Cathy”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f645f90: {
				type: "text",
				label: "Text: “Antonia and Cliff”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f99cd3f: {
				type: "text",
				label: "Text: “Brandon and Megan”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			ff3f493: {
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
			fd1ada8: "Jim and Cathy",
			f645f90: "Antonia and Cliff",
			f99cd3f: "Brandon and Megan",
			ff3f493: {
				label: "Read and watch more couples",
				href: "testimonials.html"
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
			f8a77be: {
				type: "image",
				label: "Photo: A couple talking in their kitchen",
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
			f8a77be: {
				src: "/assets/photos/couple-breakfast.jpg",
				alt: "A couple talking in their kitchen"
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
			fb0479e: {
				type: "text",
				label: "Paragraph: “Twelve sessions, 480 minutes,…”",
				max: 221,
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
			fb0479e: "Twelve sessions, 480 minutes, built on Partners for Life, Thomas’s original program. For couples ready for deeper, lasting change.",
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
			f2a99bc: {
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
			f2a99bc: {
				label: "Take the free questionnaire",
				href: "quiz.html"
			},
			f478ebc: "Stuck in the same disagreement",
			fb85418: "Close, but running on autopilot",
			f2e03be: "Ready to start something new together"
		}
	},
	"home-books": {
		label: "Books by Thomas Kuster",
		description: "6 texts, 1 button or link, 4 photos",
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
			f4eb9bd: {
				type: "link",
				label: "Link: “See all books”",
				labelMax: 40
			},
			f235090: {
				type: "image",
				label: "Photo: Love Sparks by Thomas Kuster",
				decorative: !1
			},
			f90cdb5: {
				type: "text",
				label: "Text: “Love Sparks: Igniting…”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f6a5ae9: {
				type: "image",
				label: "Photo: The 7 Habits of a Breathtaking…",
				decorative: !1
			},
			f8b7708: {
				type: "text",
				label: "Text: “The 7 Habits of a Breathtaking…”",
				max: 74,
				multiline: !1,
				direct: !1
			},
			f5f07f5: {
				type: "image",
				label: "Photo: The 7 Stages of Love Training…",
				decorative: !1
			},
			f7f8df8: {
				type: "text",
				label: "Text: “The Seven Stages of Love”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f95e500: {
				type: "image",
				label: "Photo: Relationship Refresh by Thomas…",
				decorative: !1
			},
			fe05ab8: {
				type: "text",
				label: "Text: “Relationship Refresh”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f2f04f1: {
				type: "richtext",
				label: "Paragraph: “Looking for a night out that…”",
				max: 300
			}
		},
		defaults: {
			f9349b2: "Books by Thomas Kuster",
			f4eb9bd: {
				label: "See all books",
				href: "books.html"
			},
			f235090: {
				src: "/assets/cover-lovesparks.jpg",
				alt: "Love Sparks by Thomas Kuster"
			},
			f90cdb5: "Love Sparks: Igniting Relationships",
			f6a5ae9: {
				src: "/assets/cover-ebook.jpg",
				alt: "The 7 Habits of a Breathtaking Relationship"
			},
			f8b7708: "The 7 Habits of a Breathtaking Relationship",
			f5f07f5: {
				src: "/assets/cover-blue.jpg",
				alt: "The 7 Stages of Love Training Program"
			},
			f7f8df8: "The Seven Stages of Love",
			f95e500: {
				src: "/assets/cover-rr.jpg",
				alt: "Relationship Refresh by Thomas Kuster"
			},
			fe05ab8: "Relationship Refresh",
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
			f7bd30f: {
				type: "text",
				label: "Paragraph: “For couples who love each other…”",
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
			f7bd30f: "For couples who love each other that still end up feeling stuck. Honest, kind and practical, with clear pricing below.",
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
			}
		},
		defaults: {
			f114d8a: "How it works.",
			f758639: "A free conversation",
			f3f4826: "You tell Thomas what is happening and what you would like to change. He tells you honestly what he sees, and you both decide whether it feels like the right fit.",
			fb6c45d: "Choose a package",
			f7ebbf6: "Pick the one that suits where you are, or talk it over with Thomas first. The prices are below, and there are no surprises.",
			f1dee4c: "Sessions at your pace",
			fd3e56c: "Sessions are used in 15-minute pieces, and minutes never expire, so you spend them the way your relationship needs. Meet by Zoom or FaceTime, or in person in San Francisco."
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
			fb0479e: {
				type: "text",
				label: "Paragraph: “Twelve sessions, 480 minutes,…”",
				max: 221,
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
			fb0479e: "Twelve sessions, 480 minutes, built on Partners for Life, Thomas’s original program. For couples ready for deeper, lasting change.",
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
		description: "10 texts",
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
			f96966e: {
				type: "text",
				label: "Paragraph: “Thomas’s work is built on The…”",
				max: 364,
				multiline: !0,
				direct: !1
			},
			f6f1001: {
				type: "text",
				label: "List item: “H.I.G.H.”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f3c9d1b: {
				type: "text",
				label: "List item: “Coming Down”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fbbeca8: {
				type: "text",
				label: "List item: “Reality or Choice”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fa95729: {
				type: "text",
				label: "List item: “The Brain Dance”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fe2fe19: {
				type: "text",
				label: "List item: “Co-Creating”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f7ee1c9: {
				type: "text",
				label: "List item: “The Itch”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f03f5b2: {
				type: "text",
				label: "List item: “The Awakening”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f967420: {
				type: "richtext",
				label: "Paragraph: “Thomas has coached couples…”",
				max: 300
			}
		},
		defaults: {
			f489220: "A map for what is happening between you.",
			f96966e: "Thomas’s work is built on The Seven Stages of Love, a method for the patterns, issues and behaviors that get in the way of being happy and keeping your peace of mind. Seeing where you are is often the first relief.",
			f6f1001: "H.I.G.H.",
			f3c9d1b: "Coming Down",
			fbbeca8: "Reality or Choice",
			fa95729: "The Brain Dance",
			fe2fe19: "Co-Creating",
			f7ee1c9: "The Itch",
			f03f5b2: "The Awakening",
			f967420: "Thomas has coached couples since 1995. <a href=\"about.html\">More about Thomas</a>"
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
			f93877f: {
				type: "text",
				label: "Answer: “No. Thomas is a coach, not a…”",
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
			f93877f: "No. Thomas is a coach, not a therapist. He will not diagnose you, label you or take a side, and coaching is not a substitute for mental health care. If you are in an unsafe situation, please call the National Domestic Violence Hotline at 1-800-799-7233.",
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
			fc5105c: {
				type: "text",
				label: "Paragraph: “Half of Thomas’s clients come…”",
				max: 323,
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
			f3e59b7: {
				type: "image",
				label: "Photo 1",
				decorative: !0
			}
		},
		defaults: {
			ffeb7f3: "Coaching for individuals",
			f7d1442: "You do not need a partner in the room to <em>change your relationships.</em>",
			fc5105c: "Half of Thomas’s clients come on their own. Maybe your partner is not ready, maybe something has ended, maybe life has simply changed. You are welcome here, and there is a real reason to be.",
			ff3cac3: {
				label: "Schedule a complimentary session",
				href: "https://thestagesoflove.as.me/?appointmentType=18096655"
			},
			ff50d7d: {
				label: "Who this is for",
				href: "#who"
			},
			f575ab7: "The first conversation is free. No pressure, no obligation. Thomas replies within 24 hours.",
			f3e59b7: {
				src: "/assets/photos/couple-window-coffee.jpg",
				alt: ""
			}
		}
	},
	"individuals-a-minute-and-a-half-with-thoma": {
		label: "A minute and a half with Thomas.",
		description: "3 texts, 1 button or link",
		maxCopies: 1,
		required: !1,
		fields: {
			f4e8f7b: {
				type: "text",
				label: "Text: “Here on your own?”",
				max: 60,
				multiline: !1,
				direct: !1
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
			f4e8f7b: "Here on your own?",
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
			f8c502a: {
				type: "image",
				label: "Photo 1",
				decorative: !0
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
			f8c502a: {
				src: "/assets/photos/holding-hands-lake.jpg",
				alt: ""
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
			fed4d32: {
				type: "image",
				label: "Photo 1",
				decorative: !0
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
			fb41460: {
				type: "text",
				label: "Answer: “No. Thomas is a coach, not a…”",
				max: 400,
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
			fed4d32: {
				src: "/assets/photos/couple-beach-sunset.jpg",
				alt: ""
			},
			f5d09ae: "Good questions.",
			f9aa909: "Is this therapy?",
			fb41460: "No. Thomas is a coach, not a therapist. He will not diagnose you or label you, and coaching is not a substitute for mental health care. If you are in an unsafe situation, please call the National Domestic Violence Hotline at 1-800-799-7233.",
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
		description: "5 texts, 4 photos",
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
			f235090: {
				type: "image",
				label: "Photo: Love Sparks by Thomas Kuster",
				decorative: !1
			},
			f90cdb5: {
				type: "text",
				label: "Text: “Love Sparks: Igniting…”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f6a5ae9: {
				type: "image",
				label: "Photo: The 7 Habits of a Breathtaking…",
				decorative: !1
			},
			f8b7708: {
				type: "text",
				label: "Text: “The 7 Habits of a Breathtaking…”",
				max: 74,
				multiline: !1,
				direct: !1
			},
			f5f07f5: {
				type: "image",
				label: "Photo: The Seven Stages of Love",
				decorative: !1
			},
			f7f8df8: {
				type: "text",
				label: "Text: “The Seven Stages of Love”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f95e500: {
				type: "image",
				label: "Photo: Relationship Refresh by Thomas…",
				decorative: !1
			},
			fe05ab8: {
				type: "text",
				label: "Text: “Relationship Refresh”",
				max: 60,
				multiline: !1,
				direct: !1
			}
		},
		defaults: {
			f9349b2: "Books by Thomas Kuster",
			f235090: {
				src: "/assets/cover-lovesparks.jpg",
				alt: "Love Sparks by Thomas Kuster"
			},
			f90cdb5: "Love Sparks: Igniting Relationships",
			f6a5ae9: {
				src: "/assets/cover-ebook.jpg",
				alt: "The 7 Habits of a Breathtaking Relationship"
			},
			f8b7708: "The 7 Habits of a Breathtaking Relationship",
			f5f07f5: {
				src: "/assets/cover-blue.jpg",
				alt: "The Seven Stages of Love"
			},
			f7f8df8: "The Seven Stages of Love",
			f95e500: {
				src: "/assets/cover-rr.jpg",
				alt: "Relationship Refresh by Thomas Kuster"
			},
			fe05ab8: "Relationship Refresh"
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
			f4dfbcc: {
				type: "image",
				label: "Photo: A smiling older couple outdoors",
				decorative: !1
			}
		},
		defaults: {
			fca685c: "What couples say <em>after.</em>",
			f9aaaa6: "Real words from people who sat where you might be sitting now. Thomas asked for first names only, so that is all you will see.",
			fe44e54: "Everyone",
			f0e5d34: "Couples",
			f869606: "On their own",
			f4dfbcc: {
				src: "/assets/photos/older-couple-outdoors.jpg",
				alt: "A smiling older couple outdoors"
			}
		}
	},
	"testimonials-in-their-own-voices": {
		label: "In their own voices.",
		description: "20 texts, 1 button or link",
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
			f7b7ff9: {
				type: "text",
				label: "Text: “Blanca and Greg”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fd1ada8: {
				type: "text",
				label: "Text: “Jim and Cathy”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f645f90: {
				type: "text",
				label: "Text: “Antonia and Cliff”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f99cd3f: {
				type: "text",
				label: "Text: “Brandon and Megan”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f60f1d6: {
				type: "text",
				label: "Text: “Rasha and Ed”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f896c0f: {
				type: "text",
				label: "Text: “Maria”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f15c7ff: {
				type: "text",
				label: "Text: “Cara”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			ffc6970: {
				type: "text",
				label: "Text: “Shawn”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f29f2a2: {
				type: "text",
				label: "Text: “Deb Sue”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f7d0bf9: {
				type: "text",
				label: "Text: “Robert”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fa07131: {
				type: "text",
				label: "Text: “Teri”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f19def5: {
				type: "text",
				label: "Text: “Mark”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f15e434: {
				type: "text",
				label: "Text: “Ariana”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			faea65e: {
				type: "text",
				label: "Text: “Tamie”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			faa078f: {
				type: "text",
				label: "Text: “Amelia”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f656648: {
				type: "text",
				label: "Text: “Jo Anne”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f176e0b: {
				type: "text",
				label: "Text: “Dagmar”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f50d822: {
				type: "text",
				label: "Text: “Kimberly”",
				max: 60,
				multiline: !1,
				direct: !1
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
			f7b7ff9: "Blanca and Greg",
			fd1ada8: "Jim and Cathy",
			f645f90: "Antonia and Cliff",
			f99cd3f: "Brandon and Megan",
			f60f1d6: "Rasha and Ed",
			f896c0f: "Maria",
			f15c7ff: "Cara",
			ffc6970: "Shawn",
			f29f2a2: "Deb Sue",
			f7d0bf9: "Robert",
			fa07131: "Teri",
			f19def5: "Mark",
			f15e434: "Ariana",
			faea65e: "Tamie",
			faa078f: "Amelia",
			f656648: "Jo Anne",
			f176e0b: "Dagmar",
			f50d822: "Kimberly",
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
			fe09586: {
				type: "text",
				label: "Paragraph: “Thirty years of coaching…”",
				max: 148,
				multiline: !0,
				direct: !1
			}
		},
		defaults: {
			f15aaee: "Books by <em>Thomas Kuster.</em>",
			fe09586: "Thirty years of coaching couples, written down so you can take it home. Start anywhere."
		}
	},
	"books-love-sparks-igniting-relations": {
		label: "Love Sparks: Igniting…",
		description: "11 texts, 3 buttons or links, 5 photos",
		maxCopies: 1,
		required: !1,
		fields: {
			f235090: {
				type: "image",
				label: "Photo: Love Sparks by Thomas Kuster",
				decorative: !1
			},
			f90cdb5: {
				type: "text",
				label: "Section heading: “Love Sparks: Igniting…”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fd3742f: {
				type: "text",
				label: "Paragraph: “A book by Thomas Kuster,…”",
				max: 77,
				multiline: !0,
				direct: !1
			},
			f5ff43d: {
				type: "link",
				label: "Button: “Find it on Amazon”",
				labelMax: 40
			},
			f6a5ae9: {
				type: "image",
				label: "Photo: The 7 Habits of a Breathtaking…",
				decorative: !1
			},
			f8b7708: {
				type: "text",
				label: "Section heading: “The 7 Habits of a Breathtaking…”",
				max: 74,
				multiline: !1,
				direct: !1
			},
			f0d2d7f: {
				type: "link",
				label: "Button: “Get it on Amazon”",
				labelMax: 40
			},
			f5f07f5: {
				type: "image",
				label: "Photo: The Seven Stages of Love by…",
				decorative: !1
			},
			f7f8df8: {
				type: "text",
				label: "Section heading: “The Seven Stages of Love”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fe24f1a: {
				type: "text",
				label: "Paragraph: “A method for patterns, issues…”",
				max: 187,
				multiline: !0,
				direct: !1
			},
			f084afd: {
				type: "text",
				label: "Paragraph: “Available as an ebook. Ask…”",
				max: 82,
				multiline: !0,
				direct: !1
			},
			f935668: {
				type: "image",
				label: "Photo: The Heart Path by Thomas Kuster",
				decorative: !1
			},
			f71a64a: {
				type: "text",
				label: "Section heading: “The Heart Path”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fbd9684: {
				type: "text",
				label: "Paragraph: “A book by Thomas Kuster.”",
				max: 60,
				multiline: !0,
				direct: !1
			},
			f95e500: {
				type: "image",
				label: "Photo: Relationship Refresh by Thomas…",
				decorative: !1
			},
			fe05ab8: {
				type: "text",
				label: "Section heading: “Relationship Refresh”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f0659f8: {
				type: "text",
				label: "Paragraph: “Achieve your deepest desire and…”",
				max: 106,
				multiline: !0,
				direct: !1
			},
			f79fe2d: {
				type: "text",
				label: "Paragraph: “Available on Amazon.”",
				max: 60,
				multiline: !0,
				direct: !1
			},
			f83b38a: {
				type: "link",
				label: "Button: “Find it on Amazon”",
				labelMax: 40
			}
		},
		defaults: {
			f235090: {
				src: "/assets/cover-lovesparks.jpg",
				alt: "Love Sparks by Thomas Kuster"
			},
			f90cdb5: "Love Sparks: Igniting Relationships",
			fd3742f: "A book by Thomas Kuster, available on Amazon.",
			f5ff43d: {
				label: "Find it on Amazon",
				href: "https://www.amazon.com/dp/B0GC7TD2PQ?tag=TKuster104-20"
			},
			f6a5ae9: {
				src: "/assets/cover-ebook.jpg",
				alt: "The 7 Habits of a Breathtaking Relationship by Thomas Kuster"
			},
			f8b7708: "The 7 Habits of a Breathtaking Relationship",
			f0d2d7f: {
				label: "Get it on Amazon",
				href: "https://www.amazon.com/7-Habits-Breathtaking-Relationship/dp/B097C4WD48?tag=TKuster104-20"
			},
			f5f07f5: {
				src: "/assets/cover-blue.jpg",
				alt: "The Seven Stages of Love by Thomas Kuster"
			},
			f7f8df8: "The Seven Stages of Love",
			fe24f1a: "A method for patterns, issues and behaviors that get in the way of being happy and keeping your peace of mind.",
			f084afd: "Available as an ebook. Ask Thomas for your copy.",
			f935668: {
				src: "/assets/cover-heartpath.jpg",
				alt: "The Heart Path by Thomas Kuster"
			},
			f71a64a: "The Heart Path",
			fbd9684: "A book by Thomas Kuster.",
			f95e500: {
				src: "/assets/cover-rr.jpg",
				alt: "Relationship Refresh by Thomas Kuster"
			},
			fe05ab8: "Relationship Refresh",
			f0659f8: "Achieve your deepest desire and experience true, lasting love.",
			f79fe2d: "Available on Amazon.",
			f83b38a: {
				label: "Find it on Amazon",
				href: "https://www.amazon.com/s?k=Relationship+Refresh+Thomas+Kuster&tag=TKuster104-20"
			}
		}
	},
	"books-books-thomas-recommends": {
		label: "Books Thomas recommends.",
		description: "32 texts",
		maxCopies: 1,
		required: !1,
		fields: {
			f23df92: {
				type: "richtext",
				label: "Section heading: “Books Thomas recommends.”",
				max: 300
			},
			f5e52c0: {
				type: "text",
				label: "Paragraph: “The writers who shaped his…”",
				max: 99,
				multiline: !0,
				direct: !1
			},
			feb6596: {
				type: "text",
				label: "Text: “Love Is Letting Go Of Fear”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fcf1587: {
				type: "text",
				label: "Text: “Dr. Gerald Jampolsky”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fc6a1ae: {
				type: "text",
				label: "Text: “Teach Only Love”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f4416ba: {
				type: "text",
				label: "Text: “Letting Go, the Pathway to…”",
				max: 62,
				multiline: !1,
				direct: !1
			},
			f260a97: {
				type: "text",
				label: "Text: “David Hawkins”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f9a6102: {
				type: "text",
				label: "Text: “The Untethered Soul”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f7f1e0a: {
				type: "text",
				label: "Text: “Michael Singer”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f006a2c: {
				type: "text",
				label: "Text: “Mindfulness”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f8f40b4: {
				type: "text",
				label: "Text: “The Surrender Experiment”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fc1c0aa: {
				type: "text",
				label: "Text: “The Eye of the I”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fac3daf: {
				type: "text",
				label: "Text: “Transcending the Levels of…”",
				max: 68,
				multiline: !1,
				direct: !1
			},
			f1c4d45: {
				type: "text",
				label: "Text: “Einstein’s Dreams”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fa92243: {
				type: "text",
				label: "Text: “Alan Lightman”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f396018: {
				type: "text",
				label: "Text: “Who’s Really Running Your Life”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f94cd94: {
				type: "text",
				label: "Text: “Peter K. Gerlach”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f4bf25e: {
				type: "text",
				label: "Text: “Reality Is a Buffet of Frequencies”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fc930df: {
				type: "text",
				label: "Text: “Kidest Om”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f98ca46: {
				type: "text",
				label: "Text: “Breaking the Habit of Being…”",
				max: 62,
				multiline: !1,
				direct: !1
			},
			fc16a2c: {
				type: "text",
				label: "Text: “Joe Dispenza”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fee44c6: {
				type: "text",
				label: "Text: “Leap Before You Look”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			ffb2785: {
				type: "text",
				label: "Text: “Arjuna Ardagh”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f3d8ab3: {
				type: "text",
				label: "Text: “The Biology of Desire”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f314ddd: {
				type: "text",
				label: "Text: “Marc Lewis, PhD”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f7127bc: {
				type: "text",
				label: "Text: “The Body Keeps the Score”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f6d8333: {
				type: "text",
				label: "Text: “Bessel van der Kolk, MD”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			ff3a31c: {
				type: "text",
				label: "Text: “Start with Why”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fa00659: {
				type: "text",
				label: "Text: “Simon Sinek”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f78ce3e: {
				type: "text",
				label: "Text: “Atomic Habits”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f040226: {
				type: "text",
				label: "Text: “James Clear”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f7aacb4: {
				type: "text",
				label: "Text: “Letting Go”",
				max: 60,
				multiline: !1,
				direct: !1
			}
		},
		defaults: {
			f23df92: "Books Thomas <em>recommends.</em>",
			f5e52c0: "The writers who shaped his work. Each one opens on Amazon.",
			feb6596: "Love Is Letting Go Of Fear",
			fcf1587: "Dr. Gerald Jampolsky",
			fc6a1ae: "Teach Only Love",
			f4416ba: "Letting Go, the Pathway to Surrender",
			f260a97: "David Hawkins",
			f9a6102: "The Untethered Soul",
			f7f1e0a: "Michael Singer",
			f006a2c: "Mindfulness",
			f8f40b4: "The Surrender Experiment",
			fc1c0aa: "The Eye of the I",
			fac3daf: "Transcending the Levels of Consciousness",
			f1c4d45: "Einstein’s Dreams",
			fa92243: "Alan Lightman",
			f396018: "Who’s Really Running Your Life",
			f94cd94: "Peter K. Gerlach",
			f4bf25e: "Reality Is a Buffet of Frequencies",
			fc930df: "Kidest Om",
			f98ca46: "Breaking the Habit of Being Yourself",
			fc16a2c: "Joe Dispenza",
			fee44c6: "Leap Before You Look",
			ffb2785: "Arjuna Ardagh",
			f3d8ab3: "The Biology of Desire",
			f314ddd: "Marc Lewis, PhD",
			f7127bc: "The Body Keeps the Score",
			f6d8333: "Bessel van der Kolk, MD",
			ff3a31c: "Start with Why",
			fa00659: "Simon Sinek",
			f78ce3e: "Atomic Habits",
			f040226: "James Clear",
			f7aacb4: "Letting Go"
		}
	},
	"books-a-book-is-a-good-start-a-conve": {
		label: "A book is a good start. A…",
		description: "2 texts, 1 button or link",
		maxCopies: 1,
		required: !1,
		fields: {
			f10792d: {
				type: "text",
				label: "Section heading: “A book is a good start. A…”",
				max: 84,
				multiline: !1,
				direct: !1
			},
			f6c8911: {
				type: "text",
				label: "Paragraph: “If you would like company with…”",
				max: 194,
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
			f10792d: "A book is a good start. A conversation is better.",
			f6c8911: "If you would like company with what you read, Thomas offers a free first conversation. No pressure, no obligation.",
			ff3cac3: {
				label: "Schedule a complimentary session",
				href: "https://thestagesoflove.as.me/?appointmentType=18096655"
			}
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
		description: "19 texts, 17 buttons or links",
		maxCopies: 1,
		required: !1,
		fields: {
			f7d1507: {
				type: "text",
				label: "Section heading: “Trust”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fc2709a: {
				type: "text",
				label: "Button: “Watch”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fb650b2: {
				type: "link",
				label: "Link: “Worksheet (PDF)”",
				labelMax: 40
			},
			f96efdf: {
				type: "text",
				label: "Button: “Copy link”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f6f734c: {
				type: "text",
				label: "Section heading: “Conscious Commitment”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f707bcc: {
				type: "link",
				label: "Link: “Worksheet (PDF)”",
				labelMax: 40
			},
			fa2bed6: {
				type: "text",
				label: "Section heading: “Bad Relationship Habits”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f18e885: {
				type: "link",
				label: "Link: “Worksheet (PDF)”",
				labelMax: 40
			},
			f1a6152: {
				type: "text",
				label: "Section heading: “Underneath Our Stories”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f85165d: {
				type: "link",
				label: "Link: “Worksheet (PDF)”",
				labelMax: 40
			},
			fc89211: {
				type: "text",
				label: "Section heading: “The Resentful Yes”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f28c39f: {
				type: "link",
				label: "Link: “Worksheet (PDF)”",
				labelMax: 40
			},
			f01d7e5: {
				type: "text",
				label: "Section heading: “The Power Pause”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f5fc7b2: {
				type: "link",
				label: "Link: “Worksheet (PDF)”",
				labelMax: 40
			},
			fb3ffb4: {
				type: "text",
				label: "Section heading: “Protecting The Us”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f060c65: {
				type: "link",
				label: "Link: “Worksheet (PDF)”",
				labelMax: 40
			},
			f1ef4a2: {
				type: "text",
				label: "Section heading: “True Love”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			ffb242c: {
				type: "text",
				label: "Section heading: “The Language of Love”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fe30ff9: {
				type: "link",
				label: "Link: “Participant workbook (PDF)”",
				labelMax: 47
			},
			ff14b01: {
				type: "text",
				label: "Section heading: “The Feeling Habit”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fd39ba9: {
				type: "link",
				label: "Link: “Worksheet (PDF)”",
				labelMax: 40
			},
			f170e29: {
				type: "link",
				label: "Link: “Chapter 6 worksheet (PDF)”",
				labelMax: 45
			},
			f223da4: {
				type: "text",
				label: "Section heading: “Ask For What You Want”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fda78e0: {
				type: "link",
				label: "Link: “Worksheet (PDF)”",
				labelMax: 40
			},
			f91e2ea: {
				type: "text",
				label: "Section heading: “Why”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f50420f: {
				type: "link",
				label: "Link: “Worksheet (PDF)”",
				labelMax: 40
			},
			f5ff45c: {
				type: "text",
				label: "Section heading: “What We Step Over”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fc04594: {
				type: "link",
				label: "Link: “Worksheet (PDF)”",
				labelMax: 40
			},
			f24e6ac: {
				type: "text",
				label: "Section heading: “The Do-over Game”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f159857: {
				type: "link",
				label: "Link: “Worksheet (PDF)”",
				labelMax: 40
			},
			ff26af0: {
				type: "text",
				label: "Section heading: “Your Deepest Desire”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f921e9a: {
				type: "link",
				label: "Link: “Worksheet (PDF)”",
				labelMax: 40
			},
			f3959bb: {
				type: "text",
				label: "Section heading: “The Mirror”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fa188e1: {
				type: "link",
				label: "Link: “Worksheet (PDF)”",
				labelMax: 40
			},
			f4bd8a3: {
				type: "text",
				label: "Section heading: “Why They No Longer Tell You”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fdfd6bb: {
				type: "link",
				label: "Link: “Worksheet (PDF)”",
				labelMax: 40
			}
		},
		defaults: {
			f7d1507: "Trust",
			fc2709a: "Watch",
			fb650b2: {
				label: "Worksheet (PDF)",
				href: "files/webinars/trust.pdf"
			},
			f96efdf: "Copy link",
			f6f734c: "Conscious Commitment",
			f707bcc: {
				label: "Worksheet (PDF)",
				href: "files/webinars/conscious-commitment.pdf"
			},
			fa2bed6: "Bad Relationship Habits",
			f18e885: {
				label: "Worksheet (PDF)",
				href: "files/webinars/bad-relationship-habits.pdf"
			},
			f1a6152: "Underneath Our Stories",
			f85165d: {
				label: "Worksheet (PDF)",
				href: "files/webinars/underneath-our-stories.pdf"
			},
			fc89211: "The Resentful Yes",
			f28c39f: {
				label: "Worksheet (PDF)",
				href: "files/webinars/the-resentful-yes.pdf"
			},
			f01d7e5: "The Power Pause",
			f5fc7b2: {
				label: "Worksheet (PDF)",
				href: "files/webinars/the-power-pause.pdf"
			},
			fb3ffb4: "Protecting The Us",
			f060c65: {
				label: "Worksheet (PDF)",
				href: "files/webinars/protecting-the-us.pdf"
			},
			f1ef4a2: "True Love",
			ffb242c: "The Language of Love",
			fe30ff9: {
				label: "Participant workbook (PDF)",
				href: "files/webinars/the-language-of-love.pdf"
			},
			ff14b01: "The Feeling Habit",
			fd39ba9: {
				label: "Worksheet (PDF)",
				href: "files/webinars/the-feeling-habit-a.pdf"
			},
			f170e29: {
				label: "Chapter 6 worksheet (PDF)",
				href: "files/webinars/the-feeling-habit-b.pdf"
			},
			f223da4: "Ask For What You Want",
			fda78e0: {
				label: "Worksheet (PDF)",
				href: "files/webinars/ask-for-what-you-want.pdf"
			},
			f91e2ea: "Why",
			f50420f: {
				label: "Worksheet (PDF)",
				href: "files/webinars/why.pdf"
			},
			f5ff45c: "What We Step Over",
			fc04594: {
				label: "Worksheet (PDF)",
				href: "files/webinars/what-we-step-over.pdf"
			},
			f24e6ac: "The Do-over Game",
			f159857: {
				label: "Worksheet (PDF)",
				href: "files/webinars/do-over-game.pdf"
			},
			ff26af0: "Your Deepest Desire",
			f921e9a: {
				label: "Worksheet (PDF)",
				href: "files/webinars/your-deepest-desire.pdf"
			},
			f3959bb: "The Mirror",
			fa188e1: {
				label: "Worksheet (PDF)",
				href: "files/webinars/the-mirror.pdf"
			},
			f4bd8a3: "Why They No Longer Tell You",
			fdfd6bb: {
				label: "Worksheet (PDF)",
				href: "files/webinars/why-they-no-longer-tell-you.pdf"
			}
		}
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
	"emotional-resolution-when-a-feeling-keeps-running-t": {
		label: "Top banner",
		description: "3 texts, 2 buttons or links, 1 photo",
		maxCopies: 1,
		required: !1,
		fields: {
			ffa472f: {
				type: "richtext",
				label: "Main heading: “When a feeling keeps running…”",
				max: 300
			},
			f276777: {
				type: "text",
				label: "Paragraph: “Emotional Resolution (EmRes®)…”",
				max: 395,
				multiline: !0,
				direct: !1
			},
			ff3cac3: {
				type: "link",
				label: "Button: “Schedule a complimentary session”",
				labelMax: 58
			},
			fd7b161: {
				type: "link",
				label: "Link: “See the price”",
				labelMax: 40
			},
			f575ab7: {
				type: "text",
				label: "Paragraph: “The first conversation is free.…”",
				max: 155,
				multiline: !0,
				direct: !1
			},
			fed4d32: {
				type: "image",
				label: "Photo: A couple walking hand in hand…",
				decorative: !1
			}
		},
		defaults: {
			ffa472f: "When a feeling keeps <em>running the show.</em>",
			f276777: "Emotional Resolution (EmRes®) is a somatic, body-based practice. In a short, quiet session it deals directly with anxiety, grief, anger and some forms of depression, so you can have more peace and more love in your life, more often.",
			ff3cac3: {
				label: "Schedule a complimentary session",
				href: "https://thestagesoflove.as.me/?appointmentType=18096655"
			},
			fd7b161: {
				label: "See the price",
				href: "#price"
			},
			f575ab7: "The first conversation is free. No pressure, no obligation. Thomas replies within 24 hours.",
			fed4d32: {
				src: "/assets/photos/couple-beach-sunset.jpg",
				alt: "A couple walking hand in hand on a beach at sunset"
			}
		}
	},
	"emotional-resolution-your-days-are-probably-just-fi": {
		label: "Your days are probably “just…",
		description: "5 texts, 1 photo",
		maxCopies: 1,
		required: !1,
		fields: {
			ff0a08b: {
				type: "text",
				label: "Section heading: “Your days are probably “just…”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f9b96da: {
				type: "richtext",
				label: "List item: “Peace and happiness feel like…”",
				max: 300
			},
			f92224c: {
				type: "richtext",
				label: "List item: “The same trigger gets the same…”",
				max: 300
			},
			fc61dd0: {
				type: "richtext",
				label: "List item: “Something keeps the two of you…”",
				max: 300
			},
			f45087c: {
				type: "text",
				label: "Paragraph: “What if someday could become…”",
				max: 133,
				multiline: !0,
				direct: !1
			},
			f58c063: {
				type: "image",
				label: "Photo: A couple sitting close together…",
				decorative: !1
			}
		},
		defaults: {
			ff0a08b: "Your days are probably “just fine.”",
			f9b96da: "<strong>Peace and happiness feel like someday.</strong> Feeling great gets put on hold until the right conditions are met.",
			f92224c: "<strong>The same trigger gets the same reaction.</strong> You know it is out of proportion, and it still takes over.",
			fc61dd0: "<strong>Something keeps the two of you stuck.</strong> A feeling gets in the way of closeness, whether it is worry, grief, anger or avoidance.",
			f45087c: "What if someday could become right now? That is the shift this work points to.",
			f58c063: {
				src: "/assets/photos/couple-bench.jpg",
				alt: "A couple sitting close together on a bench"
			}
		}
	},
	"emotional-resolution-what-a-session-is-like": {
		label: "What a session is like.",
		description: "7 texts",
		maxCopies: 1,
		required: !1,
		fields: {
			fd0d1ec: {
				type: "text",
				label: "Section heading: “What a session is like.”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fe3d89c: {
				type: "text",
				label: "Sub-heading: “You choose one thing”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f17abdd: {
				type: "text",
				label: "Paragraph: “You and Thomas pick one…”",
				max: 235,
				multiline: !0,
				direct: !1
			},
			fd4f0b9: {
				type: "text",
				label: "Sub-heading: “A quiet, simple session”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f7bc05f: {
				type: "text",
				label: "Paragraph: “You sit comfortably and stay…”",
				max: 296,
				multiline: !0,
				direct: !1
			},
			f7c606a: {
				type: "text",
				label: "Sub-heading: “A follow-up”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f11bac3: {
				type: "text",
				label: "Paragraph: “After some time has passed, you…”",
				max: 169,
				multiline: !0,
				direct: !1
			}
		},
		defaults: {
			fd0d1ec: "What a session is like.",
			fe3d89c: "You choose one thing",
			f17abdd: "You and Thomas pick one specific reaction you would like to change. You do not have to share private details or go back over your history.",
			fd4f0b9: "A quiet, simple session",
			f7bc05f: "You sit comfortably and stay fully awake. It feels like a casual conversation, with no physical contact. A typical session runs 15 to 45 minutes, by Zoom, phone or in person.",
			f7c606a: "A follow-up",
			f11bac3: "After some time has passed, you check in to see how the reaction is now. The follow-up is included."
		}
	},
	"emotional-resolution-k-band": {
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
			fbe9c75: {
				type: "text",
				label: "Quote: “You are not at the effect of…”",
				max: 118,
				multiline: !1,
				direct: !1
			}
		},
		defaults: {
			f8c502a: {
				src: "/assets/photos/holding-hands-lake.jpg",
				alt: "Two people holding hands beside a lake"
			},
			fbe9c75: "You are not at the effect of your emotions, however strong they feel."
		}
	},
	"emotional-resolution-price": {
		label: "One session, one price.",
		description: "5 texts, 1 button or link",
		maxCopies: 1,
		required: !1,
		fields: {
			f7ca84d: {
				type: "text",
				label: "Section heading: “One session, one price.”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f24b55b: {
				type: "text",
				label: "Paragraph: “Start with a complimentary…”",
				max: 128,
				multiline: !0,
				direct: !1
			},
			f428bf0: {
				type: "text",
				label: "Sub-heading: “Emotional Resolution session”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fdc4e25: {
				type: "text",
				label: "Paragraph: “One EmRes® session, plus a…”",
				max: 182,
				multiline: !0,
				direct: !1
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
			f7ca84d: "One session, one price.",
			f24b55b: "Start with a complimentary conversation to see whether it is right for you.",
			f428bf0: "Emotional Resolution session",
			fdc4e25: "One EmRes® session, plus a follow-up appointment. For individuals or partners, by Zoom, phone or in person.",
			fc63574: "$325",
			f794de9: {
				label: "Talk it over with Thomas first",
				href: "https://thestagesoflove.as.me/?appointmentType=18096655"
			}
		}
	},
	"emotional-resolution-how-it-works": {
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
			f210d94: {
				type: "richtext",
				label: "Paragraph: “At the base of Emotional…”",
				max: 555
			},
			f3657e7: {
				type: "text",
				label: "Paragraph: “EmRes® connects you to the…”",
				max: 400,
				multiline: !0,
				direct: !1
			},
			fe8c524: {
				type: "text",
				label: "Paragraph: “It is grounded in the findings…”",
				max: 435,
				multiline: !0,
				direct: !1
			},
			f80f8f0: {
				type: "text",
				label: "Sub-heading: “What it deals with”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f2b915e: {
				type: "text",
				label: "Paragraph: “Phobias, inhibitions, loss,…”",
				max: 400,
				multiline: !0,
				direct: !1
			},
			fcc735b: {
				type: "richtext",
				label: "Paragraph: “Thomas uses EmRes® alongside…”",
				max: 300
			}
		},
		defaults: {
			f114d8a: "How it works.",
			f210d94: "At the base of Emotional Resolution (EmRes®) is a precise process called <strong>viscero-somatic quieting</strong>. Our body keeps somatic traces of all our experiences, especially the ones that seem traumatic. When something reminds the body of a past event, that memory is reactivated and creates the base of a disruptive emotional response.",
			f3657e7: "EmRes® connects you to the origin of a difficult emotion through your physical sensations and quiets the unwanted response. This simple, rarely used capacity is innate to every human being, and the method is a natural, safe and durable process.",
			fe8c524: "It is grounded in the findings of neuroscience researchers and authors such as Lisa Feldman Barrett, Bruce McEwen, Joseph LeDoux and Peter Levine. The Emotional Health Institute was founded by a group of international professionals who study how the body can naturally resolve disruptive emotional patterns, and Thomas is certified in the practice.",
			f80f8f0: "What it deals with",
			f2b915e: "Phobias, inhibitions, loss, anxiety, grief, anger, depression, stress and avoidance. Anything that makes you or the two of you feel stuck, aggressive, annoyed, frustrated or unhappy can be brought to a session. You are not at the effect of your emotions, regardless of their intensity.",
			fcc735b: "Thomas uses EmRes® alongside his couples coaching. <a href=\"couples.html\">See couples coaching</a>"
		}
	},
	"emotional-resolution-in-their-own-voices": {
		label: "In their own voices.",
		description: "9 texts",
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
			f19def5: {
				type: "text",
				label: "Text: “Mark”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f15e434: {
				type: "text",
				label: "Text: “Ariana”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f896c0f: {
				type: "text",
				label: "Text: “Maria”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			faea65e: {
				type: "text",
				label: "Text: “Tamie”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			faa078f: {
				type: "text",
				label: "Text: “Amelia”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f656648: {
				type: "text",
				label: "Text: “Jo Anne”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f176e0b: {
				type: "text",
				label: "Text: “Dagmar”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f50d822: {
				type: "text",
				label: "Text: “Kimberly”",
				max: 60,
				multiline: !1,
				direct: !1
			}
		},
		defaults: {
			f7c108b: "In their own voices.",
			f19def5: "Mark",
			f15e434: "Ariana",
			f896c0f: "Maria",
			faea65e: "Tamie",
			faa078f: "Amelia",
			f656648: "Jo Anne",
			f176e0b: "Dagmar",
			f50d822: "Kimberly"
		}
	},
	"emotional-resolution-good-questions": {
		label: "Good questions.",
		description: "13 texts, 1 photo",
		maxCopies: 1,
		required: !1,
		fields: {
			f4dfbcc: {
				type: "image",
				label: "Photo: An older couple smiling…",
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
			f08497b: {
				type: "text",
				label: "Answer: “No. Thomas is a coach, not a…”",
				max: 340,
				multiline: !0,
				direct: !1
			},
			f6935cf: {
				type: "text",
				label: "Question: “Does it work on strong or…”",
				max: 84,
				multiline: !1,
				direct: !1
			},
			f7226ac: {
				type: "text",
				label: "Answer: “To the brain and body, all…”",
				max: 368,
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
			fdb6fd6: {
				type: "text",
				label: "Answer: “Once your natural capacity to…”",
				max: 395,
				multiline: !0,
				direct: !1
			},
			ff7442e: {
				type: "text",
				label: "Question: “How many sessions will I need?”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			f52ae01: {
				type: "text",
				label: "Answer: “One session resolves the…”",
				max: 440,
				multiline: !0,
				direct: !1
			},
			fb456dc: {
				type: "text",
				label: "Question: “Do I have to talk about my past?”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			fd11049: {
				type: "text",
				label: "Answer: “No. You do not need to share…”",
				max: 160,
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
			f998ec0: {
				type: "text",
				label: "Answer: “By Zoom or phone, or in person…”",
				max: 82,
				multiline: !0,
				direct: !1
			}
		},
		defaults: {
			f4dfbcc: {
				src: "/assets/photos/older-couple-outdoors.jpg",
				alt: "An older couple smiling together outdoors"
			},
			f5d09ae: "Good questions.",
			f9aa909: "Is this therapy?",
			f08497b: "No. Thomas is a coach, not a therapist. EmRes® is not a diagnosis or treatment, and it is not a substitute for mental health care. If you are struggling, please also talk with a licensed professional.",
			f6935cf: "Does it work on strong or long-standing feelings?",
			f7226ac: "To the brain and body, all emotions are equal and can be quickly resolved. The emotional pattern may have been there for years or decades, and the stressful emotion tied to a specific situation can still be resolved.",
			f9888de: "How long do the results last?",
			fdb6fd6: "Once your natural capacity to resolve the stress is reached in the session, the emotional reaction to that specific trigger does not return. That is the design of the body and mind. A follow-up appointment makes sure it has settled.",
			ff7442e: "How many sessions will I need?",
			f52ae01: "One session resolves the reaction to one specific trigger, and a follow-up checks that it is fully resolved. Anxiety, depression or anger often touch several parts of life, so it is unrealistic to expect one session to resolve all of it. You choose the area you most want to change, and people often report improvement in other areas too. Results vary.",
			fb456dc: "Do I have to talk about my past?",
			fd11049: "No. You do not need to share private details or personal history. It is a simple conversation.",
			f69a524: "Where do we meet?",
			f998ec0: "By Zoom or phone, or in person in San Francisco."
		}
	},
	"emotional-resolution-start-with-a-conversation": {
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
	"datenight-date-night-without-the-hard-wo": {
		label: "Top banner",
		description: "6 texts, 2 buttons or links, 1 photo",
		maxCopies: 1,
		required: !1,
		fields: {
			f09592a: {
				type: "richtext",
				label: "Main heading: “Date night, without the hard work.”",
				max: 300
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
			fd57c77: {
				type: "link",
				label: "Button: “Ask Thomas how to get it”",
				labelMax: 44
			},
			fff3b7c: {
				type: "link",
				label: "Link: “See how it works”",
				labelMax: 40
			},
			fa55bde: {
				type: "text",
				label: "Paragraph: “Online ordering is coming to…”",
				max: 148,
				multiline: !0,
				direct: !1
			},
			f4671f6: {
				type: "image",
				label: "Photo: Four Date Night Project cards:…",
				decorative: !1
			}
		},
		defaults: {
			f09592a: "Date night, without <em>the hard work.</em>",
			fb760a9: "The Date Night Project is a simple game of four decks of cards. Choose one from each a few days ahead, add a dash of your own creative twists, and you are ready. Date night was never so easy.",
			ff66ba0: "$75",
			ff259b0: "$99",
			f219d67: "plus a flat $9.95 shipping anywhere in the United States",
			fd57c77: {
				label: "Ask Thomas how to get it",
				href: "contact.html"
			},
			fff3b7c: {
				label: "See how it works",
				href: "#how"
			},
			fa55bde: "Online ordering is coming to this site. For now, Thomas will take care of you directly.",
			f4671f6: {
				src: "/assets/photos/date-night-cards.jpg",
				alt: "Four Date Night Project cards: a date, a creativity card, a conversation starter and a Love Byte"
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
			fed4d32: {
				type: "image",
				label: "Photo: A couple walking hand in hand…",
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
			fed4d32: {
				src: "/assets/photos/couple-beach-sunset.jpg",
				alt: "A couple walking hand in hand on a beach at sunset"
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
			f2fbb58: {
				type: "image",
				label: "Photo: A couple laughing together in…",
				decorative: !1
			}
		},
		defaults: {
			f43ea38: "Date night is an investment in the two of you.",
			f8663e5: "Intentional sharing and meaningful time together are important to the health of a relationship and should not be neglected. When a couple makes the effort to spend time together and keep developing their relationship, no matter what is going on, they are more likely to grow closer rather than apart.",
			ffb6667: "Couples who have couple time every week are 3.5 times more likely to report being “very happy” in their relationships than those who don’t.",
			f2fbb58: {
				src: "/assets/photos/couple-kitchen-table.jpg",
				alt: "A couple laughing together in their kitchen"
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
		description: "4 texts, 1 button or link",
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
			f6c0eb8: {
				type: "link",
				label: "Link: “Ask Thomas about Love Bytes”",
				labelMax: 49
			}
		},
		defaults: {
			f21a9dc: "Want something smaller to start?",
			f3fda24: "Fifty-two cards that inspire simple but effective actions that help a couple feel closer and more intimate, with instructions for different ways to use them. Draw a card and take the action. Add a little creativity and it becomes a date night.",
			f809115: "Love Bytes, Deck One.",
			f482c77: "$35",
			f6c0eb8: {
				label: "Ask Thomas about Love Bytes",
				href: "contact.html"
			}
		}
	},
	"datenight-ready-to-make-date-night-easy": {
		label: "Ready to make date night easy?",
		description: "3 texts, 1 button or link",
		maxCopies: 1,
		required: !1,
		fields: {
			f45693f: {
				type: "text",
				label: "Section heading: “Ready to make date night easy?”",
				max: 60,
				multiline: !1,
				direct: !1
			},
			ffc39c7: {
				type: "text",
				label: "Paragraph: “Ask Thomas how to get The Date…”",
				max: 176,
				multiline: !0,
				direct: !1
			},
			fd57c77: {
				type: "link",
				label: "Button: “Ask Thomas how to get it”",
				labelMax: 44
			},
			f41b7a4: {
				type: "richtext",
				label: "Paragraph: “Or call 916-459-5704, or write…”",
				max: 300
			}
		},
		defaults: {
			f45693f: "Ready to make date night easy?",
			ffc39c7: "Ask Thomas how to get The Date Night Project, or talk with him about what your relationship needs most.",
			fd57c77: {
				label: "Ask Thomas how to get it",
				href: "contact.html"
			},
			f41b7a4: "Or call 916-459-5704, or write <a href=\"mailto:TheStagesofLove@gmail.com\">TheStagesofLove@gmail.com</a>."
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
			f8c502a: {
				type: "image",
				label: "Photo: Two people holding hands beside…",
				decorative: !1
			}
		},
		defaults: {
			f0befbe: "Let’s start with a <em>conversation.</em>",
			fe50fe5: "The first conversation with Thomas is free. You talk about what is happening, what you would like to change, and whether working together feels like the right fit. No pressure, no obligation.",
			f8c502a: {
				src: "/assets/photos/holding-hands-lake.jpg",
				alt: "Two people holding hands beside a lake"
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
			fe4b53d: {
				type: "text",
				label: "Answer: “No. Thomas is a coach, not a…”",
				max: 223,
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
			fe4b53d: "No. Thomas is a coach, not a therapist. He does not diagnose or label you, and coaching is not a substitute for mental health care.",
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
			f86f8f3: {
				type: "link",
				label: "Link: “Home”",
				labelMax: 40
			},
			f1c0350: {
				type: "link",
				label: "Link: “Couples Coaching”",
				labelMax: 40
			},
			f9a795e: {
				type: "link",
				label: "Link: “About Thomas”",
				labelMax: 40
			},
			f6d0e36: {
				type: "link",
				label: "Link: “Testimonials”",
				labelMax: 40
			},
			f050264: {
				type: "link",
				label: "Link: “Resources”",
				labelMax: 40
			},
			fb26ba0: {
				type: "link",
				label: "Link: “Books”",
				labelMax: 40
			},
			fac2fe7: {
				type: "link",
				label: "Link: “Webinars”",
				labelMax: 40
			},
			f5a95ed: {
				type: "link",
				label: "Link: “Contact”",
				labelMax: 40
			},
			fcef914: {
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
			f86f8f3: {
				label: "Home",
				href: "index.html"
			},
			f1c0350: {
				label: "Couples Coaching",
				href: "couples.html"
			},
			f9a795e: {
				label: "About Thomas",
				href: "about.html"
			},
			f6d0e36: {
				label: "Testimonials",
				href: "testimonials.html"
			},
			f050264: {
				label: "Resources",
				href: "books.html"
			},
			fb26ba0: {
				label: "Books",
				href: "books.html"
			},
			fac2fe7: {
				label: "Webinars",
				href: "webinars.html"
			},
			f5a95ed: {
				label: "Contact",
				href: "contact.html"
			},
			fcef914: {
				label: "Client Library",
				href: "members.html"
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
			fbe855c: {
				type: "text",
				label: "Paragraph: “Thomas Kuster is a coach, not a…”",
				max: 162,
				multiline: !0,
				direct: !1
			},
			f00d575: {
				type: "link",
				label: "Link: “Coaching for individuals”",
				labelMax: 44
			},
			f7a65bb: {
				type: "link",
				label: "Link: “The Date Night Project”",
				labelMax: 40
			},
			fb53637: {
				type: "link",
				label: "Link: “Emotional Resolution”",
				labelMax: 40
			},
			fcef914: {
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
			fbe855c: "Thomas Kuster is a coach, not a therapist. Coaching is not a substitute for mental health care.",
			f00d575: {
				label: "Coaching for individuals",
				href: "individuals.html"
			},
			f7a65bb: {
				label: "The Date Night Project",
				href: "datenight.html"
			},
			fb53637: {
				label: "Emotional Resolution",
				href: "emotional-resolution.html"
			},
			fcef914: {
				label: "Client Library",
				href: "members.html"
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
			f775f8c: "© 2026 The Stages of Love"
		}
	}
}, x = window.location.origin, S = (e) => window.parent.postMessage(e, x), C = [...document.body.children].filter((e) => e.tagName !== "SCRIPT").map((e) => e.cloneNode(!0)), w = {
	selectedId: null,
	hoveredId: null
}, T = {
	selected: null,
	hovered: null
}, E = (t) => t ? document.querySelector(`[${e.sec}="${CSS.escape(t)}"]`) : null;
function D() {
	for (let e of ["selected", "hovered"]) {
		T[e]?.remove(), T[e] = null;
		let t = E(e === "selected" ? w.selectedId : w.hoveredId);
		if (!t || t.style.display === "none") continue;
		let n = t.getBoundingClientRect();
		if (!n.height) continue;
		let r = document.createElement("div");
		r.setAttribute("aria-hidden", "true"), r.style.cssText = `position:absolute;left:0;right:0;top:${n.top + window.scrollY}px;height:${n.height}px;pointer-events:none;z-index:2147483000;box-sizing:border-box;` + (e === "selected" ? "border:3px solid #AB0F07;background:rgba(171,15,7,.06)" : "border:2px dashed #AB0F07"), document.body.appendChild(r), T[e] = r;
	}
}
function O(e) {
	let t = window.scrollY;
	document.body.querySelectorAll(":scope > :not(script)").forEach((e) => e.remove());
	let n = document.body.querySelector("script");
	for (let e of C) document.body.insertBefore(e.cloneNode(!0), n);
	let r = s(document);
	for (let t of [e.page, e.site]) {
		if (!t) continue;
		let { page: n } = h(t, b, {
			sanitize: y,
			mediaBaseUrl: e.mediaBaseUrl
		}, "draft");
		a(r, n, b, { normalizeRich: y.rich });
	}
	window.scrollTo(0, t), D();
}
window.addEventListener("message", (e) => {
	if (e.origin !== x || e.source !== window.parent) return;
	let t = e.data;
	if (t?.type === "cwd-preview-page") O(t);
	else if (t?.type === "cwd-preview-highlight") w = {
		selectedId: t.selectedId,
		hoveredId: t.hoveredId
	}, D();
	else if (t?.type === "cwd-preview-scroll") {
		let e = E(t.id)?.getBoundingClientRect();
		e && (e.top < 0 || e.top > window.innerHeight * .6) && window.scrollTo({
			top: e.top + window.scrollY - 80,
			behavior: "smooth"
		});
	}
});
var k = (t) => t.target.closest?.(`[${e.sec}]`)?.getAttribute(e.sec) ?? null;
document.addEventListener("click", (e) => {
	e.preventDefault(), e.stopPropagation();
	let t = k(e);
	t && S({
		type: "cwd-preview-select",
		id: t
	});
}, !0), document.addEventListener("submit", (e) => e.preventDefault(), !0);
var A = null;
document.addEventListener("mousemove", (e) => {
	let t = k(e);
	t !== A && (A = t, S({
		type: "cwd-preview-hover",
		id: t
	}));
}), window.addEventListener("resize", D), S({ type: "cwd-preview-ready" });
