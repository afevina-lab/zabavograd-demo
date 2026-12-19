// src/speech-semantics.ts
var e = {
	agent: ["typically_does", "typical_voice"],
	instrument: ["used_for"],
	patient: ["typical_patient_of"],
	manner: ["typical_manner_of"],
	time: ["typical_time_of"],
	location: ["typical_location_of"],
	recipient: ["typical_recipient_of"],
	companion: ["typical_companion_of"],
	destination: ["typical_destination_of"],
	source: ["typical_source_of"],
	material: ["typical_material_of"],
	food: ["typical_food_of"],
	result: ["typical_result_of"],
	experiencer: ["typical_experiencer_of"]
}, t = (e) => e.characteristicness === void 0 || e.characteristicness === "characteristic";
function n(n, r) {
	if (r && (r.schema !== "semantic_game_graph_v1" || !Array.isArray(r.relations))) throw Error("Некорректный семантический граф");
	let i = new Set(n.filter((e) => ["noun", "adverb"].includes(e.partOfSpeech || "") && (e.weight > 0 || e.speechName?.usage === "child_speech_participant") && !e.aliasOf && !e.dataDisputed).map((e) => e.id)), a = new Map(n.map((e) => [e.id, e.partOfSpeech]));
	new Map(n.map((e) => [e.id, e]));
	let o = /* @__PURE__ */ new Map(), s = n.filter((e) => i.has(e.id) && !e.speechName && e.partOfSpeech === "noun" && [
		"ребёнок",
		"ребенок",
		"мальчик",
		"девочка",
		"малыш"
	].includes(e.label.toLocaleLowerCase("ru")));
	for (let e of n.filter((e) => i.has(e.id) && e.speechName?.usage === "child_speech_participant")) {
		let t = s.filter((t) => ["ребёнок", "ребенок"].includes(t.label.toLocaleLowerCase("ru")) || ["мальчик", "малыш"].includes(t.label) && e.speechName.gender === "masc" || t.label === "девочка" && e.speechName.gender === "femn").map((e) => e.id);
		o.set(e.id, new Set(t));
	}
	let c = (e) => [
		"agent",
		"patient",
		"recipient",
		"companion",
		"experiencer"
	].includes(e);
	function l(e, t) {
		if (!c(t.role)) return e;
		let n = new Set(e), r = new Set(e), i = new Set(t.selector?.exclude_ids || []);
		for (let [e, t] of o) !i.has(e) && [...t].some((e) => n.has(e)) && r.add(e);
		return [...r];
	}
	let u = (e, t) => i.has(e) && a.get(e) === (["manner", "time"].includes(t) ? "adverb" : "noun"), d = /* @__PURE__ */ new Map(), f = /* @__PURE__ */ new Map(), p = /* @__PURE__ */ new Map(), m = /* @__PURE__ */ new Map();
	for (let e of r?.relations || []) {
		let t = e.type + "|" + e.object_id, n = e.type + "|" + e.subject_id;
		if (p.set(t, [...p.get(t) || [], e]), m.set(n, [...m.get(n) || [], e]), e.type === "is_a") {
			let t = d.get(e.object_id) || /* @__PURE__ */ new Set();
			t.add(e.subject_id), d.set(e.object_id, t);
			let n = f.get(e.subject_id) || /* @__PURE__ */ new Set();
			n.add(e.object_id), f.set(e.subject_id, n);
		}
	}
	let h = /* @__PURE__ */ new Map(), g = /* @__PURE__ */ new Map();
	function _(e, t, n) {
		let r = n.get(e);
		if (r) return r;
		let i = /* @__PURE__ */ new Set([e]), a = [e];
		for (let e = 0; e < a.length; e++) for (let n of t.get(a[e]) || []) i.has(n) || (i.add(n), a.push(n));
		return n.set(e, i), i;
	}
	let v = (e) => _(e, d, h), y = (e) => _(e, f, g), b = (e, t) => !(e.inherit_exclude_ids || []).some((e) => y(t).has(e));
	function x(n, i) {
		let a = i.selector;
		if (!a) return l((i.allowed_entry_ids || []).filter((e) => u(e, i.role)), i);
		if (!r) return [];
		let o = e[i.role] || [], s = /* @__PURE__ */ new Set(), c = new Set(a.exclude_ids || []);
		for (let e of a.relations) if (o.includes(e)) for (let r of p.get(e + "|" + n) || []) {
			if (!t(r)) continue;
			let e = a.inherit && r.inherit_to_subtypes ? v(r.subject_id) : [r.subject_id];
			for (let t of e) u(t, i.role) && !c.has(t) && b(r, t) && (!a.category_ids?.length || a.category_ids.some((e) => y(t).has(e))) && s.add(t);
		}
		return l([...s], i);
	}
	function S(e, n, r, i) {
		return (m.get(n.relation + "|" + r) || []).filter((r) => t(r) && (!n.action_scoped || r.action_ids?.includes(e)) && (r.object_id === i || n.inherit_target && r.inherit_to_subtypes && y(i).has(r.object_id) && b(r, i)));
	}
	function C(e, t, n) {
		for (let i of t) {
			let t = n.get(i.from_role), a = n.get(i.to_role);
			if (t && a && (!r || !S(e, i, t, a).length)) return !1;
		}
		return !0;
	}
	function w(e, n, r, i) {
		let a = /* @__PURE__ */ new Set();
		for (let r of n) {
			let n = i.get(r.role);
			if (n && r.selector) for (let i of r.selector.relations) for (let s of p.get(i + "|" + e) || []) t(s) && [n, ...c(r.role) && o.get(n) || []].some((e) => b(s, e) && (s.subject_id === e || r.selector.inherit && s.inherit_to_subtypes && y(e).has(s.subject_id))) && a.add(s.id);
		}
		for (let t of r) {
			let n = i.get(t.from_role), r = i.get(t.to_role);
			if (n && r) for (let i of S(e, t, n, r)) a.add(i.id);
		}
		return [...a];
	}
	return {
		resolve: x,
		compatible: C,
		explain: w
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
}, a = (e) => e.normalize("NFC").toLocaleLowerCase("ru").replace(/\u0301/g, ""), o = (e) => [
	"й",
	"ч",
	"щ"
].includes(e) ? e + "'" : e, s = (e) => !!e && (e.weight > 0 || e.speechName?.usage === "child_speech_participant") && !e.dataDisputed && !e.aliasOf, c = (e) => s(e) && e.partOfSpeech === "noun", l = (e) => s(e) && e.partOfSpeech === "verb", u = (e) => s(e) && e.partOfSpeech === "adjective";
function d(e, t, n) {
	if (!t || !t.trim() || /\s/.test(t.trim())) return;
	let r = e.formMaterials?.[t];
	if (r?.dataDisputed) return;
	let i = a(t) === a(e.label), s = i ? e.sounds : r?.sounds, c = Object.fromEntries([...new Set(Object.keys(s || {}).map(o))].map((e) => [e, Object.entries(s || {}).filter(([t]) => o(t) === e).flatMap(([, e]) => e)])), l = Object.entries(c).filter(([, e]) => e.some((e) => e.eligibility === "eligible")).map(([e]) => e);
	return {
		entryId: e.id,
		label: t,
		role: n,
		phonemes: (i ? e.phonemes : r?.phonemes)?.map(o),
		eligibleSounds: l,
		sounds: c
	};
}
function f(e, t, n, i) {
	if (t === "none") return;
	let a = i || (e.grammar?.surface?.number === "plur" ? "plur" : "sing"), o = d(e, (n === "location" && t === "prep" && a === "sing" ? e.inflections?.loct2_sing : void 0) || e.inflections?.[r[t] + "_" + a], n);
	return o ? {
		...o,
		gramCase: t,
		number: a
	} : void 0;
}
function p(e) {
	if (e.speechName) return ["sing"];
	let t = e.grammar?.surface?.number === "plur" || !e.inflections?.nomn_sing && e.inflections?.nomn_plur ? "plur" : "sing";
	return e.autoQuantityAllowed === !0 && e.inflections?.nomn_sing && e.inflections?.nomn_plur ? [t, t === "sing" ? "plur" : "sing"] : [t];
}
function m(e, t) {
	let n = e.map((e) => e.label).join(" ");
	return t === "sentence" ? n.charAt(0).toLocaleUpperCase("ru") + n.slice(1) + "." : n;
}
function h(e, t) {
	let n = [...e], r = t | 0;
	for (let e = n.length - 1; e > 0; e--) {
		r = Math.imul(r, 1664525) + 1013904223 | 0;
		let t = (r >>> 0) % (e + 1);
		[n[e], n[t]] = [n[t], n[e]];
	}
	return n;
}
function g(e, t, g) {
	if (t.schema !== "speech_frames_game_v1" || !Array.isArray(t.frames)) throw Error("Некорректные грамматические рамки");
	let _ = new Map(e.map((e) => [e.id, e])), v = n(e, g), y = (e) => {
		let t = _.get(e);
		return t?.speechName ? "name-family:" + t.speechName.family : e;
	}, b = (e, t) => {
		if (t.has(e)) return !0;
		let n = _.get(e);
		return !!n?.speechName && [...t].some((t) => {
			let r = _.get(t);
			return !!r?.speechName && (y(t) === y(e) || a(r.label) === a(n.label));
		});
	}, x = (e) => _.get(e)?.speechName?.style === "short" ? 1 : _.get(e)?.speechName ? 2 : 0, S = new Map(t.frames.map((e) => [e.id, new Map(e.roles.map((t) => [t.role, v.resolve(e.verb_id, t)]))])), C = /* @__PURE__ */ new Map();
	for (let t of e) if (s(t) && t.partOfSpeech === "preposition") {
		let e = a(t.label);
		C.set(e, [...C.get(e) || [], t]);
	}
	let w = (e) => s(e) && e.partOfSpeech === "adverb", T = /* @__PURE__ */ new Map(), E = /* @__PURE__ */ new Map();
	function D(e, t, n) {
		let r = e.get(t) || /* @__PURE__ */ new Set();
		r.add(n), e.set(t, r);
	}
	for (let t of e.filter(s)) for (let e of [{
		label: t.label,
		sounds: t.sounds
	}, ...Object.values(t.formMaterials || {})]) {
		for (let [n, r] of Object.entries(e.sounds || {})) r.some((e) => e.eligibility === "eligible") && D(T, o(n), t.id);
		for (let n of new Set(a(e.label))) /[а-яё]/u.test(n) && D(E, n, t.id);
	}
	function O(e) {
		let t = /* @__PURE__ */ new Set();
		for (let n of [...e.targetSounds || [], ...e.targetSound ? [e.targetSound] : []]) for (let e of T.get(o(n)) || []) t.add(e);
		for (let n of e.targetLetters || []) for (let e of E.get(a(n)) || []) t.add(e);
		return t;
	}
	let k = e.filter((e) => e.partOfSpeech === "verb" && !e.dataDisputed && !e.aliasOf && a(e.label) === "быть" && !!(e.inflections?.future_3sg || e.inflections?.future_3pl)), A = e.filter((e) => c(e) && e.semanticFacts?.typicalAttributes?.length), j = /* @__PURE__ */ new Map();
	for (let [t, n] of [
		["past", "вчера"],
		["present", "сегодня"],
		["future", "завтра"]
	]) {
		let r = e.filter((e) => s(e) && a(e.label) === n), i = r.length === 1 ? d(r[0], n, "circumstance") : void 0;
		i && j.set(t, i);
	}
	function M(e) {
		if (!e) return;
		let t = C.get(a(e));
		return t?.length === 1 ? d(t[0], e, "preposition") : {
			entryId: "",
			label: e,
			role: "preposition"
		};
	}
	let N = /* @__PURE__ */ new Map();
	function P(e) {
		let t = [
			e.entryId,
			e.gramCase,
			e.number
		].join("|"), n = N.get(t);
		if (n) return n;
		let a = _.get(e.entryId), o = [];
		if (c(a) && e.gramCase && e.gramCase !== "none") {
			let n = e.number ? e.number === "plur" : a.grammar?.surface?.number === "plur", s = i[a.gender || ""] || i[String(a.grammar?.gender || "")], c = a.grammar?.animacy;
			if (n || s) {
				let i = r[e.gramCase], l = n ? i + "_plur" : s + "_" + i + "_sing";
				if (e.gramCase === "acc" && (n || s === "masc")) {
					if (c !== "anim" && c !== "inan") return N.set(t, o), o;
					l += "_" + c;
				}
				for (let e of a.semanticFacts?.typicalAttributes || []) {
					let t = _.get(e.id), n = u(t) ? d(t, t.inflections?.[l], "attribute") : void 0;
					n && o.push(n);
				}
			}
		}
		return N.set(t, o), o;
	}
	let F = [0, 0], I = (e, t) => [e[0] + t[0], e[1] + t[1]];
	function L(e) {
		let t = [...new Set([...e.targetSounds || [], ...e.targetSound ? [e.targetSound] : []].map(o))], n = (e.targetLetters || []).map(a), r = !!(t.length || n.length), i = (t, n) => !(!t.phonemes?.includes(n) || !t.eligibleSounds?.includes(n) || e.soundPosition && !t.sounds?.[n]?.some((t) => t.eligibility === "eligible" && t.position === e.soundPosition)), s = (e) => e.role === "preposition" ? F : [t.length ? t.some((t) => i(e, t)) ? 3 : -7 : 0, n.length ? n.some((t) => a(e.label).includes(t)) ? 3 : -7 : 0], c = (t, n = !!e.expandAttributes) => {
			let r = s(t);
			if (!n) return r;
			let i = P(t).map(s);
			return [r[0] + Math.max(0, ...i.map((e) => e[0])), r[1] + Math.max(0, ...i.map((e) => e[1]))];
		};
		return {
			targeted: r,
			score: s,
			boundToken: c,
			sum: (t, n = !0) => t.reduce((t, r) => I(t, c(r, n && !!e.expandAttributes)), F),
			possible: (e) => !r || e[0] >= 0 && e[1] >= 0,
			rank: (e) => (t.length && n.length ? Math.min(...e) * 10 : 0) + e[0] + e[1],
			timeGain: (t) => {
				if (!t || e.kind !== "sentence") return F;
				let n = j.get(t);
				if (!n) return F;
				let r = s(n);
				return [Math.max(0, r[0]), Math.max(0, r[1])];
			}
		};
	}
	function* R(e, n, r, a) {
		let o = O(r), s = (e) => h(e, n).sort((e, t) => Number(o.has(t)) - Number(o.has(e))), y = L(r);
		function* C(t) {
			if (r.frameIds?.length && !r.frameIds.includes(t.id)) return;
			let n = _.get(t.verb_id);
			if (!l(n)) return;
			let o = t.roles.find((e) => e.role === "agent");
			if (e === "sentence" && (!o || o.case !== "nom" || o.preposition)) return;
			let u = t.roles.filter((e) => e.role !== "agent");
			if (e === "phrase" && !u.length) return;
			let h = new Map([...S.get(t.id)].map(([e, t]) => [e, s(t)])), g = u.map((e) => {
				let t = e.required ? [] : [{
					tokens: [],
					gain: F
				}], n = M(e.preposition);
				if (e.preposition && !n) return t;
				for (let r of h.get(e.role) || []) {
					let i = _.get(r), o = e.case === "none" && ["manner", "time"].includes(e.role) && w(i) ? [d(i, i.label, e.role)] : c(i) ? p(i).map((t) => f(i, e.case, e.role, t)) : [];
					o.length || a("role_missing_surface_form");
					for (let e of o) {
						if (!e) {
							a("role_missing_surface_form");
							continue;
						}
						let i = [...n ? [n] : [], e];
						t.push({
							tokens: i,
							id: r,
							gain: y.sum(i)
						});
					}
				}
				return y.targeted && t.sort((e, t) => y.rank(t.gain) - y.rank(e.gain) || x(e.id || "") - x(t.id || "")), t;
			});
			if (g.some((e) => !e.length)) {
				a("frame_missing_required_surface_form"), y.targeted || (yield null);
				return;
			}
			let C = Array.from({ length: g.length + 1 }, () => [0, 0]);
			for (let e = g.length - 1; e >= 0; e--) C[e] = I(C[e + 1], [Math.max(...g[e].map((e) => e.gain[0])), Math.max(...g[e].map((e) => e.gain[1]))]);
			let T = [], E = (e, t, n, r) => {
				let i = I(y.sum(e), y.timeGain(n));
				y.possible(I(i, C[0])) ? T.push({
					tokens: e,
					id: t,
					tense: n,
					number: r,
					gain: i
				}) : a("surface_prefix_density_pruned");
			};
			if (e === "phrase") {
				let e = d(n, n.label, "verb");
				e && E([e]);
			} else for (let e of h.get("agent") || []) {
				a("subject_candidates_checked");
				let t = _.get(e);
				if (c(t)) for (let r of p(t)) {
					let o = f(t, "nom", "agent", r);
					if (!o) {
						a("subject_missing_surface_form");
						continue;
					}
					let s = r === "plur" ? "3pl" : "3sg", c = i[t.gender || ""] || i[String(t.grammar?.gender || "")], l = r === "plur" ? "past_plur" : c ? "past_" + c : "", u = n.inflections?.["present_" + s], p = n.inflections?.["future_" + s], m = n.grammar?.aspect, h = m === "impf" || u === p && m !== "perf" ? void 0 : p, g = m === "perf" ? void 0 : u, _ = [
						["present", g],
						["past", l ? n.inflections?.[l] : void 0],
						["future", h]
					];
					for (let [t, i] of _) {
						let a = d(n, i, "verb");
						a && E([o, a], e, t, r);
					}
					if (!h && g && k.length === 1) {
						let t = d(k[0], k[0].inflections?.["future_" + s], "auxiliary"), i = d(n, n.label, "verb");
						t && i ? E([
							o,
							t,
							i
						], e, "future", r) : a("auxiliary_missing_surface_form");
					}
				}
			}
			y.targeted && T.sort((e, t) => y.rank(t.gain) - y.rank(e.gain));
			function* D(n, i, o, s, c, l, d) {
				if (i.length > (r.maxWords ?? 12)) a("prefix_length_pruned");
				else if (!y.possible(I(c, C[n]))) a("surface_prefix_density_pruned");
				else if (n === u.length) {
					if (e === "phrase" && !s) {
						y.targeted || (yield null);
						return;
					}
					let n = new Map(i.filter((e) => e.role !== "preposition").map((e) => [e.role, e.entryId]));
					if (!v.compatible(t.verb_id, t.constraints || [], n)) {
						a("semantic_incompatibility"), y.targeted || (yield null);
						return;
					}
					yield {
						kind: e,
						text: m(i, e),
						tokens: i,
						frameId: t.id,
						model: "frame",
						tense: l,
						number: d,
						relationIds: v.explain(t.verb_id, t.roles, t.constraints || [], n)
					};
				} else for (let e of g[n]) {
					if (a("participant_combinations_checked"), e.id && b(e.id, o)) {
						a("duplicate_participant"), y.targeted || (yield null);
						continue;
					}
					let r = I(c, e.gain);
					if (!y.possible(I(r, C[n + 1]))) {
						a("surface_prefix_density_pruned");
						continue;
					}
					let u = [...i, ...e.tokens];
					v.compatible(t.verb_id, t.constraints || [], new Map(u.filter((e) => e.role !== "preposition").map((e) => [e.role, e.entryId]))) ? yield* D(n + 1, u, e.id ? /* @__PURE__ */ new Set([...o, e.id]) : o, s + Number(!!e.id), r, l, d) : (a("semantic_incompatibility"), y.targeted || (yield null));
				}
			}
			for (let e of T) yield* D(0, e.tokens, new Set(e.id ? [e.id] : []), 0, e.gain, e.tense, e.number);
		}
		let T = h(t.frames, n).sort((e, t) => {
			let n = (e) => Number(o.has(e.verb_id)) + e.roles.filter((t) => (S.get(e.id)?.get(t.role) || []).some((e) => o.has(e))).length;
			return n(t) - n(e);
		});
		function* E() {
			if (!r.frameIds?.length) {
				if (e === "phrase") for (let t of h(A, n).sort((e, t) => Number(o.has(t.id)) - Number(o.has(e.id)))) for (let n of t.semanticFacts?.typicalAttributes || []) {
					let r = _.get(n.id), a = i[t.gender || ""] || i[String(t.grammar?.gender || "")];
					for (let n of p(t)) {
						let i = f(t, "nom", "noun", n), o = n === "plur", s = u(r) && (a || o) ? d(r, r.inflections?.[o ? "nomn_plur" : a + "_nomn_sing"], "attribute") : void 0;
						if (!i || !s) {
							yield null;
							continue;
						}
						let c = [s, i];
						yield {
							kind: e,
							text: m(c, e),
							tokens: c,
							model: "attribute"
						};
					}
				}
				if (r.includeGraphModels && g) {
					let r = t.frames.map((e) => _.get(e.verb_id)).find((e) => l(e) && e.label === "есть" && e.inflections?.present_3sg === "ест");
					for (let t of h(g.relations, n).sort((e, t) => Number(o.has(t.subject_id)) + Number(o.has(t.object_id)) - Number(o.has(e.subject_id)) - Number(o.has(e.object_id)))) {
						if (t.characteristicness && t.characteristicness !== "characteristic") continue;
						let n = _.get(t.subject_id), a = _.get(t.object_id);
						if (e === "phrase" && t.type === "typical_degree_of" && w(n) && u(a)) {
							let r = d(n, n.label, "degree"), i = d(a, a.label, "attribute");
							if (r && i) {
								let n = [r, i];
								yield {
									kind: e,
									text: m(n, e),
									tokens: n,
									model: "degree",
									relationIds: [t.id]
								};
							}
						} else if (e === "phrase" && t.type === "typical_manner_of" && w(n) && l(a)) {
							let r = d(n, n.label, "manner"), i = d(a, a.label, "verb");
							if (r && i) {
								let n = [r, i];
								yield {
									kind: e,
									text: m(n, e),
									tokens: n,
									model: "manner",
									relationIds: [t.id]
								};
							}
						} else if (c(n)) {
							if (e === "phrase" && ["part_of", "belongs_to"].includes(t.type) && c(a)) for (let r of p(n)) for (let i of p(a)) {
								let o = f(n, "nom", "part", r), s = f(a, "gen", "whole", i);
								if (!o || !s) {
									yield null;
									continue;
								}
								let c = [o, s];
								yield {
									kind: e,
									text: m(c, e),
									tokens: c,
									model: "part-whole",
									relationIds: [t.id]
								};
							}
							if (e === "phrase" && ["made_of", "made_from"].includes(t.type) && c(a)) for (let r of p(n)) for (let i of p(a)) {
								let o = f(n, "nom", "noun", r), s = M("из"), c = f(a, "gen", "material", i);
								if (!o || !s || !c) {
									yield null;
									continue;
								}
								let l = [
									o,
									s,
									c
								];
								yield {
									kind: e,
									text: m(l, e),
									tokens: l,
									model: "material",
									relationIds: [t.id]
								};
							}
							if (e === "sentence" && t.type === "is_a" && c(a)) {
								let r = f(n, "nom", "noun"), i = f(a, "nom", "whole"), o = n.grammar?.surface?.number, s = a.grammar?.surface?.number;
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
							if (e === "sentence" && t.type === "typically_has_property" && u(a)) for (let r of p(n)) {
								let o = f(n, "nom", "noun", r), s = r === "plur", c = i[n.gender || ""] || i[String(n.grammar?.gender || "")], l = s || c ? [a.inflections?.[s ? "nomn_plur" : c + "_nomn_sing"], a.inflections?.[s ? "short_plur" : "short_" + c]] : [];
								if (!o) yield null;
								else for (let n of new Set(l)) {
									let i = d(a, n, "attribute");
									if (!i) continue;
									let s = [o, i];
									yield {
										kind: e,
										text: m(s, e),
										tokens: s,
										model: "description",
										relationIds: [t.id],
										number: r
									};
								}
							}
							if (e === "sentence" && t.type === "typical_voice" && l(a)) {
								let r = f(n, "nom", "agent"), i = n.grammar?.surface?.number === "plur", o = d(a, a.inflections?.[i ? "present_3pl" : "present_3sg"], "verb");
								if (!r || !o) {
									yield null;
									continue;
								}
								let s = [r, o];
								yield {
									kind: e,
									text: m(s, e),
									tokens: s,
									model: "voice",
									relationIds: [t.id]
								};
							}
							if (e === "sentence" && t.type === "eats" && c(a) && l(r)) {
								let i = f(n, "nom", "agent"), o = n.grammar?.surface?.number === "plur", s = d(r, r.inflections?.[o ? "present_3pl" : "present_3sg"], "verb"), c = f(a, "acc", "food");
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
									text: m(l, e),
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
		if (y.targeted || r.diverse) {
			let e = [E(), ...T.map(C)];
			for (; e.length;) {
				let t = [];
				for (let n of e) {
					let e = !1;
					for (let t = 0; t < 8; t++) {
						let t = n.next();
						if (t.done) {
							e = !0;
							break;
						}
						yield t.value;
					}
					e || t.push(n);
				}
				e = t;
			}
		} else {
			for (let e of T) yield* C(e);
			yield* E();
		}
	}
	function* z(e, t) {
		if (yield e, e.kind === "sentence" && e.tense && !e.tokens.some((e) => e.role === "time" || e.role === "circumstance") && e.tokens.length < (t.maxWords ?? 12)) {
			let t = j.get(e.tense);
			if (t) {
				let n = [t, ...e.tokens];
				yield {
					...e,
					tokens: n,
					text: m(n, e.kind)
				};
			}
		}
		if (!t.expandAttributes || [
			"attribute",
			"classification",
			"description"
		].includes(e.model || "")) return;
		let n = t.maxWords ?? 12;
		function* r(t, i, a) {
			if (i.length + e.tokens.length - t > n) return;
			if (t === e.tokens.length) {
				a && (yield {
					...e,
					tokens: i,
					text: m(i, e.kind)
				});
				return;
			}
			let o = e.tokens[t];
			yield* r(t + 1, [...i, o], a);
			for (let e of P(o)) yield* r(t + 1, [
				...i,
				e,
				o
			], !0);
		}
		yield* r(0, [], !1);
	}
	return { generate(e) {
		let t = Math.max(0, Math.min(200, Math.floor(e.limit ?? 20))), n = Math.max(0, Math.min(2e4, Math.floor(e.maxAttempts ?? Math.max(500, t * 50)))), r = new Set(e.anchorIds || []), i = new Set((e.excludeSounds || []).map(o)), s = [...new Set([...e.targetSounds || [], ...e.targetSound ? [e.targetSound] : []].map(o))], c = (e.targetLetters || []).map(a), l = (e.excludeLetters || []).map(a), u = new Set((e.allowedLetters || []).map(a)), d = s.length > 0 || c.length > 0, f = d || e.diverse, p = {}, m = Symbol("speech work limit"), g = 0, v = !1, y = Math.max(1e3, Math.min(2e6, Math.floor(e.maxWork ?? Math.max(5e4, n * 50)))), b = (t, n = 1) => {
			if (e.diagnose && (p[t] = (p[t] || 0) + n), g += n, g > y) throw v = !0, m;
		}, x = [], S = /* @__PURE__ */ new Set(), C = /* @__PURE__ */ new Map(), w = 0, T = (e.seed ?? 0) | 0, E = () => (T = Math.imul(T, 1664525) + 1013904223 | 0, (T >>> 0) / 4294967296), D = Math.max(2, e.minWords ?? 2), O = Math.max(D, e.maxWords ?? 12), k = (t, n) => !t.length || (e.allTargets ? t.every(n) : t.some(n));
		if (!t || !n) return {
			items: x,
			attempts: w,
			shortfall: t
		};
		let A = L(e);
		try {
			outer: for (let o of R(e.kind, e.seed ?? 0, e, b)) if (!o) {
				if (b("missing_form_or_incompatible_candidate"), ++w >= n) break;
			} else if (!A.possible(I(A.sum(o.tokens), A.timeGain(o.tense)))) b("candidate_density_bound_pruned");
			else for (let p of z(o, e)) {
				w++;
				let o = p.tokens.flatMap((e) => e.label.trim().split(/\s+/).filter(Boolean).map((t) => ({
					label: t,
					t: e
				}))), m = a(p.text), h = o.length, g = o.filter((e) => e.t.role !== "preposition"), v = o.filter((e) => e.t.role === "preposition"), y = g.length, T = !r.size || p.tokens.some((e) => r.has(e.entryId)), A = (i.size === 0 || p.tokens.every((e) => e.phonemes?.length)) && p.tokens.every((e) => !e.phonemes?.some((e) => i.has(e))), j = (t, n) => t.label === t.t.label && !(!t.t.phonemes?.includes(n) || !t.t.eligibleSounds?.includes(n) || e.soundPosition && !t.t.sounds?.[n]?.some((t) => t.eligibility === "eligible" && t.position === e.soundPosition)), M = s.length ? g.filter((e) => s.some((t) => j(e, t))).length : void 0, N = c.length ? g.filter((e) => c.some((t) => a(e.label).includes(t))).length : void 0, P = s.length ? v.filter((e) => s.some((t) => j(e, t))).length : void 0, F = c.length ? v.filter((e) => c.some((t) => a(e.label).includes(t))).length : void 0, I = (P ?? 0) + (F ?? 0), L = k(s, (e) => o.some((t) => j(t, e))) && (M === void 0 || y > 0 && 10 * M >= 7 * y), R = k(c, (e) => o.some((t) => a(t.label).includes(e))) && (N === void 0 || y > 0 && 10 * N >= 7 * y) && !l.some((e) => o.some((t) => a(t.label).includes(e))) && (!u.size || o.every((e) => [...a(e.label)].filter((e) => /[а-яё]/u.test(e)).every((e) => u.has(e)))), z = d ? Math.min(M === void 0 ? 1 : M / Math.max(1, y), N === void 0 ? 1 : N / Math.max(1, y)) : 0, B = p.tokens.filter((e) => ![
					"preposition",
					"verb",
					"attribute"
				].includes(e.role)).map((e) => _.get(e.entryId)), V = (t) => !!t?.categories?.some((t) => t === e.category || t.startsWith(e.category + "/")), H = !e.category || (e.categoryScope === "all" ? B.length > 0 && B.every(V) : B.some(V)), U = e.maxAge === void 0 || p.tokens.filter((e) => e.role !== "preposition").every((t) => {
					let n = _.get(t.entryId), r = n?.formMaterials?.[t.label]?.acquisitionAge ?? n?.acquisitionAge;
					return typeof r == "number" && r <= e.maxAge;
				});
				if (b("surface_candidates"), h < D || h > O ? b("length_rejected") : T ? A ? L ? R ? !H || !U ? b("category_or_age_rejected") : S.has(m) ? b("duplicate_surface") : b("passes_filters_before_model_selection") : b("letter_rejected") : b("target_sound_density_rejected") : b("excluded_or_unknown_phonetics") : b("anchor_rejected"), (!e.modelIds?.length || e.modelIds.includes(p.model || "frame")) && h >= D && h <= O && T && A && L && R && H && U && !S.has(m)) {
					S.add(m);
					let e = d ? {
						...p,
						coverage: {
							words: y,
							...M === void 0 ? {} : { sounds: M },
							...N === void 0 ? {} : { letters: N },
							...v.length ? {
								prepositions: v.length,
								...P === void 0 ? {} : { prepositionSounds: P },
								...F === void 0 ? {} : { prepositionLetters: F }
							} : {}
						}
					} : p;
					if (!f) x.push(e);
					else {
						let n = +!!p.tokens.some((e) => {
							let t = _.get(e.entryId)?.speechName;
							return t && t.style !== "short";
						}), r = z + "|" + I + "|" + n + "|" + (p.tokens.find((e) => e.role === "verb")?.entryId || "nominal") + "|" + (p.frameId || p.model || "other") + "|" + (p.tense || "none"), i = C.get(r) || {
							items: [],
							count: 0,
							score: z,
							bonus: I,
							nameStyle: n
						};
						if (i.count++, i.items.length < t) i.items.push(e);
						else {
							let n = Math.floor(E() * i.count);
							n < t && (i.items[n] = e);
						}
						C.set(r, i);
					}
				}
				if (!f && x.length >= t || w >= n) break outer;
			}
		} catch (e) {
			if (e !== m) throw e;
		}
		if (f) {
			let n = [...new Map([...C.values()].map((e) => [e.score + "|" + e.bonus + "|" + e.nameStyle, {
				score: e.score,
				bonus: e.bonus,
				nameStyle: e.nameStyle
			}])).values()].sort((e, t) => t.score - e.score || t.bonus - e.bonus || e.nameStyle - t.nameStyle);
			for (let { score: r, bonus: i, nameStyle: a } of n) {
				let n = h([...C.values()].filter((e) => e.score === r && e.bonus === i && e.nameStyle === a), e.seed ?? 0).map((t) => h(t.items, e.seed ?? 0));
				for (let e = 0; x.length < t && n.some((t) => e < t.length); e++) for (let r of n) if (e < r.length && x.push(r[e]), x.length >= t) break;
				if (x.length >= t) break;
			}
		}
		return {
			items: x,
			attempts: w,
			shortfall: t - x.length,
			...e.diagnose ? { diagnostics: {
				...p,
				budget_exhausted: Number(w >= n),
				work_units: g,
				work_budget_exhausted: Number(v)
			} } : {}
		};
	} };
}
var _ = [
	["phonetics", 1],
	["morphology", 2],
	["semantics", 4],
	["translations", 8]
];
function v(e, t) {
	if (e.schema !== 1 || !Array.isArray(e.words)) throw Error("Invalid runtime index");
	if (!t.length) return e.words;
	let n = e.words.map((e) => ({ ...e })), r = new Map(n.map((e) => [e.id, e]));
	for (let n of t) {
		if (n.schema !== 1 || n.revision !== e.revision || !Array.isArray(n.rows)) throw Error("Runtime sections have different revisions");
		let t = /* @__PURE__ */ new Set();
		for (let e of n.rows) {
			let n = r.get(e.id);
			if (!n || t.has(e.id)) throw Error("Unknown or repeated runtime section ID");
			t.add(e.id), Object.assign(n, e);
		}
	}
	return n;
}
// src/library-loader.ts
function y(e) {
	if (!Array.isArray(e)) throw Error("Библиотека должна быть массивом.");
	let t = /* @__PURE__ */ new Set();
	for (let n of e) {
		if (!n || typeof n.id != "string" || !n.id || t.has(n.id) || typeof n.label != "string" || !Number.isFinite(n.weight) || !Array.isArray(n.opposition)) throw Error("Некорректная запись библиотеки.");
		t.add(n.id);
	}
	return e;
}
async function b(e, t) {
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
var x = /* @__PURE__ */ new Map();
function S(e) {
	let t = x.get(e);
	return t || (t = b(e).catch((t) => {
		throw x.delete(e), t;
	}), x.set(e, t)), t;
}
async function C(e, t, n = 15) {
	let r = new URL(".", e).href;
	try {
		let e = await S(r + "library-index.json"), i = await Promise.all(_.filter(([, e]) => n & e).map(async ([e]) => {
			let t = await S(r + "library-sections/" + e + ".json");
			if (t.section !== e) throw Error("Incorrect runtime section");
			return t;
		}));
		if (t?.aborted) throw new DOMException("Aborted", "AbortError");
		return y(v(e, i));
	} catch (n) {
		if (t?.aborted) throw n;
		return y(await b(e, t));
	}
}
async function w(e, t) {
	let n = await b(e, t);
	if (n?.schema !== "speech_frames_game_v1" || !Array.isArray(n.frames)) throw Error("Некорректные грамматические рамки.");
	return n;
}
// src/workshop-speech-worker.ts
var T = globalThis, E = "", D;
async function O(e) {
	let t = (t) => new URL(t, e).href, [n, r, i, a] = await Promise.all([
		C(t("../../library.json")),
		w(t("../../grammar-frames.json")),
		b(t("../../semantic-graph.json")),
		b(t("speech-preview.json"))
	]);
	if (a.version !== 1 || !/^[a-f0-9]{64}$/.test(a.source_sha256) || i.schema !== "semantic_game_graph_v1") throw Error("Некорректная версия речевого материала");
	let o = {
		canonical: g(n, r, i),
		candidate: null
	}, s = new Map(r.frames.map((e) => [e.id, e])), c = new Map(i.relations.map((e) => [e.id, e]));
	if (a.candidate) {
		for (let e of a.candidate.frames) s.set(e.id, e);
		for (let e of a.candidate.relations) c.set(e.id, e);
		if (s.size !== a.candidate.frameCount || c.size !== a.candidate.relationCount) throw Error("Несовместимые версии кандидата и библиотеки");
		o.candidate = g(n, {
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
T.onmessage = (e) => {
	let t = e.data;
	(async () => {
		try {
			(!D || E !== t.base || t.reload) && (E = t.base, D = O(t.base).catch((e) => {
				throw D = void 0, e;
			}));
			let e = await D;
			if (t.type === "init") {
				T.postMessage({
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
			T.postMessage({
				id: t.id,
				...r,
				items: i,
				source: e.preview.source_sha256,
				mode: t.mode
			});
		} catch (e) {
			T.postMessage({
				id: t.id,
				error: e instanceof Error ? e.message : String(e)
			});
		}
	})();
};
