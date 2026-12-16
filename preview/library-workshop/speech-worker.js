// src/speech-semantics.ts
var e = {
	agent: ["typically_does", "typical_voice"],
	instrument: ["used_for"],
	patient: ["typical_patient_of"]
}, t = (e) => e.characteristicness === void 0 || e.characteristicness === "characteristic";
function n(n, r) {
	if (r && (r.schema !== "semantic_game_graph_v1" || !Array.isArray(r.relations))) throw Error("Некорректный семантический граф");
	let i = new Set(n.filter((e) => e.partOfSpeech === "noun" && e.weight > 0 && !e.aliasOf && !e.dataDisputed).map((e) => e.id)), a = /* @__PURE__ */ new Map(), o = /* @__PURE__ */ new Map(), s = /* @__PURE__ */ new Map(), c = /* @__PURE__ */ new Map();
	for (let e of r?.relations || []) {
		let t = e.type + "|" + e.object_id, n = e.type + "|" + e.subject_id;
		if (s.set(t, [...s.get(t) || [], e]), c.set(n, [...c.get(n) || [], e]), e.type === "is_a") {
			let t = a.get(e.object_id) || /* @__PURE__ */ new Set();
			t.add(e.subject_id), a.set(e.object_id, t);
			let n = o.get(e.subject_id) || /* @__PURE__ */ new Set();
			n.add(e.object_id), o.set(e.subject_id, n);
		}
	}
	let l = /* @__PURE__ */ new Map(), u = /* @__PURE__ */ new Map();
	function d(e, t, n) {
		let r = n.get(e);
		if (r) return r;
		let i = /* @__PURE__ */ new Set([e]), a = [e];
		for (let e = 0; e < a.length; e++) for (let n of t.get(a[e]) || []) i.has(n) || (i.add(n), a.push(n));
		return n.set(e, i), i;
	}
	let f = (e) => d(e, a, l), p = (e) => d(e, o, u), m = (e, t) => !(e.inherit_exclude_ids || []).some((e) => p(t).has(e));
	function h(n, a) {
		let o = a.selector;
		if (!o) return (a.allowed_entry_ids || []).filter((e) => i.has(e));
		if (!r) return [];
		let c = e[a.role] || [], l = /* @__PURE__ */ new Set(), u = new Set(o.exclude_ids || []);
		for (let e of o.relations) if (c.includes(e)) for (let r of s.get(e + "|" + n) || []) {
			if (!t(r)) continue;
			let e = o.inherit && r.inherit_to_subtypes ? f(r.subject_id) : [r.subject_id];
			for (let t of e) i.has(t) && !u.has(t) && m(r, t) && (!o.category_ids?.length || o.category_ids.some((e) => p(t).has(e))) && l.add(t);
		}
		return [...l];
	}
	function g(e, n, r, i) {
		return (c.get(n.relation + "|" + r) || []).filter((r) => t(r) && (!n.action_scoped || r.action_ids?.includes(e)) && (r.object_id === i || n.inherit_target && r.inherit_to_subtypes && p(i).has(r.object_id) && m(r, i)));
	}
	function _(e, t, n) {
		for (let i of t) {
			let t = n.get(i.from_role), a = n.get(i.to_role);
			if (t && a && (!r || !g(e, i, t, a).length)) return !1;
		}
		return !0;
	}
	function v(e, n, r, i) {
		let a = /* @__PURE__ */ new Set();
		for (let r of n) {
			let n = i.get(r.role);
			if (n && r.selector) for (let i of r.selector.relations) for (let o of s.get(i + "|" + e) || []) t(o) && m(o, n) && (o.subject_id === n || r.selector.inherit && o.inherit_to_subtypes && p(n).has(o.subject_id)) && a.add(o.id);
		}
		for (let t of r) {
			let n = i.get(t.from_role), r = i.get(t.to_role);
			if (n && r) for (let i of g(e, t, n, r)) a.add(i.id);
		}
		return [...a];
	}
	return {
		resolve: h,
		compatible: _,
		explain: v
	};
}
// src/speech-constructor.ts
var r = {
	nom: "nomn",
	gen: "gent",
	dat: "datv",
	acc: "accs",
	ins: "ablt",
	prep: "loct"
}, i = {
	м: "masc",
	ж: "femn",
	ср: "neut",
	masc: "masc",
	femn: "femn",
	neut: "neut"
}, a = (e) => e.normalize("NFC").toLocaleLowerCase("ru").replace(/\u0301/g, ""), o = (e) => !!e && e.weight > 0 && !e.dataDisputed && !e.aliasOf, s = (e) => o(e) && e.partOfSpeech === "noun", c = (e) => o(e) && e.partOfSpeech === "verb", l = (e) => o(e) && e.partOfSpeech === "adjective";
function u(e, t, n) {
	if (!t || !t.trim() || /\s/.test(t.trim())) return;
	let r = e.formMaterials?.[t];
	if (r?.dataDisputed) return;
	let i = a(t) === a(e.label), o = i ? e.sounds : r?.sounds, s = Object.entries(o || {}).filter(([, e]) => e.some((e) => e.eligibility === "eligible")).map(([e]) => e);
	return {
		entryId: e.id,
		label: t,
		role: n,
		phonemes: i ? e.phonemes : r?.phonemes,
		eligibleSounds: s,
		sounds: o
	};
}
function d(e, t, n) {
	if (t === "none") return;
	let i = e.grammar?.surface?.number === "plur" ? "plur" : "sing", a = u(e, e.inflections?.[r[t] + "_" + i], n);
	return a ? {
		...a,
		gramCase: t
	} : void 0;
}
function f(e, t) {
	let n = e.map((e) => e.label).join(" ");
	return t === "sentence" ? n.charAt(0).toLocaleUpperCase("ru") + n.slice(1) + "." : n;
}
function p(e, t) {
	let n = [...e], r = t | 0;
	for (let e = n.length - 1; e > 0; e--) {
		r = Math.imul(r, 1664525) + 1013904223 | 0;
		let t = (r >>> 0) % (e + 1);
		[n[e], n[t]] = [n[t], n[e]];
	}
	return n;
}
function m(e, t, m) {
	if (t.schema !== "speech_frames_game_v1" || !Array.isArray(t.frames)) throw Error("Некорректные грамматические рамки");
	let h = new Map(e.map((e) => [e.id, e])), g = n(e, m), _ = new Map(t.frames.map((e) => [e.id, new Map(e.roles.map((t) => [t.role, g.resolve(e.verb_id, t)]))])), v = /* @__PURE__ */ new Map();
	for (let t of e) if (o(t) && t.partOfSpeech === "preposition") {
		let e = a(t.label);
		v.set(e, [...v.get(e) || [], t]);
	}
	let y = e.filter((e) => s(e) && e.semanticFacts?.typicalAttributes?.length);
	function b(e) {
		if (!e) return;
		let t = v.get(a(e));
		return t?.length === 1 ? u(t[0], e, "preposition") : {
			entryId: "",
			label: e,
			role: "preposition"
		};
	}
	function* x(e, n, r) {
		for (let i of p(t.frames, n)) {
			if (r.frameIds?.length && !r.frameIds.includes(i.id)) continue;
			let t = h.get(i.verb_id);
			if (!c(t)) continue;
			let a = i.roles.find((e) => e.role === "agent");
			if (e === "sentence" && (!a || a.case !== "nom" || a.preposition)) continue;
			let o = i.roles.filter((e) => e.role !== "agent");
			if (e === "phrase" && !o.length) continue;
			let l = _.get(i.id), m = e === "sentence" ? p(l.get("agent") || [], n) : [null];
			function* v(t, r, a, c) {
				if (t === o.length) {
					if (e === "phrase" && !c || !g.compatible(i.verb_id, i.constraints || [], new Map(r.filter((e) => e.role !== "preposition").map((e) => [e.role, e.entryId])))) {
						yield null;
						return;
					}
					yield {
						kind: e,
						text: f(r, e),
						tokens: r,
						frameId: i.id,
						model: "frame",
						relationIds: g.explain(i.verb_id, i.roles, i.constraints || [], new Map(r.filter((e) => e.role !== "preposition").map((e) => [e.role, e.entryId])))
					};
					return;
				}
				let u = o[t];
				u.required || (yield* v(t + 1, r, a, c));
				for (let e of p(l.get(u.role) || [], n + t)) {
					if (a.has(e)) {
						yield null;
						continue;
					}
					let n = h.get(e), o = s(n) ? d(n, u.case, u.role) : void 0;
					if (!o) {
						yield null;
						continue;
					}
					let l = b(u.preposition);
					if (u.preposition && !l) {
						yield null;
						continue;
					}
					let f = [
						...r,
						...l ? [l] : [],
						o
					];
					g.compatible(i.verb_id, i.constraints || [], new Map(f.filter((e) => e.role !== "preposition").map((e) => [e.role, e.entryId]))) ? yield* v(t + 1, f, /* @__PURE__ */ new Set([...a, e]), c + 1) : yield null;
				}
			}
			for (let n of m) {
				let r = [], i = n ? h.get(n) : void 0;
				if (e === "sentence") {
					let e = s(i) ? d(i, "nom", "agent") : void 0;
					if (!e) {
						yield null;
						continue;
					}
					r.push(e);
				}
				let a = i?.grammar?.surface?.number === "plur", o = u(t, e === "sentence" ? t.inflections?.[a ? "present_3pl" : "present_3sg"] : t.label, "verb");
				o ? (r.push(o), yield* v(0, r, new Set(n ? [n] : []), 0)) : yield null;
			}
		}
		if (!r.frameIds?.length) {
			if (e === "phrase") for (let t of p(y, n)) for (let n of t.semanticFacts?.typicalAttributes || []) {
				let r = h.get(n.id), a = i[t.gender || ""] || i[String(t.grammar?.gender || "")], o = d(t, "nom", "noun"), s = t.grammar?.surface?.number === "plur", c = l(r) && (a || s) ? u(r, r.inflections?.[s ? "nomn_plur" : a + "_nomn_sing"], "attribute") : void 0;
				if (!o || !c) {
					yield null;
					continue;
				}
				let p = [c, o];
				yield {
					kind: e,
					text: f(p, e),
					tokens: p,
					model: "attribute"
				};
			}
			if (r.includeGraphModels && m) {
				let r = t.frames.map((e) => h.get(e.verb_id)).find((e) => c(e) && e.label === "есть" && e.inflections?.present_3sg === "ест");
				for (let t of p(m.relations, n)) {
					if (t.characteristicness && t.characteristicness !== "characteristic") continue;
					let n = h.get(t.subject_id), a = h.get(t.object_id);
					if (s(n)) {
						if (e === "phrase" && ["part_of", "belongs_to"].includes(t.type) && s(a)) {
							let r = d(n, "nom", "part"), i = d(a, "gen", "whole");
							if (!r || !i) {
								yield null;
								continue;
							}
							let o = [r, i];
							yield {
								kind: e,
								text: f(o, e),
								tokens: o,
								model: "part-whole",
								relationIds: [t.id]
							};
						}
						if (e === "phrase" && t.type === "made_of" && s(a)) {
							let r = d(n, "nom", "noun"), i = b("из"), o = d(a, "gen", "material");
							if (!r || !i || !o) {
								yield null;
								continue;
							}
							let s = [
								r,
								i,
								o
							];
							yield {
								kind: e,
								text: f(s, e),
								tokens: s,
								model: "material",
								relationIds: [t.id]
							};
						}
						if (e === "sentence" && t.type === "is_a" && s(a)) {
							let r = d(n, "nom", "noun"), i = d(a, "nom", "whole"), o = n.grammar?.surface?.number, s = a.grammar?.surface?.number;
							if (!r || !i || o === "plur" && s !== "plur" || s === "plur" && o !== "plur") {
								yield null;
								continue;
							}
							let c = [r, i];
							yield {
								kind: e,
								text: r.label.charAt(0).toLocaleUpperCase("ru") + r.label.slice(1) + " — " + i.label + ".",
								tokens: c,
								model: "classification",
								relationIds: [t.id]
							};
						}
						if (e === "sentence" && t.type === "typically_has_property" && l(a)) {
							let r = d(n, "nom", "noun"), o = n.grammar?.surface?.number === "plur", s = i[n.gender || ""] || i[String(n.grammar?.gender || "")], c = o || s ? u(a, a.inflections?.[o ? "nomn_plur" : s + "_nomn_sing"], "attribute") : void 0;
							if (!r || !c) {
								yield null;
								continue;
							}
							let l = [r, c];
							yield {
								kind: e,
								text: f(l, e),
								tokens: l,
								model: "description",
								relationIds: [t.id]
							};
						}
						if (e === "sentence" && t.type === "typical_voice" && c(a)) {
							let r = d(n, "nom", "agent"), i = n.grammar?.surface?.number === "plur", o = u(a, a.inflections?.[i ? "present_3pl" : "present_3sg"], "verb");
							if (!r || !o) {
								yield null;
								continue;
							}
							let s = [r, o];
							yield {
								kind: e,
								text: f(s, e),
								tokens: s,
								model: "voice",
								relationIds: [t.id]
							};
						}
						if (e === "sentence" && t.type === "eats" && s(a) && c(r)) {
							let i = d(n, "nom", "agent"), o = n.grammar?.surface?.number === "plur", s = u(r, r.inflections?.[o ? "present_3pl" : "present_3sg"], "verb"), c = d(a, "acc", "food");
							if (!i || !s || !c) {
								yield null;
								continue;
							}
							let l = [
								i,
								s,
								c
							];
							yield {
								kind: e,
								text: f(l, e),
								tokens: l,
								model: "food",
								relationIds: [t.id]
							};
						}
					}
				}
			}
		}
	}
	function* S(e, t) {
		if (yield e, !t.expandAttributes || [
			"attribute",
			"classification",
			"description"
		].includes(e.model || "")) return;
		let n = t.maxWords ?? 12;
		function* a(t, o, c) {
			if (o.length + e.tokens.length - t > n) return;
			if (t === e.tokens.length) {
				c && (yield {
					...e,
					tokens: o,
					text: f(o, e.kind)
				});
				return;
			}
			let d = e.tokens[t], p = h.get(d.entryId);
			if (yield* a(t + 1, [...o, d], c), !s(p) || !d.gramCase || d.gramCase === "none") return;
			let m = p.grammar?.surface?.number === "plur", g = i[p.gender || ""] || i[String(p.grammar?.gender || "")], _ = p.grammar?.animacy;
			if (!m && !g) return;
			let v = r[d.gramCase], y = m ? v + "_plur" : g + "_" + v + "_sing";
			if (d.gramCase === "acc" && (m || g === "masc")) {
				if (_ !== "anim" && _ !== "inan") return;
				y += "_" + _;
			}
			for (let e of p.semanticFacts?.typicalAttributes || []) {
				let n = h.get(e.id), r = l(n) ? u(n, n.inflections?.[y], "attribute") : void 0;
				r && (yield* a(t + 1, [
					...o,
					r,
					d
				], !0));
			}
		}
		yield* a(0, [], !1);
	}
	return { generate(e) {
		let t = Math.max(0, Math.min(200, Math.floor(e.limit ?? 20))), n = Math.max(0, Math.min(2e4, Math.floor(e.maxAttempts ?? Math.max(500, t * 50)))), r = new Set(e.anchorIds || []), i = new Set(e.excludeSounds || []), o = [.../* @__PURE__ */ new Set([...e.targetSounds || [], ...e.targetSound ? [e.targetSound] : []])], s = (e.targetLetters || []).map(a), c = (e.excludeLetters || []).map(a), l = new Set((e.allowedLetters || []).map(a)), u = o.length > 0 || s.length > 0, d = u || e.diverse, f = [], m = /* @__PURE__ */ new Set(), g = /* @__PURE__ */ new Map(), _ = 0, v = (e.seed ?? 0) | 0, y = () => (v = Math.imul(v, 1664525) + 1013904223 | 0, (v >>> 0) / 4294967296), b = Math.max(2, e.minWords ?? 2), C = Math.max(b, e.maxWords ?? 12), w = (t, n) => !t.length || (e.allTargets ? t.every(n) : t.some(n));
		if (!t || !n) return {
			items: f,
			attempts: _,
			shortfall: t
		};
		outer: for (let p of x(e.kind, e.seed ?? 0, e)) if (p) for (let v of S(p, e)) {
			_++;
			let p = v.tokens.flatMap((e) => e.label.trim().split(/\s+/).filter(Boolean).map((t) => ({
				label: t,
				t: e
			}))), x = a(v.text), S = p.length, T = p.filter((e) => e.t.role !== "preposition"), E = p.filter((e) => e.t.role === "preposition"), D = T.length, O = !r.size || v.tokens.some((e) => r.has(e.entryId)), k = (i.size === 0 || v.tokens.every((e) => e.phonemes?.length)) && v.tokens.every((e) => !e.phonemes?.some((e) => i.has(e))), A = (t, n) => t.label === t.t.label && !(!t.t.phonemes?.includes(n) || !t.t.eligibleSounds?.includes(n) || e.soundPosition && !t.t.sounds?.[n]?.some((t) => t.eligibility === "eligible" && t.position === e.soundPosition)), j = o.length ? T.filter((e) => o.some((t) => A(e, t))).length : void 0, M = s.length ? T.filter((e) => s.some((t) => a(e.label).includes(t))).length : void 0, N = o.length ? E.filter((e) => o.some((t) => A(e, t))).length : void 0, P = s.length ? E.filter((e) => s.some((t) => a(e.label).includes(t))).length : void 0, F = (N ?? 0) + (P ?? 0), I = w(o, (e) => p.some((t) => A(t, e))) && (j === void 0 || D > 0 && 10 * j >= 7 * D), L = w(s, (e) => p.some((t) => a(t.label).includes(e))) && (M === void 0 || D > 0 && 10 * M >= 7 * D) && !c.some((e) => p.some((t) => a(t.label).includes(e))) && (!l.size || p.every((e) => [...a(e.label)].filter((e) => /[а-яё]/u.test(e)).every((e) => l.has(e)))), R = u ? Math.min(j === void 0 ? 1 : j / Math.max(1, D), M === void 0 ? 1 : M / Math.max(1, D)) : 0, z = v.tokens.filter((e) => ![
				"preposition",
				"verb",
				"attribute"
			].includes(e.role)).map((e) => h.get(e.entryId)), B = (t) => !!t?.categories?.some((t) => t === e.category || t.startsWith(e.category + "/")), V = !e.category || (e.categoryScope === "all" ? z.length > 0 && z.every(B) : z.some(B)), H = e.maxAge === void 0 || v.tokens.filter((e) => e.role !== "preposition").every((t) => {
				let n = h.get(t.entryId), r = n?.formMaterials?.[t.label]?.acquisitionAge ?? n?.acquisitionAge;
				return typeof r == "number" && r <= e.maxAge;
			});
			if ((!e.modelIds?.length || e.modelIds.includes(v.model || "frame")) && S >= b && S <= C && O && k && I && L && V && H && !m.has(x)) {
				m.add(x);
				let e = u ? {
					...v,
					coverage: {
						words: D,
						...j === void 0 ? {} : { sounds: j },
						...M === void 0 ? {} : { letters: M },
						...E.length ? {
							prepositions: E.length,
							...N === void 0 ? {} : { prepositionSounds: N },
							...P === void 0 ? {} : { prepositionLetters: P }
						} : {}
					}
				} : v;
				if (!d) f.push(e);
				else {
					let n = R + "|" + F + "|" + (v.frameId || v.model || "other"), r = g.get(n) || {
						items: [],
						count: 0,
						score: R,
						bonus: F
					};
					if (r.count++, r.items.length < t) r.items.push(e);
					else {
						let n = Math.floor(y() * r.count);
						n < t && (r.items[n] = e);
					}
					g.set(n, r);
				}
			}
			if (!d && f.length >= t || _ >= n) break outer;
		}
		else if (++_ >= n) break;
		if (d) {
			let n = [...new Map([...g.values()].map((e) => [e.score + "|" + e.bonus, {
				score: e.score,
				bonus: e.bonus
			}])).values()].sort((e, t) => t.score - e.score || t.bonus - e.bonus);
			for (let { score: r, bonus: i } of n) {
				let n = p([...g.values()].filter((e) => e.score === r && e.bonus === i), e.seed ?? 0).map((t) => p(t.items, e.seed ?? 0));
				for (let e = 0; f.length < t && n.some((t) => e < t.length); e++) for (let r of n) if (e < r.length && f.push(r[e]), f.length >= t) break;
				if (f.length >= t) break;
			}
		}
		return {
			items: f,
			attempts: _,
			shortfall: t - f.length
		};
	} };
}
// src/library-loader.ts
function h(e) {
	if (!Array.isArray(e)) throw Error("Библиотека должна быть массивом.");
	let t = /* @__PURE__ */ new Set();
	for (let n of e) {
		if (!n || typeof n.id != "string" || !n.id || t.has(n.id) || typeof n.label != "string" || !Number.isFinite(n.weight) || !Array.isArray(n.opposition)) throw Error("Некорректная запись библиотеки.");
		t.add(n.id);
	}
	return e;
}
async function g(e, t) {
	if (typeof DecompressionStream < "u") try {
		let n = await fetch(e + ".gz", {
			signal: t,
			cache: "no-cache"
		});
		if (n.ok && n.body) return await new Response(n.body.pipeThrough(new DecompressionStream("gzip"))).json();
	} catch (e) {
		if (t?.aborted) throw e;
	}
	let n = await fetch(e, {
		signal: t,
		cache: "no-cache"
	});
	if (!n.ok) throw Error("Не удалось загрузить данные: " + n.status);
	return n.json();
}
async function _(e, t) {
	return h(await g(e, t));
}
async function v(e, t) {
	let n = await g(e, t);
	if (n?.schema !== "speech_frames_game_v1" || !Array.isArray(n.frames)) throw Error("Некорректные грамматические рамки.");
	return n;
}
// src/workshop-speech-worker.ts
var y = globalThis, b = "", x;
async function S(e) {
	let t = (t) => new URL(t, e).href, [n, r, i, a] = await Promise.all([
		_(t("../../library.json")),
		v(t("../../grammar-frames.json")),
		g(t("../../semantic-graph.json")),
		g(t("speech-preview.json"))
	]);
	if (a.version !== 1 || !/^[a-f0-9]{64}$/.test(a.source_sha256) || i.schema !== "semantic_game_graph_v1") throw Error("Некорректная версия речевого материала");
	let o = {
		canonical: m(n, r, i),
		candidate: null
	}, s = new Map(r.frames.map((e) => [e.id, e])), c = new Map(i.relations.map((e) => [e.id, e]));
	if (a.candidate) {
		for (let e of a.candidate.frames) s.set(e.id, e);
		for (let e of a.candidate.relations) c.set(e.id, e);
		if (s.size !== a.candidate.frameCount || c.size !== a.candidate.relationCount) throw Error("Несовместимые версии кандидата и библиотеки");
		o.candidate = m(n, {
			schema: "speech_frames_game_v1",
			frames: [...s.values()]
		}, {
			schema: "semantic_game_graph_v1",
			relations: [...c.values()]
		});
	}
	let l = new Map(n.map((e) => [e.id, e])), u = {
		canonical: new Map(i.relations.map((e) => [e.id, e])),
		candidate: c
	}, d = [...new Set(n.flatMap((e) => e.categories || []).flatMap((e) => e.split("/").map((e, t, n) => n.slice(0, t + 1).join("/"))))].filter((e) => ![
		"Действия",
		"Признаки",
		"Абстрактные понятия",
		"Вспомогательные"
	].includes(e.split("/")[0])).sort((e, t) => e.localeCompare(t, "ru")), f = [...new Set(n.flatMap((e) => [...Object.keys(e.sounds || {}), ...Object.values(e.formMaterials || {}).flatMap((e) => Object.keys(e.sounds || {}))]))].filter((e) => e.trim() && e !== "V").sort((e, t) => e.localeCompare(t, "ru")), p = (e) => e.map((e) => ({
		id: e.id,
		verb: e.verb_id,
		label: (l.get(e.verb_id)?.label || e.verb_id) + " · " + e.semantic_intent,
		hasAgent: e.roles.some((e) => e.role === "agent"),
		roles: e.roles.map((e) => e.role)
	})).sort((e, t) => e.label.localeCompare(t.label, "ru"));
	return {
		constructors: o,
		preview: a,
		categories: d,
		sounds: f,
		evidence: u,
		frames: {
			canonical: p(r.frames),
			candidate: p([...s.values()])
		},
		byId: l,
		words: n.length
	};
}
y.onmessage = (e) => {
	let t = e.data;
	(async () => {
		try {
			(!x || b !== t.base || t.reload) && (b = t.base, x = S(t.base).catch((e) => {
				throw x = void 0, e;
			}));
			let e = await x;
			if (t.type === "init") {
				y.postMessage({
					id: t.id,
					source: e.preview.source_sha256,
					summary: e.preview.summary,
					review: e.preview.review,
					candidate: e.preview.candidate ? {
						frameCount: e.preview.candidate.frameCount,
						relationCount: e.preview.candidate.relationCount,
						migrated: e.preview.candidate.migrated,
						skipped: e.preview.candidate.skipped
					} : null,
					candidateError: e.preview.candidate_error,
					categories: e.categories,
					sounds: e.sounds,
					frames: e.frames,
					words: e.words
				});
				return;
			}
			if (t.expectedSource && t.expectedSource !== e.preview.source_sha256) throw Error("Каталог и генератор относятся к разным снимкам. Обновите мастерскую после публикации.");
			let n = e.constructors[t.mode];
			if (!n || !t.options) throw Error("Выбранный источник недоступен");
			let r = n.generate(t.options), i = r.items.map((n) => ({
				...n,
				evidence: (n.relationIds || []).flatMap((n) => {
					let r = e.evidence[t.mode].get(n);
					return r ? [{
						id: n,
						type: r.type,
						subject: e.byId.get(r.subject_id)?.label || r.subject_id,
						object: e.byId.get(r.object_id)?.label || r.object_id,
						inherit: r.inherit_to_subtypes === !0
					}] : [];
				}),
				tokens: n.tokens.map((t) => {
					let n = e.byId.get(t.entryId);
					return {
						entryId: t.entryId,
						label: t.label,
						role: t.role,
						lemma: n?.label,
						phonemes: t.phonemes,
						eligibleSounds: t.eligibleSounds,
						category: n?.categories?.[0],
						image: n?.formMaterials?.[t.label]?.variants?.[0]?.src ?? (t.label === n?.label ? n?.variants?.[0]?.src : void 0)
					};
				})
			}));
			y.postMessage({
				id: t.id,
				...r,
				items: i,
				source: e.preview.source_sha256,
				mode: t.mode
			});
		} catch (e) {
			y.postMessage({
				id: t.id,
				error: e instanceof Error ? e.message : String(e)
			});
		}
	})();
};
