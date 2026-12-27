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
function r(e) {
	return {
		text: e.text,
		unit: e.kind,
		source: {
			kind: "speech-constructor",
			entryIds: e.tokens.map((e) => e.entryId),
			frameId: e.frameId,
			model: e.model,
			relationIds: e.relationIds
		}
	};
}
var i = {
	nom: "nomn",
	gen: "gent",
	dat: "datv",
	acc: "accs",
	ins: "ablt",
	prep: "loct"
}, a = {
	м: "masc",
	ж: "femn",
	ср: "neut",
	masc: "masc",
	femn: "femn",
	neut: "neut"
}, o = (e) => e.normalize("NFC").toLocaleLowerCase("ru").replace(/\u0301/g, ""), s = (e) => [
	"й",
	"ч",
	"щ"
].includes(e) ? e + "'" : e, c = (e) => !!e && (e.weight > 0 || e.speechName?.usage === "child_speech_participant") && !e.dataDisputed && !e.aliasOf, l = (e) => c(e) && e.partOfSpeech === "noun", u = (e) => c(e) && e.partOfSpeech === "verb", d = (e) => c(e) && e.partOfSpeech === "adjective";
function f(e, t, n) {
	if (!t || !t.trim() || /\s/.test(t.trim())) return;
	let r = e.formMaterials?.[t];
	if (r?.dataDisputed) return;
	let i = o(t) === o(e.label), a = i ? e.sounds : r?.sounds, c = Object.fromEntries([...new Set(Object.keys(a || {}).map(s))].map((e) => [e, Object.entries(a || {}).filter(([t]) => s(t) === e).flatMap(([, e]) => e)])), l = Object.entries(c).filter(([, e]) => e.some((e) => e.eligibility === "eligible")).map(([e]) => e);
	return {
		entryId: e.id,
		label: t,
		role: n,
		phonemes: (i ? e.phonemes : r?.phonemes)?.map(s),
		eligibleSounds: l,
		sounds: c
	};
}
function p(e, t, n, r) {
	if (t === "none") return;
	let a = r || (e.grammar?.surface?.number === "plur" ? "plur" : "sing"), o = f(e, (n === "location" && t === "prep" && a === "sing" ? e.inflections?.loct2_sing : void 0) || e.inflections?.[i[t] + "_" + a], n);
	return o ? {
		...o,
		gramCase: t,
		number: a
	} : void 0;
}
function m(e) {
	if (e.speechName) return ["sing"];
	let t = e.grammar?.surface?.number === "plur" || !e.inflections?.nomn_sing && e.inflections?.nomn_plur ? "plur" : "sing";
	return e.autoQuantityAllowed === !0 && e.inflections?.nomn_sing && e.inflections?.nomn_plur ? [t, t === "sing" ? "plur" : "sing"] : [t];
}
function h(e, t) {
	let n = e.map((e) => e.label).join(" ");
	return t === "sentence" ? n.charAt(0).toLocaleUpperCase("ru") + n.slice(1) + "." : n;
}
function g(e, t) {
	let n = [...e], r = t | 0;
	for (let e = n.length - 1; e > 0; e--) {
		r = Math.imul(r, 1664525) + 1013904223 | 0;
		let t = (r >>> 0) % (e + 1);
		[n[e], n[t]] = [n[t], n[e]];
	}
	return n;
}
function _(e, t, r) {
	if (t.schema !== "speech_frames_game_v1" || !Array.isArray(t.frames)) throw Error("Некорректные грамматические рамки");
	let _ = new Map(e.map((e) => [e.id, e])), v = n(e, r), y = (e) => {
		let t = _.get(e);
		return t?.speechName ? "name-family:" + t.speechName.family : e;
	}, b = (e, t) => {
		if (t.has(e)) return !0;
		let n = _.get(e);
		return !!n?.speechName && [...t].some((t) => {
			let r = _.get(t);
			return !!r?.speechName && (y(t) === y(e) || o(r.label) === o(n.label));
		});
	}, x = (e) => _.get(e)?.speechName?.style === "short" ? 1 : _.get(e)?.speechName ? 2 : 0, S = new Map(t.frames.map((e) => [e.id, new Map(e.roles.map((t) => [t.role, v.resolve(e.verb_id, t)]))])), C = /* @__PURE__ */ new Map();
	for (let t of e) if (c(t) && t.partOfSpeech === "preposition") {
		let e = o(t.label);
		C.set(e, [...C.get(e) || [], t]);
	}
	let w = (e) => c(e) && e.partOfSpeech === "adverb", T = /* @__PURE__ */ new Map(), E = /* @__PURE__ */ new Map();
	function D(e, t, n) {
		let r = e.get(t) || /* @__PURE__ */ new Set();
		r.add(n), e.set(t, r);
	}
	for (let t of e.filter(c)) for (let e of [{
		label: t.label,
		sounds: t.sounds
	}, ...Object.values(t.formMaterials || {})]) {
		for (let [n, r] of Object.entries(e.sounds || {})) r.some((e) => e.eligibility === "eligible") && D(T, s(n), t.id);
		for (let n of new Set(o(e.label))) /[а-яё]/u.test(n) && D(E, n, t.id);
	}
	function O(e) {
		let t = /* @__PURE__ */ new Set();
		for (let n of [...e.targetSounds || [], ...e.targetSound ? [e.targetSound] : []]) for (let e of T.get(s(n)) || []) t.add(e);
		for (let n of e.targetLetters || []) for (let e of E.get(o(n)) || []) t.add(e);
		return t;
	}
	let k = e.filter((e) => e.partOfSpeech === "verb" && !e.dataDisputed && !e.aliasOf && o(e.label) === "быть" && !!(e.inflections?.future_3sg || e.inflections?.future_3pl)), A = e.filter((e) => l(e) && e.semanticFacts?.typicalAttributes?.length), j = /* @__PURE__ */ new Map();
	for (let [t, n] of [
		["past", "вчера"],
		["present", "сегодня"],
		["future", "завтра"]
	]) {
		let r = e.filter((e) => c(e) && o(e.label) === n), i = r.length === 1 ? f(r[0], n, "circumstance") : void 0;
		i && j.set(t, i);
	}
	function M(e) {
		if (!e) return;
		let t = C.get(o(e));
		return t?.length === 1 ? f(t[0], e, "preposition") : {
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
		let r = _.get(e.entryId), o = [];
		if (l(r) && e.gramCase && e.gramCase !== "none") {
			let n = e.number ? e.number === "plur" : r.grammar?.surface?.number === "plur", s = a[r.gender || ""] || a[String(r.grammar?.gender || "")], c = r.grammar?.animacy;
			if (n || s) {
				let a = i[e.gramCase], l = n ? a + "_plur" : s + "_" + a + "_sing";
				if (e.gramCase === "acc" && (n || s === "masc")) {
					if (c !== "anim" && c !== "inan") return N.set(t, o), o;
					l += "_" + c;
				}
				for (let e of r.semanticFacts?.typicalAttributes || []) {
					let t = _.get(e.id), n = d(t) ? f(t, t.inflections?.[l], "attribute") : void 0;
					n && o.push(n);
				}
			}
		}
		return N.set(t, o), o;
	}
	let F = [0, 0], I = (e, t) => [e[0] + t[0], e[1] + t[1]];
	function L(e) {
		let t = [...new Set([...e.targetSounds || [], ...e.targetSound ? [e.targetSound] : []].map(s))], n = (e.targetLetters || []).map(o), r = !!(t.length || n.length), i = (t, n) => !(!t.phonemes?.includes(n) || !t.eligibleSounds?.includes(n) || e.soundPosition && !t.sounds?.[n]?.some((t) => t.eligibility === "eligible" && t.position === e.soundPosition)), a = (e) => e.role === "preposition" ? F : [t.length ? t.some((t) => i(e, t)) ? 3 : -7 : 0, n.length ? n.some((t) => o(e.label).includes(t)) ? 3 : -7 : 0], c = (t, n = !!e.expandAttributes) => {
			let r = a(t);
			if (!n) return r;
			let i = P(t).map(a);
			return [r[0] + Math.max(0, ...i.map((e) => e[0])), r[1] + Math.max(0, ...i.map((e) => e[1]))];
		};
		return {
			targeted: r,
			score: a,
			boundToken: c,
			sum: (t, n = !0) => t.reduce((t, r) => I(t, c(r, n && !!e.expandAttributes)), F),
			possible: (e) => !r || e[0] >= 0 && e[1] >= 0,
			rank: (e) => (t.length && n.length ? Math.min(...e) * 10 : 0) + e[0] + e[1],
			timeGain: (t) => {
				if (!t || e.kind !== "sentence") return F;
				let n = j.get(t);
				if (!n) return F;
				let r = a(n);
				return [Math.max(0, r[0]), Math.max(0, r[1])];
			}
		};
	}
	function* R(e, n, i, o) {
		let s = O(i), c = (e) => g(e, n).sort((e, t) => Number(s.has(t)) - Number(s.has(e))), y = L(i);
		function* C(t) {
			if (i.frameIds?.length && !i.frameIds.includes(t.id)) return;
			let n = _.get(t.verb_id);
			if (!u(n)) return;
			let r = t.roles.find((e) => e.role === "agent");
			if (e === "sentence" && (!r || r.case !== "nom" || r.preposition)) return;
			let s = t.roles.filter((e) => e.role !== "agent");
			if (e === "phrase" && !s.length) return;
			let d = new Map([...S.get(t.id)].map(([e, t]) => [e, c(t)])), g = s.map((e) => {
				let t = e.required ? [] : [{
					tokens: [],
					gain: F
				}], n = M(e.preposition);
				if (e.preposition && !n) return t;
				for (let r of d.get(e.role) || []) {
					let i = _.get(r), a = e.case === "none" && ["manner", "time"].includes(e.role) && w(i) ? [f(i, i.label, e.role)] : l(i) ? m(i).map((t) => p(i, e.case, e.role, t)) : [];
					a.length || o("role_missing_surface_form");
					for (let e of a) {
						if (!e) {
							o("role_missing_surface_form");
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
				o("frame_missing_required_surface_form"), y.targeted || (yield null);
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
				}) : o("surface_prefix_density_pruned");
			};
			if (e === "phrase") {
				let e = f(n, n.label, "verb");
				e && E([e]);
			} else for (let e of d.get("agent") || []) {
				o("subject_candidates_checked");
				let t = _.get(e);
				if (l(t)) for (let r of m(t)) {
					let i = p(t, "nom", "agent", r);
					if (!i) {
						o("subject_missing_surface_form");
						continue;
					}
					let s = r === "plur" ? "3pl" : "3sg", c = a[t.gender || ""] || a[String(t.grammar?.gender || "")], l = r === "plur" ? "past_plur" : c ? "past_" + c : "", u = n.inflections?.["present_" + s], d = n.inflections?.["future_" + s], m = n.grammar?.aspect, h = m === "impf" || u === d && m !== "perf" ? void 0 : d, g = m === "perf" ? void 0 : u, _ = [
						["present", g],
						["past", l ? n.inflections?.[l] : void 0],
						["future", h]
					];
					for (let [t, a] of _) {
						let o = f(n, a, "verb");
						o && E([i, o], e, t, r);
					}
					if (!h && g && k.length === 1) {
						let t = f(k[0], k[0].inflections?.["future_" + s], "auxiliary"), a = f(n, n.label, "verb");
						t && a ? E([
							i,
							t,
							a
						], e, "future", r) : o("auxiliary_missing_surface_form");
					}
				}
			}
			y.targeted && T.sort((e, t) => y.rank(t.gain) - y.rank(e.gain));
			function* D(n, r, a, c, l, u, d) {
				if (r.length > (i.maxWords ?? 12)) o("prefix_length_pruned");
				else if (!y.possible(I(l, C[n]))) o("surface_prefix_density_pruned");
				else if (n === s.length) {
					if (e === "phrase" && !c) {
						y.targeted || (yield null);
						return;
					}
					let n = new Map(r.filter((e) => e.role !== "preposition").map((e) => [e.role, e.entryId]));
					if (!v.compatible(t.verb_id, t.constraints || [], n)) {
						o("semantic_incompatibility"), y.targeted || (yield null);
						return;
					}
					yield {
						kind: e,
						text: h(r, e),
						tokens: r,
						frameId: t.id,
						model: "frame",
						tense: u,
						number: d,
						relationIds: v.explain(t.verb_id, t.roles, t.constraints || [], n)
					};
				} else for (let e of g[n]) {
					if (o("participant_combinations_checked"), e.id && b(e.id, a)) {
						o("duplicate_participant"), y.targeted || (yield null);
						continue;
					}
					let i = I(l, e.gain);
					if (!y.possible(I(i, C[n + 1]))) {
						o("surface_prefix_density_pruned");
						continue;
					}
					let s = [...r, ...e.tokens];
					v.compatible(t.verb_id, t.constraints || [], new Map(s.filter((e) => e.role !== "preposition").map((e) => [e.role, e.entryId]))) ? yield* D(n + 1, s, e.id ? /* @__PURE__ */ new Set([...a, e.id]) : a, c + Number(!!e.id), i, u, d) : (o("semantic_incompatibility"), y.targeted || (yield null));
				}
			}
			for (let e of T) yield* D(0, e.tokens, new Set(e.id ? [e.id] : []), 0, e.gain, e.tense, e.number);
		}
		let T = g(t.frames, n).sort((e, t) => {
			let n = (e) => Number(s.has(e.verb_id)) + e.roles.filter((t) => (S.get(e.id)?.get(t.role) || []).some((e) => s.has(e))).length;
			return n(t) - n(e);
		});
		function* E() {
			if (!i.frameIds?.length) {
				if (e === "phrase") for (let t of g(A, n).sort((e, t) => Number(s.has(t.id)) - Number(s.has(e.id)))) for (let n of t.semanticFacts?.typicalAttributes || []) {
					let r = _.get(n.id), i = a[t.gender || ""] || a[String(t.grammar?.gender || "")];
					for (let n of m(t)) {
						let a = p(t, "nom", "noun", n), o = n === "plur", s = d(r) && (i || o) ? f(r, r.inflections?.[o ? "nomn_plur" : i + "_nomn_sing"], "attribute") : void 0;
						if (!a || !s) {
							yield null;
							continue;
						}
						let c = [s, a];
						yield {
							kind: e,
							text: h(c, e),
							tokens: c,
							model: "attribute"
						};
					}
				}
				if (i.includeGraphModels && r) {
					let i = t.frames.map((e) => _.get(e.verb_id)).find((e) => u(e) && e.label === "есть" && e.inflections?.present_3sg === "ест");
					for (let t of g(r.relations, n).sort((e, t) => Number(s.has(t.subject_id)) + Number(s.has(t.object_id)) - Number(s.has(e.subject_id)) - Number(s.has(e.object_id)))) {
						if (t.characteristicness && t.characteristicness !== "characteristic") continue;
						let n = _.get(t.subject_id), r = _.get(t.object_id);
						if (e === "phrase" && t.type === "typical_degree_of" && w(n) && d(r)) {
							let i = f(n, n.label, "degree"), a = f(r, r.label, "attribute");
							if (i && a) {
								let n = [i, a];
								yield {
									kind: e,
									text: h(n, e),
									tokens: n,
									model: "degree",
									relationIds: [t.id]
								};
							}
						} else if (e === "phrase" && t.type === "typical_manner_of" && w(n) && u(r)) {
							let i = f(n, n.label, "manner"), a = f(r, r.label, "verb");
							if (i && a) {
								let n = [i, a];
								yield {
									kind: e,
									text: h(n, e),
									tokens: n,
									model: "manner",
									relationIds: [t.id]
								};
							}
						} else if (l(n)) {
							if (e === "phrase" && ["part_of", "belongs_to"].includes(t.type) && l(r)) for (let i of m(n)) for (let a of m(r)) {
								let o = p(n, "nom", "part", i), s = p(r, "gen", "whole", a);
								if (!o || !s) {
									yield null;
									continue;
								}
								let c = [o, s];
								yield {
									kind: e,
									text: h(c, e),
									tokens: c,
									model: "part-whole",
									relationIds: [t.id]
								};
							}
							if (e === "phrase" && ["made_of", "made_from"].includes(t.type) && l(r)) for (let i of m(n)) for (let a of m(r)) {
								let o = p(n, "nom", "noun", i), s = M("из"), c = p(r, "gen", "material", a);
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
									text: h(l, e),
									tokens: l,
									model: "material",
									relationIds: [t.id]
								};
							}
							if (e === "sentence" && t.type === "is_a" && l(r)) {
								let i = p(n, "nom", "noun"), a = p(r, "nom", "whole"), o = n.grammar?.surface?.number, s = r.grammar?.surface?.number;
								if (!i || !a || o === "plur" && s !== "plur" || s === "plur" && o !== "plur") {
									yield null;
									continue;
								}
								let c = [i, a];
								yield {
									kind: e,
									text: i.label.charAt(0).toLocaleUpperCase("ru") + i.label.slice(1) + " — " + a.label + ".",
									tokens: c,
									model: "classification",
									relationIds: [t.id]
								};
							}
							if (e === "sentence" && t.type === "typically_has_property" && d(r)) for (let i of m(n)) {
								let o = p(n, "nom", "noun", i), s = i === "plur", c = a[n.gender || ""] || a[String(n.grammar?.gender || "")], l = s || c ? [r.inflections?.[s ? "nomn_plur" : c + "_nomn_sing"], r.inflections?.[s ? "short_plur" : "short_" + c]] : [];
								if (!o) yield null;
								else for (let n of new Set(l)) {
									let a = f(r, n, "attribute");
									if (!a) continue;
									let s = [o, a];
									yield {
										kind: e,
										text: h(s, e),
										tokens: s,
										model: "description",
										relationIds: [t.id],
										number: i
									};
								}
							}
							if (e === "sentence" && t.type === "typical_voice" && u(r)) {
								let i = p(n, "nom", "agent"), a = n.grammar?.surface?.number === "plur", o = f(r, r.inflections?.[a ? "present_3pl" : "present_3sg"], "verb");
								if (!i || !o) {
									yield null;
									continue;
								}
								let s = [i, o];
								yield {
									kind: e,
									text: h(s, e),
									tokens: s,
									model: "voice",
									relationIds: [t.id]
								};
							}
							if (e === "sentence" && t.type === "eats" && l(r) && u(i)) {
								let a = p(n, "nom", "agent"), o = n.grammar?.surface?.number === "plur", s = f(i, i.inflections?.[o ? "present_3pl" : "present_3sg"], "verb"), c = p(r, "acc", "food");
								if (!a || !s || !c) {
									yield null;
									continue;
								}
								let l = [
									a,
									s,
									c
								];
								yield {
									kind: e,
									text: h(l, e),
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
		if (y.targeted || i.diverse) {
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
					text: h(n, e.kind)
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
					text: h(i, e.kind)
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
		let t = Math.max(0, Math.min(200, Math.floor(e.limit ?? 20))), n = Math.max(0, Math.min(2e4, Math.floor(e.maxAttempts ?? Math.max(500, t * 50)))), r = new Set(e.anchorIds || []), i = new Set((e.excludeSounds || []).map(s)), a = new Set(e.excludedEntryIds), c = [...new Set([...e.targetSounds || [], ...e.targetSound ? [e.targetSound] : []].map(s))], l = (e.targetLetters || []).map(o), u = (e.excludeLetters || []).map(o), d = new Set((e.allowedLetters || []).map(o)), f = c.length > 0 || l.length > 0, p = f || e.diverse, m = {}, h = Symbol("speech work limit"), v = 0, y = !1, b = Math.max(1e3, Math.min(2e6, Math.floor(e.maxWork ?? Math.max(5e4, n * 50)))), x = (t, n = 1) => {
			if (e.diagnose && (m[t] = (m[t] || 0) + n), v += n, v > b) throw y = !0, h;
		}, S = [], C = /* @__PURE__ */ new Set(), w = /* @__PURE__ */ new Map(), T = 0, E = (e.seed ?? 0) | 0, D = () => (E = Math.imul(E, 1664525) + 1013904223 | 0, (E >>> 0) / 4294967296), O = Math.max(2, e.minWords ?? 2), k = Math.max(O, e.maxWords ?? 12), A = (t, n) => !t.length || (e.allTargets ? t.every(n) : t.some(n));
		if (!t || !n) return {
			items: S,
			attempts: T,
			shortfall: t
		};
		let j = L(e);
		try {
			outer: for (let s of R(e.kind, e.seed ?? 0, e, x)) if (!s) {
				if (x("missing_form_or_incompatible_candidate"), ++T >= n) break;
			} else if (!j.possible(I(j.sum(s.tokens), j.timeGain(s.tense)))) x("candidate_density_bound_pruned");
			else for (let m of z(s, e)) {
				T++;
				let s = m.tokens.flatMap((e) => e.label.trim().split(/\s+/).filter(Boolean).map((t) => ({
					label: t,
					t: e
				}))), h = o(m.text), g = s.length, v = s.filter((e) => e.t.role !== "preposition"), y = s.filter((e) => e.t.role === "preposition"), b = v.length, E = !r.size || m.tokens.some((e) => r.has(e.entryId)), j = !a.size || m.tokens.every((e) => !a.has(e.entryId)), M = (i.size === 0 || m.tokens.every((e) => e.phonemes?.length)) && m.tokens.every((e) => !e.phonemes?.some((e) => i.has(e))), N = (t, n) => t.label === t.t.label && !(!t.t.phonemes?.includes(n) || !t.t.eligibleSounds?.includes(n) || e.soundPosition && !t.t.sounds?.[n]?.some((t) => t.eligibility === "eligible" && t.position === e.soundPosition)), P = c.length ? v.filter((e) => c.some((t) => N(e, t))).length : void 0, F = l.length ? v.filter((e) => l.some((t) => o(e.label).includes(t))).length : void 0, I = c.length ? y.filter((e) => c.some((t) => N(e, t))).length : void 0, L = l.length ? y.filter((e) => l.some((t) => o(e.label).includes(t))).length : void 0, R = (I ?? 0) + (L ?? 0), z = A(c, (e) => s.some((t) => N(t, e))) && (P === void 0 || b > 0 && 10 * P >= 7 * b), B = A(l, (e) => s.some((t) => o(t.label).includes(e))) && (F === void 0 || b > 0 && 10 * F >= 7 * b) && !u.some((e) => s.some((t) => o(t.label).includes(e))) && (!d.size || s.every((e) => [...o(e.label)].filter((e) => /[а-яё]/u.test(e)).every((e) => d.has(e)))), V = f ? Math.min(P === void 0 ? 1 : P / Math.max(1, b), F === void 0 ? 1 : F / Math.max(1, b)) : 0, H = m.tokens.filter((e) => ![
					"preposition",
					"verb",
					"attribute"
				].includes(e.role)).map((e) => _.get(e.entryId)), U = (t) => !!t?.categories?.some((t) => t === e.category || t.startsWith(e.category + "/")), W = !e.category || (e.categoryScope === "all" ? H.length > 0 && H.every(U) : H.some(U)), G = e.maxAge === void 0 || m.tokens.filter((e) => e.role !== "preposition").every((t) => {
					let n = _.get(t.entryId), r = n?.formMaterials?.[t.label]?.acquisitionAge ?? n?.acquisitionAge;
					return typeof r == "number" && r <= e.maxAge;
				});
				if (x("surface_candidates"), g < O || g > k ? x("length_rejected") : E ? j ? M ? z ? B ? !W || !G ? x("category_or_age_rejected") : C.has(h) ? x("duplicate_surface") : x("passes_filters_before_model_selection") : x("letter_rejected") : x("target_sound_density_rejected") : x("excluded_or_unknown_phonetics") : x("entry_exclusion_rejected") : x("anchor_rejected"), (!e.modelIds?.length || e.modelIds.includes(m.model || "frame")) && g >= O && g <= k && E && j && M && z && B && W && G && !C.has(h)) {
					C.add(h);
					let e = f ? {
						...m,
						coverage: {
							words: b,
							...P === void 0 ? {} : { sounds: P },
							...F === void 0 ? {} : { letters: F },
							...y.length ? {
								prepositions: y.length,
								...I === void 0 ? {} : { prepositionSounds: I },
								...L === void 0 ? {} : { prepositionLetters: L }
							} : {}
						}
					} : m;
					if (!p) S.push(e);
					else {
						let n = +!!m.tokens.some((e) => {
							let t = _.get(e.entryId)?.speechName;
							return t && t.style !== "short";
						}), r = V + "|" + R + "|" + n + "|" + (m.tokens.find((e) => e.role === "verb")?.entryId || "nominal") + "|" + (m.frameId || m.model || "other") + "|" + (m.tense || "none"), i = w.get(r) || {
							items: [],
							count: 0,
							score: V,
							bonus: R,
							nameStyle: n
						};
						if (i.count++, i.items.length < t) i.items.push(e);
						else {
							let n = Math.floor(D() * i.count);
							n < t && (i.items[n] = e);
						}
						w.set(r, i);
					}
				}
				if (!p && S.length >= t || T >= n) break outer;
			}
		} catch (e) {
			if (e !== h) throw e;
		}
		if (p) {
			let n = [...new Map([...w.values()].map((e) => [e.score + "|" + e.bonus + "|" + e.nameStyle, {
				score: e.score,
				bonus: e.bonus,
				nameStyle: e.nameStyle
			}])).values()].sort((e, t) => t.score - e.score || t.bonus - e.bonus || e.nameStyle - t.nameStyle);
			for (let { score: r, bonus: i, nameStyle: a } of n) {
				let n = g([...w.values()].filter((e) => e.score === r && e.bonus === i && e.nameStyle === a), e.seed ?? 0).map((t) => g(t.items, e.seed ?? 0));
				for (let e = 0; S.length < t && n.some((t) => e < t.length); e++) for (let r of n) if (e < r.length && S.push(r[e]), S.length >= t) break;
				if (S.length >= t) break;
			}
		}
		return {
			items: S,
			attempts: T,
			shortfall: t - S.length,
			...e.diagnose ? { diagnostics: {
				...m,
				budget_exhausted: Number(T >= n),
				work_units: v,
				work_budget_exhausted: Number(y)
			} } : {}
		};
	} };
}
// src/material-types.ts
function v(e) {
	return e.textMaterial?.unit ?? (e.materialKind === "letters" ? "letter" : e.materialKind === "syllables" ? "syllable" : void 0);
}
// src/material-difficulty-profile.ts
var y = (e) => e.materialDifficulty ?? 6, b = [
	[2, 4],
	[3, 5],
	[4, 7],
	[5, 9],
	[7, Infinity]
], x = [..."абвгдеёжзийклмнопрстуфхцчшщъыьэюя"], S = (e) => {
	let t = y(e), n = e.mode === "reading" && t < 6 ? b[Math.min(4, t - 1)] : [1, Infinity], r = e.mode === "reading" && t <= 2;
	return {
		available: x,
		required: [],
		min: n[0],
		max: n[1],
		excludeClusters: r,
		withoutVowelReduction: r,
		withoutConsonantChanges: r,
		splitSyllables: e.mode === "reading" && t <= 3,
		...e.reading,
		...t > 2 ? { withoutConsonantChanges: !1 } : {}
	};
};
function C(e) {
	return e.mode === "reading" || (e.additional || []).some((e) => C(e.learning));
}
var w = "АЕЁИОУЫЭЮЯ", T = /* @__PURE__ */ new Set(/* @__PURE__ */ "БЛ.БР.ВЗ.ВЛ.ВН.ВР.ГЛ.ГН.ГР.ДВ.ДР.ЖД.ЗВ.ЗД.ЗЛ.ЗН.КВ.КЛ.КР.ПЛ.ПР.СВ.СЛ.СМ.СН.СП.СТ.СТВ.СТЛ.СТН.СТР.ТВ.ТР.ФЛ.ФР.ХВ.ХЛ.ХР.ЧТ.ШЛ.ШН.СКВ.СКЛ.СКР.СПЛ.СПР.ВСТ.ВСТР".split("."));
function E(e, t, n) {
	let r = t + 1, i = e.slice(r, n);
	if (i.length === 0) return n;
	let a = i.lastIndexOf("Ъ");
	if (a !== -1) return r + a + 1;
	let o = i.lastIndexOf("Ь");
	if (o !== -1) return o === i.length - 1 ? r : r + o + 1;
	let s = i.lastIndexOf("Й");
	if (s !== -1) return r + s + 1;
	if (i.length === 1) return r;
	for (let e = 0; e < i.length - 1; e++) if (T.has(i.slice(e).join(""))) return r + e;
	return n - 1;
}
function D(e) {
	let t = [...e], n = t.flatMap((e, t) => e === "́" ? [] : [{
		char: e.toLocaleUpperCase("ru"),
		index: t
	}]), r = n.map((e) => e.char), i = r.flatMap((e, t) => w.includes(e) ? [t] : []);
	if (i.length < 2) return e;
	let a = new Set(i.slice(0, -1).map((e, t) => n[E(r, e, i[t + 1])].index));
	return t.map((e, t) => (a.has(t) ? "-" : "") + e).join("");
}
function O(e, t) {
	if (!C(t) && !t.reading?.splitSyllables) return e;
	let n = e.toLocaleUpperCase("ru");
	return S(t).splitSyllables ? n.replace(/[А-ЯЁ\u0301]+/g, D) : n;
}
function k(e, t, n) {
	let r = typeof e == "string" ? {
		...n?.textMaterial,
		text: e
	} : e, { text: i } = r, a = t ? O(i, t) : i, o = r.unit ?? (n ? v(n) : void 0), s = a !== i && a !== i.toLocaleUpperCase("ru");
	return {
		...r,
		kind: "text",
		text: a,
		unit: o,
		variant: s ? "syllable-split" : void 0
	};
}
var A = [
	["phonetics", 1],
	["morphology", 2],
	["semantics", 4],
	["translations", 8]
];
function j(e, t) {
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
function M(e) {
	if (!Array.isArray(e)) throw Error("Библиотека должна быть массивом.");
	let t = /* @__PURE__ */ new Set();
	for (let n of e) {
		if (!n || typeof n.id != "string" || !n.id || t.has(n.id) || typeof n.label != "string" || !Number.isFinite(n.weight) || !Array.isArray(n.opposition)) throw Error("Некорректная запись библиотеки.");
		t.add(n.id);
	}
	return e;
}
async function N(e, t) {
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
var P = /* @__PURE__ */ new Map();
function F(e) {
	let t = P.get(e);
	return t || (t = N(e).catch((t) => {
		throw P.delete(e), t;
	}), P.set(e, t)), t;
}
async function I(e, t, n = 15) {
	let r = new URL(".", e).href;
	try {
		let e = await F(r + "library-index.json"), i = await Promise.all(A.filter(([, e]) => n & e).map(async ([e]) => {
			let t = await F(r + "library-sections/" + e + ".json");
			if (t.section !== e) throw Error("Incorrect runtime section");
			return t;
		}));
		if (t?.aborted) throw new DOMException("Aborted", "AbortError");
		return M(j(e, i));
	} catch (n) {
		if (t?.aborted) throw n;
		return M(await N(e, t));
	}
}
async function L(e, t) {
	let n = await N(e, t);
	if (n?.schema !== "speech_frames_game_v1" || !Array.isArray(n.frames)) throw Error("Некорректные грамматические рамки.");
	return n;
}
async function R(e, t) {
	let n = await N(e, t);
	if (n?.schema !== "semantic_game_graph_v1" || !Array.isArray(n.relations)) throw Error("Некорректный граф речевого материала.");
	return n;
}
// src/workshop-speech-worker.ts
var z = globalThis, B = "", V;
async function H(e) {
	let t = (t) => new URL(t, e).href, [n, r, i, a] = await Promise.all([
		I(t("../../library.json")),
		L(t("../../grammar-frames.json")),
		R(t("../../semantic-graph.json")),
		N(t("speech-preview.json"))
	]);
	if (a.version !== 1 || !/^[a-f0-9]{64}$/.test(a.source_sha256)) throw Error("Некорректная версия речевого материала");
	let o = {
		canonical: _(n, r, i),
		candidate: null
	}, s = new Map(r.frames.map((e) => [e.id, e])), c = new Map(i.relations.map((e) => [e.id, e]));
	if (a.candidate) {
		for (let e of a.candidate.frames) s.set(e.id, e);
		for (let e of a.candidate.relations) c.set(e.id, e);
		if (s.size !== a.candidate.frameCount || c.size !== a.candidate.relationCount) throw Error("Несовместимые версии кандидата и библиотеки");
		o.candidate = _(n, {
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
z.onmessage = (e) => {
	let t = e.data;
	(async () => {
		try {
			(!V || B !== t.base || t.reload) && (B = t.base, V = H(t.base).catch((e) => {
				throw V = void 0, e;
			}));
			let e = await V;
			if (t.type === "init") {
				z.postMessage({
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
			let i = n.generate(t.options), a = i.items.map((n) => ({
				...n,
				display: k(r(n)),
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
			z.postMessage({
				id: t.id,
				...i,
				items: a,
				source: e.preview.source_sha256,
				mode: t.mode
			});
		} catch (e) {
			z.postMessage({
				id: t.id,
				error: e instanceof Error ? e.message : String(e)
			});
		}
	})();
};
