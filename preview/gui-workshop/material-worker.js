// src/sound-selection.ts
var e = (e) => ({
	positions: e === "search" ? [
		"начало",
		"середина",
		"конец"
	] : [
		"начало",
		"середина",
		"конец",
		"после согласного",
		"перед согласным"
	],
	clusters: null,
	clusterDirections: ["before", "after"],
	atLeastTwo: !1,
	searchClusters: "any"
}), t = (e) => !!(e.before || e.after), n = (e) => e.eligibility === void 0 || e.eligibility === "eligible";
function r(e, n, r) {
	if (!t(e)) return !1;
	let i = r.clusterDirections || ["before", "after"], a = (e.before && i.includes("before") ? [e.before + n] : []).concat(e.after && i.includes("after") ? [n + e.after] : []);
	return a.length === 0 ? !1 : r.clusters === null || a.some((e) => r.clusters.includes(e));
}
var i = {
	б: "п",
	п: "б",
	в: "ф",
	ф: "в",
	г: "к",
	к: "г",
	д: "т",
	т: "д",
	ж: "ш",
	ш: "ж",
	з: "с",
	с: "з"
}, a = (e) => e.replace(/'/g, ""), o = (e) => {
	let t = i[a(e)];
	return t ? t + (e.endsWith("'") ? "'" : "") : null;
}, s = (e) => "бвгдзклмнпрстфх".includes(a(e)) ? e.endsWith("'") ? a(e) : e + "'" : null, c = (e) => e.eligibility === "letter_sound_mismatch" && e.alignment === "aligned" && !!e.letter;
function l(e, t, r) {
	let i = [];
	for (let a of e.sounds?.[t] || []) n(a) ? i.push({
		sound: t,
		occurrence: a
	}) : r.allowAssimilation && a.eligibility === "before_soft_consonant" ? i.push({
		sound: t,
		occurrence: a,
		alternative: "assimilation"
	}) : r.allowLetterMismatch && c(a) && i.push({
		sound: t,
		occurrence: a,
		alternative: "heard"
	});
	let l = s(t);
	if (r.allowAssimilation && l) for (let n of e.sounds?.[l] || []) n.eligibility === "before_soft_consonant" && n.alignment === "aligned" && n.letter === a(t) && i.push({
		sound: l,
		occurrence: n,
		alternative: "assimilation"
	});
	let u = o(t);
	if (r.allowWrittenTarget && u) for (let n of e.sounds?.[u] || []) c(n) && n.letter === a(t) && i.push({
		sound: u,
		occurrence: n,
		alternative: "written"
	});
	return i;
}
var u = (e) => [
	"automation",
	"differentiation",
	"reading"
].includes(e.mode) && e.sounds.length > 0, d = (e, t, n) => Math.max(e.sounds?.[t]?.length || 0, l(e, t, n).length);
function f(e, n, r) {
	return !(r.repeatPreference === "exclude" && d(e, n, r) > 1 || r.clusterPreference === "exclude" && [...e.sounds?.[n] || [], ...l(e, n, r).map((e) => e.occurrence)].some(t));
}
function p(t, n) {
	return n.sounds.filter((r) => d(t, r, n.rules[r] || e(n.mode)) > 0).length;
}
function m(t, n) {
	if (t.syllableParts?.length) return Math.max(...t.syllableParts.map((e) => m(e, n)));
	if (!u(n)) return 1;
	let i = 0;
	for (let a of n.sounds) {
		let o = n.rules[a] || e(n.mode), s = l(t, a, o);
		o.repeatPreference === "prefer" && s.length > 1 && i++, o.clusterPreference === "prefer" && s.some((e) => r(e.occurrence, e.sound, o)) && i++;
	}
	return n.sharedSoundPreference === "prefer" && p(t, n) > 1 && i++, 1 + Math.min(3, i);
}
function h(n, i, a) {
	if (n.syllableParts?.length) return n.syllableParts.some((e) => h(e, i, a));
	let o = a.mode === "search", s = a.rules[i] || e(a.mode);
	if (o && a.searchTarget === "letter") {
		let e = n.letters?.[i] || [];
		return s.atLeastTwo && e.length < 2 ? !1 : e.some((e) => s.positions.includes(e.position || ""));
	}
	let c = n.sounds?.[i] || [], u = o ? c.map((e) => ({
		sound: i,
		occurrence: e
	})) : l(n, i, s);
	return s.repeatPreference === void 0 && s.atLeastTwo && u.length < 2 || s.repeatPreference === void 0 && s.excludeMultiple && c.length >= 2 || !o && !f(n, i, s) ? !1 : o ? u.some(({ occurrence: e }) => !(!s.positions.includes(e.position) || s.searchClusters === "only" && !t(e) || s.searchClusters === "without" && t(e) || s.searchClusters === "only" && !r(e, i, s))) : u.some(({ sound: e, occurrence: n }) => t(n) ? (s.positions.includes("стечения") || s.positions.includes("после согласного") && !!n.before || s.positions.includes("перед согласным") && !!n.after) && r(n, e, s) : s.positions.includes(n.position));
}
function g(e, t) {
	return e.syllableParts?.length && e.syllableParts.some((e) => g(e, t)) || e.phonemes?.includes(t) || (e.sounds?.[t]?.length || 0) > 0 ? !0 : !t.endsWith("'") && !!e.sounds?.[t + "'"]?.some((e) => e.eligibility === "before_soft_consonant");
}
// src/settings/topic-navigation.ts
function _(e) {
	let t = [...new Set(e)];
	return t.filter((e) => !t.some((t) => t !== e && t.startsWith(e + "/")));
}
function v(e, t, n = !1) {
	return n ? _(e || []).some((e) => t.includes(e)) : (e || []).some((e) => t.some((t) => e === t || e.startsWith(t + "/")));
}
// src/query-constraints.ts
function y(e, t, n) {
	switch (t.kind) {
		case "and": return t.children.every((t) => y(e, t, n));
		case "or":
		case "coverage": return t.children.some((t) => y(e, t, n));
		case "not": return t.child.kind === "sound" ? !!e.phonemes && !g(e, t.child.value) : !y(e, t.child, n);
		case "topic": return v(e.categories, t.paths, !0);
		case "sound": return h(e, t.value, n);
		case "letter": return e.label.toLowerCase().includes(t.value);
		case "soundPosition": return (e.sounds?.[t.sound] || []).some((e) => e.position === t.position);
		case "soundCluster": return (e.sounds?.[t.sound] || []).some((e) => !!(e.cluster || e.before || e.after) === t.value);
		case "structureType": return e.type === t.value;
		case "syllableCount": return e.syllableCount === t.value;
	}
}
// src/syllable-structure.ts
function ee(e) {
	let t = e.toLowerCase().replaceAll("́", "");
	if (!/^[а-яё]+$/.test(t) || (t.match(/[аеёиоуыэюя]/g)?.length ?? 0) < 5) return -1;
	let n = t.replace(/[ьъ]/g, "").match(/[бвгджзйклмнпрстфхцчшщ]{2,}/g)?.length ?? 0, r = !/[аеёиоуыэюя]$/.test(t);
	return n >= 2 ? 4 : n ? r ? 3 : 2 : +!!r;
}
// src/material-types.ts
var b = [
	"outline",
	"silhouette",
	"noise"
], x = {
	sound: [
		"positions",
		"sounds",
		"school"
	],
	syllable: ["count", "stress"]
};
function te(e) {
	return e.textMaterial?.unit ?? (e.materialKind === "letters" ? "letter" : e.materialKind === "syllables" ? "syllable" : void 0);
}
function S(e) {
	let t = te(e);
	return t === "letter" ? "letters" : t === "syllable" ? "syllables" : void 0;
}
// src/speech-difficulty.ts
var C = /* @__PURE__ */ new Set([
	"а",
	"о",
	"у",
	"ы",
	"э",
	"и"
]), w = (e) => e.toLocaleLowerCase("ru").replace(/[’ь]/g, "'").replace(/^[йчщ]$/u, (e) => e + "'"), T = /* @__PURE__ */ new Set([
	"с",
	"с'",
	"з",
	"з'",
	"л'"
]), ne = /* @__PURE__ */ new Set([
	"ц",
	"ш",
	"ж",
	"ч'",
	"щ'",
	"л"
]), re = /* @__PURE__ */ new Set(["р", "р'"]);
function E(e) {
	let t = w(e);
	return re.has(t) ? 4 : ne.has(t) ? 3 : T.has(t) ? 2 : 1;
}
function ie(e) {
	let t = [[]];
	for (let n of e) n === " " || n === "-" ? t.at(-1).length && t.push([]) : t.at(-1).push(w(n));
	let n = t.filter((e) => e.length).map((e) => {
		let t = e.filter((e) => C.has(e)).length;
		if (!t) return null;
		let n = 0, r = [];
		for (let t of [...e, "а"]) C.has(t) ? (n > 1 && r.push(n), n = 0) : n++;
		let i = !C.has(e.at(-1)), a = r.length, o = r.some((e) => e >= 3);
		return a ? t >= 5 ? 5 : t === 4 ? a === 1 && !o ? 4 : 5 : t === 3 ? o || a >= 3 ? 5 : a === 1 && !i ? 3 : 4 : o ? a >= 2 ? 5 : 4 : a === 1 ? 3 : a === 2 ? 4 : 5 : t <= 2 && !i ? 1 : t <= 2 || t === 3 && !i ? 2 : t === 3 ? 3 : 4;
	});
	return !n.length || n.some((e) => e === null) ? null : Math.max(...n.map((e) => e));
}
function ae(e, t = []) {
	if (!e.phonemes?.length) return null;
	let n = e.phonemes.map(w), r = new Set(t.map(w)), i = ie(n);
	if (i === null) return null;
	let a = n.filter((e) => e !== " " && e !== "-" && !r.has(e)), o = Math.max(1, ...a.map(E)), s = n.filter((e) => r.has(e)).length, c = a.filter((e) => E(e) > 1).length;
	return Math.min(5, Math.max(o, i) + +(s >= 2 || c >= 2));
}
function oe(e) {
	return e === "prototype" ? 1 : e === "typical" || e === void 0 ? 2 : e === "atypical" ? 4 : e === "conditional" ? 5 : 2;
}
function se(e, t) {
	let n = e.categoryTypicality;
	if (!n) return null;
	let r = t.categoryPaths?.length ? t.categoryPaths : t.topics?.length ? t.topics : [];
	if (!r.length) return null;
	let i = Object.entries(n).filter(([e]) => r.some((t) => e === t || e.startsWith(t + "/")));
	return i.length ? Math.min(...i.map(([, e]) => oe(e))) : null;
}
function ce(e, t) {
	let n = t.materialDifficulty;
	if (!n || t.selectionMode === "approved" || n >= 5) return !0;
	if (t.mode === "automation" || t.mode === "differentiation") {
		let r = ae(e, t.sounds);
		return r !== null && r <= n;
	}
	if (t.mode === "lexical") {
		let r = se(e, t);
		return r === null || r <= n;
	}
	return !0;
}
// src/reading-phenomena.ts
var le = "аэоуыиеёюя", ue = "бвгджзйклмнпрстфхцчшщ";
function de(e, t) {
	if (!t?.length) return null;
	let n = [...e.toLocaleLowerCase("ru").replace(/\u0301/g, "")], r = t.map((e) => e.replace(/[’']/g, "")), i = n.filter((e) => le.includes(e)), a = r.filter((e) => "аэоуыи".includes(e)), o = {
		е: "э",
		ё: "о",
		ю: "у",
		я: "а"
	}, s = i.length !== a.length || i.some((e, t) => "оея".includes(e) && (o[e] || e) !== a[t]), c = n.filter((e, t) => "еёюя".includes(e) && (t === 0 || le.includes(n[t - 1]) || "ьъ".includes(n[t - 1]))).length, l = r.filter((e) => ue.includes(e)).filter((e) => e === "й" && c ? (c--, !1) : !0), u = n.filter((e) => ue.includes(e));
	return {
		vowelReduction: s,
		consonantChange: l.length !== u.length || u.some((e, t) => e !== l[t])
	};
}
// src/material-difficulty-profile.ts
var D = (e) => e.materialDifficulty ?? 6, fe = [
	[2, 4],
	[3, 5],
	[4, 7],
	[5, 9],
	[7, Infinity]
], pe = {
	VV: 1,
	CV: 1,
	VC: 2,
	CVC: 3,
	VCV: 3,
	CCV: 4,
	VCC: 4,
	CCCV: 5,
	CCVC: 5,
	CVCC: 5,
	VCCC: 5
};
function me(e) {
	let t = S(e);
	if (t === "letters") return 1;
	if (t === "syllables") return pe[e.syllablePattern || ""] ?? 5;
	let n = [...e.label.normalize("NFC").replace(/\u0301/g, "")].length, r = e.readingPhenomena ?? de(e.label, e.phonemes), i = /[бвгджзйклмнпрстфхцчшщ]{2}/iu.test(e.label);
	return n <= 4 && !i && r && !r.vowelReduction && !r.consonantChange ? 1 : n <= 5 && !i && r && !r.vowelReduction && !r.consonantChange ? 2 : n >= 7 && (n >= 10 || /[бвгджзйклмнпрстфхцчшщ]{3}/iu.test(e.label) || i && r?.consonantChange && r?.vowelReduction) ? 5 : n <= 7 ? 3 : n <= 9 ? 4 : 5;
}
function he(e) {
	let t = e.acquisitionAge, n = typeof t == "number" && Number.isFinite(t) ? t <= 3 ? 1 : t <= 5 ? 2 : t <= 7 ? 3 : t <= 12 ? 4 : 5 : 1, r = e.weight >= 75 ? 1 : e.weight >= 55 ? 2 : e.weight >= 35 ? 3 : e.weight >= 15 ? 4 : 5;
	return Math.max(n, r);
}
function ge(e, t) {
	return Math.max(he(e), se(e, t) ?? 1);
}
function O(e, t) {
	let n = D(t);
	if (n === 6 || t.selectionMode === "approved") {
		let { selectionProfile: n, selectionManual: r, ...i } = e;
		return t.selectionMode === "approved" ? {
			...i,
			selectionManual: !0
		} : i;
	}
	let r = [t, ...(t.additional || []).map((e) => e.learning)], i = r.filter((e) => e.mode === "automation" || e.mode === "differentiation"), a = r.filter((e) => e.mode === "lexical"), o = r.some((e) => e.mode === "reading"), s = [];
	e.exercise && e.selectionProfile?.level === n && s.push(e.selectionProfile.band);
	let c = !S(e) && !e.mathBand && !["math"].includes(t.mode);
	c && s.push(he(e));
	for (let t of i) s.push(ae(e, t.sounds) ?? 5);
	for (let t of a) s.push(ge(e, t));
	return o && s.push(me(e)), c && t.mode === "exercise" && t.categoryPaths?.length && s.push(se(e, t) ?? 1), c && t.mode === "exercise" && [
		"sound-analysis",
		"sound-count",
		"first-sound",
		"last-sound",
		"hard-soft",
		"voiced-voiceless",
		"sound-presence",
		"stressed-vowel",
		"syllable-count",
		"syllable-schema",
		"same-first",
		"same-last"
	].includes(t.exercise?.task || "") && s.push(ie(e.phonemes || []) ?? 5), r.some((e) => e.mode === "structure") && s.push(e.phonemes?.length ? ie(e.phonemes) ?? 5 : 5), e.mathBand && s.push(e.mathBand), s.length ? {
		...e,
		selectionManual: void 0,
		selectionProfile: {
			level: n,
			band: Math.max(...s),
			lexical: !i.length && !o && (a.length > 0 || t.mode === "any" || t.mode === "exercise" && !e.mathBand)
		}
	} : e;
}
// src/schema-presentation.ts
function _e(e) {
	let t = e.replace(/[’']/g, "");
	return t && "аэоуыи".includes(t) ? "vowel" : e !== t || [
		"ч",
		"щ",
		"й"
	].includes(t) ? "soft" : "hard";
}
function ve({ count: e, variant: t, stress: n }) {
	return t !== "count" && n !== void 0 && Number.isInteger(n) && n >= 1 && n <= e ? n : void 0;
}
({ ...x }), [...b];
// src/material-policy.ts
function ye(e) {
	return !e.speechName && !e.aliasOf && !e.dataDisputed;
}
function be(e) {
	return ye(e) && Number.isFinite(e.weight) && e.weight > 0;
}
function xe(e) {
	return e.phonemes === null ? !0 : e.phonemes ? e.phonemes.some((e) => [
		"р'",
		"л",
		"л'",
		"й",
		"й'"
	].includes(e)) : e.opposition.length > 0;
}
function Se(e, t = !1) {
	return t ? e.taskWeights?.lexical_topic ?? e.weight : e.weight;
}
function Ce(e) {
	let t = /* @__PURE__ */ new Map();
	for (let n of e) {
		let e = n.label.normalize("NFC").toLowerCase(), r = t.get(e);
		(!r || n.selectionProfile && r.selectionProfile && n.selectionProfile.band < r.selectionProfile.band) && t.set(e, n);
	}
	return [...t.values()];
}
// src/material-eligibility.ts
var k = (e) => {
	let t = e.selectionProfile;
	return !t || (!!S(e) || !!e.mathBand || t.level >= 5 || typeof e.acquisitionAge == "number" && Number.isFinite(e.acquisitionAge) && e.acquisitionAge <= [
		3,
		5,
		7,
		12
	][t.level - 1]) && t.band <= Math.min(5, t.level + 1);
};
function A(e, t) {
	let n = O(e, t);
	return ye(n) && (t.selectionMode === "approved" || be(n)) && k(n) ? n : null;
}
function j(e, t) {
	if (t === e.label) return e;
	let n = e.formMaterials?.[t];
	return {
		...e,
		...n,
		label: t,
		phonemes: n?.phonemes ?? null,
		sounds: n?.sounds,
		letters: n?.letters,
		stressSyllable: void 0,
		stressedVowel: void 0,
		readingPhenomena: void 0,
		syllableCount: n?.syllableCount,
		type: null,
		selectionProfile: void 0
	};
}
function we(e, t, n) {
	let r = [e, ...t].map((e) => A(e, n));
	if (r.some((e) => !e)) return null;
	let i = r.flatMap((e) => e?.selectionProfile ? [e.selectionProfile] : []).reduce((e, t) => !e || t.band > e.band ? t : e, void 0), a = r.flatMap((e) => typeof e?.acquisitionAge == "number" ? [e.acquisitionAge] : []);
	return {
		...r[0],
		weight: Math.min(...r.map((e) => e.weight)),
		...a.length ? { acquisitionAge: Math.max(...a) } : {},
		...i ? { selectionProfile: i } : {}
	};
}
// src/settings/attributes.ts
var Te = {
	circle: 0,
	oval: 0,
	triangle: 3,
	square: 4,
	rectangle: 4,
	rhombus: 4,
	trapezoid: 4,
	pentagon: 5,
	hexagon: 6
};
function Ee(e, t) {
	let n = Te[e];
	return t === "four" ? n === 4 : t === "angles" ? n > 0 : t === "round" && n === 0;
}
[...[..."бвгдзклмнпрстфх"].map((e) => e + "-" + e + "'")];
// src/settings/compatibility.ts
var De = {
	memory: [
		"Пара",
		"Совпадение по признаку",
		"Запоминание"
	],
	matching: [
		"Пара",
		"Совпадение по признаку",
		"Однозначное соответствие"
	],
	sorting: ["Классификация"],
	transformations: ["Воспроизведение"],
	conveyor: ["Да/нет"],
	maze: ["Да/нет"],
	arrows: ["Маршрут"],
	odd: ["Исключение"],
	eye: ["Совпадение"],
	domino: ["Совпадение"],
	sudoku: ["Ограничения"]
}, M = ["Называние", "Вычисление"];
[...M], [...M], [...M], [...M];
var Oe = [
	"memory",
	"matching",
	"transformations",
	"sorting",
	"conveyor",
	"maze"
];
function ke(e, t, n = !1) {
	let r = De[e === "maze" && n ? "arrows" : e] || [];
	return t.filter((e) => r.includes(e));
}
// src/task-registry.ts
var Ae = {}, N = ["Пара", "Воспроизведение"], P = [
	"Однозначное соответствие",
	"Классификация",
	"Воспроизведение",
	"Да/нет"
];
function je(e, t) {
	return Ae[e] = t, Oe.filter((e) => ke(e, t).length > 0);
}
function Me(e) {
	return [
		"one-many",
		"speech-count",
		"whose-trace",
		"first-sound",
		"last-sound",
		"same-first",
		"same-last",
		"object-shape",
		"figure-name"
	].includes(e) ? ["image"] : e === "cases" ? ["word"] : ["word", "image"];
}
var F = (e, t, n, r, i, a = [], o = "available") => ({
	id: e,
	module: t,
	category: n,
	title: r,
	games: je(e, i),
	requires: a,
	status: o,
	materialParameters: ["categoryPaths", "sourceId"],
	assignmentParameters: [
		"target",
		"sound",
		"level",
		"from",
		"limit",
		"reverse"
	],
	displayParameters: [
		"presentation",
		"captions",
		"quantityPictures",
		"heterogeneous"
	],
	presentations: Me(e),
	answerCheck: "explicit-target"
}), Ne = [
	F("sound-analysis", "Фонематические процессы", "Звуковой анализ", "Звуковой анализ", [
		"Однозначное соответствие",
		"Классификация",
		"Воспроизведение"
	], ["phonemes"]),
	F("sound-count", "Фонематические процессы", "Звуковой анализ", "Количество звуков", [
		"Однозначное соответствие",
		"Классификация",
		"Воспроизведение",
		"Да/нет"
	], ["phonemes"]),
	F("syllable-count", "Грамота", "Слоговой анализ", "Количество слогов", [
		"Однозначное соответствие",
		"Классификация",
		"Воспроизведение",
		"Да/нет"
	], ["syllables"]),
	F("syllable-schema", "Грамота", "Слоговой анализ", "Схема слогов и ударения", [
		"Однозначное соответствие",
		"Классификация",
		"Воспроизведение"
	], ["syllables"]),
	F("stressed-vowel", "Грамота", "Ударение", "Ударный гласный — слово", [...N, "Классификация"], ["stress"]),
	F("first-sound", "Фонематические процессы", "Звуки слова", "Определение первого звука", ["Да/нет"], ["phonemes"]),
	F("last-sound", "Фонематические процессы", "Звуки слова", "Определение последнего звука", ["Да/нет"], ["phonemes"]),
	F("same-first", "Фонематические процессы", "Звуки слова", "Подбор слов с одинаковым первым звуком", ["Совпадение по признаку", "Воспроизведение"], ["phonemes"]),
	F("same-last", "Фонематические процессы", "Звуки слова", "Подбор слов с одинаковым последним звуком", ["Совпадение по признаку", "Воспроизведение"], ["phonemes"]),
	F("vowel-consonant", "Фонематические процессы", "Классификация звуков", "Гласный или согласный", P, ["phonemes"]),
	F("hard-soft", "Фонематические процессы", "Дифференциация", "Твёрдый или мягкий", P, ["phonemes"]),
	F("voiced-voiceless", "Фонематические процессы", "Дифференциация", "Звонкий или глухой", P, ["phonemes"]),
	F("sound-presence", "Фонематические процессы", "Дифференциация", "Наличие звука", [
		"Классификация",
		"Воспроизведение",
		"Да/нет"
	], ["phonemes"]),
	F("one-many", "Речь", "Словоизменение", "Один — много", N, ["plural", "images"]),
	F("diminutive", "Речь", "Словообразование", "Назови ласково", N, ["diminutive", "images"]),
	F("gender", "Речь", "Словоизменение", "Род и число", [
		"Классификация",
		"Воспроизведение",
		"Да/нет"
	], ["gender"]),
	F("part-whole", "Речь", "Лексические отношения", "Часть — целое", [...N, "Классификация"], ["part_of"]),
	F("whose-trace", "Речь", "Лексические отношения", "Кто оставил след?", [...N, "Классификация"], ["images", "belongs_to"]),
	F("dwelling", "Речь", "Лексические отношения", "Кто где живёт", [...N, "Классификация"], ["dwells_in"]),
	F("nutrition", "Речь", "Лексические отношения", "Кто чем питается", [...N, "Классификация"], ["eats"]),
	F("voice", "Речь", "Лексические отношения", "Кто как голос подаёт", N, ["typical_voice", "verb_form"]),
	F("offspring", "Речь", "Лексические отношения", "Кто чей детёныш", N, ["offspring"]),
	F("produces", "Речь", "Лексические отношения", "Кто что даёт", N, ["produces"]),
	F("purpose", "Речь", "Лексические отношения", "Что для чего", N, ["used_for"]),
	F("source-product", "Речь", "Лексические отношения", "Что из чего получают", [...N, "Классификация"], ["made_from"]),
	F("profession-tool", "Речь", "Лексические отношения", "Кому что нужно", [...N, "Классификация"], ["needs_tool"]),
	F("property-object", "Речь", "Лексические отношения", "Признак — предмет", [
		...N,
		"Классификация",
		"Да/нет"
	], ["property"]),
	F("riddles", "Речь", "Лексические отношения", "Загадки", ["Однозначное соответствие", "Воспроизведение"], ["riddles"]),
	F("made-of", "Речь", "Лексические отношения", "Из чего сделано", [...N, "Классификация"], ["made_of"]),
	F("object-action", "Речь", "Лексические отношения", "Кто что делает", [...N, "Классификация"], ["typically_does"]),
	F("tool-action", "Речь", "Лексические отношения", "Чем выполняют действие", [...N, "Классификация"], ["purpose_of"]),
	F("cases", "Речь", "Словоизменение", "Употребление падежных форм", ["Однозначное соответствие", "Воспроизведение"], ["government", "inflections"]),
	F("synonyms", "Речь", "Значения слов", "Синонимы", N, ["synonym"]),
	F("antonyms", "Речь", "Значения слов", "Антонимы", N, ["antonym"]),
	F("speech-count", "Речь", "Словоизменение", "Посчитай", ["Воспроизведение"], [
		"count_forms",
		"gender",
		"images"
	]),
	F("composition", "Математика", "Числа", "Состав числа", [
		"Однозначное соответствие",
		"Воспроизведение",
		"Да/нет"
	]),
	F("number-quantity", "Математика", "Числа", "Число — количество", [...N, "Классификация"], ["images"]),
	F("neighbors", "Математика", "Числа", "Соседи числа", ["Однозначное соответствие", "Воспроизведение"]),
	F("comparison", "Математика", "Сравнение", "Больше — меньше — равно", [
		"Классификация",
		"Да/нет",
		"Воспроизведение"
	]),
	F("parity", "Математика", "Числа", "Чётные и нечётные", ["Классификация", "Да/нет"]),
	F("figure-rule", "Математика", "Форма", "Фигуры по признаку", ["Да/нет"], ["geometry"]),
	F("figure-name", "Математика", "Форма", "Фигура — название", [...N, "Классификация"]),
	F("object-shape", "Математика", "Форма", "Форма предмета — фигура", [...N, "Классификация"], ["pictured_shape"]),
	F("translation", "Иностранные языки", "Лексика", "Перевод слов", N, ["translation"]),
	...[
		"schema-coloring",
		"adjective-agreement",
		"verb-forms",
		"ordinal-count",
		"number-sequence"
	].map((e) => F(e, "Резерв", "Запланировано", e, [], [], "disabled"))
], Pe = (e) => Ne.find((t) => t.id === e), I = (e) => e === "conveyor" || e === "maze", Fe = (e) => [
	"property-object",
	"sound-count",
	"syllable-count",
	"first-sound",
	"last-sound",
	"vowel-consonant",
	"hard-soft",
	"voiced-voiceless",
	"gender",
	"parity"
].includes(e);
function Ie(e, t) {
	let n = Pe(e);
	return n?.status === "available" && n.games.includes(t);
}
function Le(e) {
	let t = Pe(e.task);
	return !t || !Ie(e.task, e.game) ? [] : e.task === "property-object" && I(e.game) || e.task === "translation" && e.game === "matching" ? ["image"] : t.presentations;
}
function Re(e) {
	let t = Le(e);
	return t.includes(e.presentation ?? "word") ? e.presentation ?? "word" : t[0];
}
var L = {
	"part-whole": ["part_of"],
	"whose-trace": ["belongs_to"],
	dwelling: ["dwells_in"],
	nutrition: ["eats", "feeds_on"],
	voice: ["typical_voice"],
	offspring: ["offspring"],
	produces: ["produces"],
	purpose: ["used_for"],
	"source-product": ["made_from"],
	"profession-tool": ["needs_tool"],
	"property-object": ["typically_has_property"],
	synonyms: ["synonym"],
	antonyms: ["antonym"],
	"made-of": ["made_of"],
	"object-action": ["typically_does"],
	"tool-action": ["purpose_of"]
}, ze = (e) => !!e.reverse != (e.task === "property-object");
function Be(e) {
	return Ie(e.task, e.game) ? e.task === "comparison" ? ["prompt"] : Pe(e.task)?.module === "Математика" || Le(e).length < 2 ? [] : e.task === "diminutive" || e.task === "tool-action" ? ["prompt", "response"] : e.task === "stressed-vowel" ? ["sorting", "transformations"].includes(e.game) ? ["prompt"] : ["response"] : e.task === "riddles" ? ["response"] : [(e.task === "translation" || L[e.task]) && ze(e) ? "response" : "prompt"] : [];
}
// src/settings/pedagogy.ts
function Ve(e, t, n) {
	return n === "start" ? e[0] === t : n === "end" ? e.at(-1) === t : n === "middle" ? e.slice(1, -1).includes(t) : e.includes(t);
}
// src/semantic-pair-policy.ts
var He = /* @__PURE__ */ new Set([
	"eats",
	"feeds_on",
	"part_of",
	"belongs_to",
	"dwells_in",
	"made_of",
	"made_from",
	"used_for",
	"needs_tool",
	"typically_has_property",
	"typically_does",
	"purpose_of"
]), Ue = (e) => /* @__PURE__ */ new Set([
	...e,
	...e.includes("typically_has_property") ? ["possibly_has_property"] : [],
	...e.includes("typically_does") ? ["possibly_does", "typical_voice"] : []
]), We = (e, t) => t === e || t.startsWith(e + "/");
function Ge(e, t, n, r) {
	if (e.target === t || e.all.has(t)) return !0;
	let i = r.get(t), a = new Set(i?.genusAncestors?.map((e) => e.id) || []), o = n.some((e) => He.has(e));
	if (o && [...e.all].some((e) => a.has(e))) return !0;
	let s = Ue(n);
	for (let n of e.word.pairExclusions || []) if (s.has(n.type) && (n.targetIds.includes(t) || o && n.targetIds.some((e) => a.has(e)) || i?.categories?.some((e) => n.targetCategories.some((t) => We(t, e))))) return !0;
	return !1;
}
function Ke(e, t, n, r) {
	return e.target === t.target || Ge(e, t.target, n, r) || Ge(t, e.target, n, r);
}
// src/exercise-generator.ts
var qe = "аэоуыи", R = (e) => e.replace(/[’']/g, ""), z = (e, t) => t ? {
	kind: "text",
	text: e,
	unit: t
} : {
	kind: "text",
	text: e
};
function B(e) {
	switch (e.kind) {
		case "text": return e.text;
		case "image": return e.label;
		case "sounds": return e.level === "positions" ? (e.positions || []).map((e) => [
			"Начало",
			"Середина",
			"Конец"
		][e]).join(", ") : e.tokens.map((e) => ({
			vowel: "🟥",
			soft: "🟩",
			hard: "🟦"
		})[_e(e)]).join(" ");
		case "syllables": {
			let t = ve(e);
			return Array.from({ length: e.count }, (e, n) => n + 1 === t ? "▬́" : "▬").join(" ");
		}
		case "quantity": return String(e.count);
		case "composition": return (e.whole ?? "?") + " = " + (e.parts[0] ?? "?") + " + " + (e.parts[1] ?? "?");
		case "comparison": return e.left + " " + (e.operator || "?") + " " + e.right;
		case "shape": return e.shape;
	}
}
function V(e) {
	return e.kind === "quantity" ? JSON.stringify([
		e.kind,
		e.count,
		e.srcs
	]) : e.kind === "image" ? JSON.stringify([e.src, e.scale ?? 1]) : B(e).toLocaleLowerCase("ru");
}
var Je = (e) => ({
	id: e,
	label: "",
	topic: null,
	subcategory: null,
	position: "",
	type: null,
	opposition: [],
	weight: 70,
	images: 0
}), H = (e) => e.variants?.find((e) => e.depictedCount === 1) || (e.autoQuantityAllowed ? e.variants?.find((e) => e.depictedCount == null && e.quantityUnit === "inferred") : void 0), U = (e, t) => t.presentation === "image" && e.variants?.[0] ? {
	kind: "image",
	src: e.variants[0].src,
	label: e.label
} : z(e.label);
function Ye(e, t, n, r, i, a) {
	return {
		...i || Je(t),
		id: "exercise:" + e + ":" + t,
		label: B(n),
		answer: B(r),
		exercise: {
			task: e,
			prompt: n,
			response: r,
			group: B(r),
			sourceId: i?.id,
			expected: a
		},
		materialKind: void 0,
		weight: Math.max(1, i?.weight || 70)
	};
}
function W(e) {
	return [
		"м",
		"masc",
		"мужской"
	].includes(e.gender || "") ? "м" : [
		"ж",
		"femn",
		"женский"
	].includes(e.gender || "") ? "ж" : [
		"ср",
		"neut",
		"средний"
	].includes(e.gender || "") ? "ср" : null;
}
function Xe(e, t) {
	if (!e.countForms) return null;
	let n = W(e);
	return n ? (t === 1 ? n === "ж" ? "одна" : n === "ср" ? "одно" : "один" : t === 2 ? n === "ж" ? "две" : "два" : t === 3 ? "три" : t === 4 ? "четыре" : "пять") + " " + (t === 1 ? e.countForms.one : t < 5 ? e.countForms.two : e.countForms.five) : null;
}
var Ze = {
	круг: "circle",
	квадрат: "square",
	треугольник: "triangle",
	прямоугольник: "rectangle",
	овал: "oval",
	ромб: "rhombus",
	трапеция: "trapezoid",
	пятиугольник: "pentagon",
	шестиугольник: "hexagon"
};
function Qe(e, t, n, r = e, i) {
	if (!Ie(t.task, t.game)) return [];
	let a = i ?? {
		mode: "exercise",
		sounds: [],
		rules: {},
		preferShared: !1,
		materialDifficulty: n ?? 6,
		exercise: t
	};
	if (t.task === "figure-rule") return Object.entries(Ze).map(([e, n], r) => {
		let i = Ee(n, t.geometry || "four"), o = O({
			...Je("geometry-" + r),
			mathBand: n === "pentagon" || n === "hexagon" ? 3 : 1
		}, a);
		return {
			...Ye(t.task, n, {
				kind: "shape",
				shape: n,
				color: "#358e9d"
			}, z(i ? "Да" : "Нет"), o, i),
			label: e
		};
	});
	let o = Re(t);
	if (o !== t.presentation && (t = {
		...t,
		presentation: o
	}), t.game === "maze") return Qe(e, {
		...t,
		game: "conveyor"
	}, n, r, i);
	let s = [
		"composition",
		"neighbors",
		"comparison",
		"parity",
		"number-quantity"
	].includes(t.task), c = t.task === "number-quantity" || t.task === "comparison" && t.quantityPictures, l = new Map(s ? [] : r.map((e) => [e.id, e])), u = s && !c ? [] : e.filter((e) => !e.speechName && !e.aliasOf && !e.dataDisputed && !e.exercise && (t.presentation !== "image" || !!e.variants?.length || ["figure-name", "tool-action"].includes(t.task))).map((e) => A(e, a)).filter((e) => !!e), d = t.task === "composition" ? 2 : 1, f = Math.max(d, Math.min(t.task === "number-quantity" && t.game === "matching" ? 10 : ["composition", "number-quantity"].includes(t.task) ? 20 : 1e3, t.limit ?? (t.task === "composition" ? 7 : 10))), p = Math.max(d, Math.min(f, t.from ?? (t.task === "composition" ? f : d))), m = [], h = t.seed ?? 0;
	if (t.task === "comparison" && t.quantityPictures && f > 100) return [];
	let g = (e, n, r, i = "", o, s = []) => {
		let c = we(e, s, a);
		c && m.push(Ye(t.task, e.id + i, n, r, c, o));
	};
	if ([
		"composition",
		"neighbors",
		"comparison",
		"parity",
		"number-quantity"
	].includes(t.task)) {
		let e = u.filter((e) => H(e)).map((e) => ({
			...e,
			variants: [H(e)]
		})), n = t.task === "comparison" && t.quantityPictures ? e.slice(0, 100).map((e) => e.variants[0].src) : void 0, r = (n, r = h) => {
			let i = Array.from({ length: Math.max(1, n) }, (n, i) => e[((t.heterogeneous ? i : 0) + r) % e.length]).filter(Boolean);
			return {
				kind: "quantity",
				count: n,
				srcs: i.map((e) => e.variants[0].src),
				labels: i.map((e) => e.label),
				seed: h
			};
		}, i = /* @__PURE__ */ new Map();
		if (t.game === "sorting" && t.task === "number-quantity") for (let t = 0; t < e.length && i.size < 8; t++) {
			let n = (t + h) % e.length;
			i.set(e[n].variants[0].src, n);
		}
		for (let a = t.task === "neighbors" ? Math.max(p + 1, 2) : p; a <= f; a++) {
			let o = {
				...Je(String(a)),
				mathBand: t.task === "composition" ? a <= 3 ? 1 : a <= 5 ? 2 : a <= 7 ? 3 : a <= 9 ? 4 : 5 : t.task === "number-quantity" ? a <= 3 ? 1 : a <= 5 ? 2 : a <= 7 ? 3 : a <= 10 ? 4 : 5 : a <= 5 ? 1 : a <= 10 ? 2 : a <= 20 ? 3 : a <= 100 ? 4 : 5
			};
			if (t.task === "composition") for (let e = 1; e < a; e++) if (t.game === "conveyor") for (let t of [!0, !1]) {
				let n = a - e + +!t, r = e + n === a;
				g(o, {
					kind: "composition",
					whole: null,
					parts: [e, n]
				}, z(r ? "Да" : "Нет"), ":" + e + ":" + n, r);
			}
			else {
				let t = (e + h) % 2;
				g(o, {
					kind: "composition",
					whole: a,
					parts: t ? [a - e, null] : [null, a - e]
				}, z(String(e), "number"), ":" + e);
			}
			if (t.task === "neighbors" && a < f && g(o, z(a - 1 + "  ?  " + (a + 1), "expression"), z(String(a), "number")), t.task === "parity" && g(o, z(String(a), "number"), z(a % 2 ? "Нечётные" : "Чётные")), t.task === "number-quantity" && t.game === "sorting") {
				let e = /* @__PURE__ */ new Set();
				for (let t of i.values()) {
					let n = r(a, t);
					if (n.kind !== "quantity") continue;
					let i = JSON.stringify([...n.srcs || []].sort());
					e.has(i) || (e.add(i), g(o, n, z(String(a), "number"), ":" + t));
				}
			} else if (t.task === "number-quantity" && e.length && a <= 20) {
				let e = r(a), n = t.game === "matching" && !!t.reverse;
				g(o, n ? z(String(a), "number") : e, n ? e : z(String(a), "number"));
			}
			if (t.task === "comparison") for (let r of [
				a - 1,
				a,
				a + 1
			].filter((e) => e >= p && e <= f)) {
				if (t.quantityPictures && !e.length) continue;
				let i = a < r ? "<" : a > r ? ">" : "=", s = {
					kind: "comparison",
					left: a,
					right: r,
					srcs: n,
					seed: h
				};
				if (t.game === "conveyor") for (let e of [
					"<",
					"=",
					">"
				]) g(o, {
					...s,
					operator: e
				}, z(e === i ? "Да" : "Нет"), ":" + r + e, e === i);
				else g(o, s, z(i), ":" + r);
			}
		}
	} else if (t.task === "property-object" && I(t.game)) {
		let e = {
			круглый: "Без углов",
			овальный: "Без углов",
			квадратный: "С углами",
			прямоугольный: "С углами",
			треугольный: "С углами"
		};
		for (let t of u) for (let n of t.variants || []) {
			let r = new Set((n.depictedFacts || []).filter((e) => e.facet === "shape" && e.kind === "attribute" && e.polarity === "present").map((t) => e[t.label])), i = [...r][0];
			r.size === 1 && i && g({
				...t,
				variants: [n]
			}, {
				kind: "image",
				src: n.src,
				label: t.label
			}, z(i), ":" + n.id);
		}
	} else if (L[t.task]) {
		let e = [];
		for (let r of u) {
			let i = L[t.task], a = (r.relations || []).filter((e) => i.includes(e.type)), o = Ue(i), s = new Set((r.relations || []).filter((e) => o.has(e.type)).map((e) => e.targetId)), c = (e) => {
				let t = (e.scopedRelations || []).filter((e) => e.direction === "forward" && o.has(e.type)).map((e) => e.target_id);
				for (let n of e.lexicalContext || []) (i.includes("part_of") && n.role === "part_of" || i.includes("belongs_to") && n.role === "belongs_to" && r.label === "след") && n.target_id && t.push(n.target_id);
				return t;
			}, l = t.presentation === "image" ? r.variants?.[0] ? c(r.variants[0]) : [] : (r.variants || []).flatMap(c), u = (e, t = !1) => !n || !e || e === "characteristic" || e === "allowed" && n >= 3 || e === "contextual" && (t || n === 5), d = t.presentation === "image" ? (r.variants || []).flatMap((e) => {
				let t = (e.scopedRelations || []).filter((e) => e.direction === "forward" && i.includes(e.type)).map((e) => ({
					targetId: e.target_id,
					label: e.target_label,
					characteristicness: e.characteristicness
				}));
				for (let n of e.lexicalContext || []) (i.includes("part_of") && n.role === "part_of" || i.includes("belongs_to") && n.role === "belongs_to" && r.label === "след") && n.target_id && n.target_label && t.push({
					targetId: n.target_id,
					label: n.target_label,
					characteristicness: "contextual"
				});
				return [...new Map(t.map((e) => [e.targetId, e])).values()].filter((e) => u(e.characteristicness, !0)).map((n) => ({
					word: {
						...r,
						variants: [e]
					},
					variantId: e.id,
					target: n.targetId,
					label: n.label,
					all: /* @__PURE__ */ new Set([
						...s,
						...c(e),
						...t.map((e) => e.targetId)
					])
				}));
			}) : [];
			for (let n of a) {
				if (!u(n.characteristicness)) continue;
				let i = n.label;
				t.task === "voice" && (i = n.forms?.present_3sg || "", !i) || (t.task === "object-action" && (i = n.forms?.present_3sg || n.label), e.push({
					word: r,
					target: n.targetId,
					label: i,
					all: /* @__PURE__ */ new Set([...s, ...l])
				}));
			}
			e.push(...d);
		}
		let r = (e) => {
			let t = 2166136261 + h >>> 0;
			for (let n of e) t = Math.imul(t ^ n.charCodeAt(0), 16777619) >>> 0;
			return t;
		};
		t.seed !== void 0 && e.sort((e, t) => r(e.word.id + ":" + e.target + ":" + (e.variantId || "")) - r(t.word.id + ":" + t.target + ":" + (t.variantId || "")));
		let i = [];
		for (let r of e) {
			let e = l.get(r.target);
			if (!e && n && n < 5 && a.selectionMode !== "approved") continue;
			let o = we(r.word, e ? [j(e, r.label)] : [], a);
			if (!o || (r.word = o, ["memory", "matching"].includes(t.game) && i.some((e) => e.word.id === r.word.id && e.variantId === r.variantId)) || ["memory", "matching"].includes(t.game) && i.some((e) => Ke(e, r, L[t.task], l))) continue;
			i.push(r);
			let s = U(r.word, t), c = t.task === "tool-action" && t.presentation === "image" && e?.variants?.[0] ? {
				kind: "image",
				src: e.variants[0].src,
				label: e.label
			} : z(r.label), u = ze(t);
			if (t.game === "sorting") {
				let e = Ye(t.task, u ? r.target : r.word.id + (r.variantId ? ":" + r.variantId : ""), u ? c : s, u ? s : c, r.word);
				e.exercise.sourceId = u ? r.target : r.word.id, m.push(e);
			} else g(r.word, u ? c : s, u ? s : c, ":" + r.target + (r.variantId ? ":" + r.variantId : ""));
		}
	} else for (let e of u) {
		let n = U(e, t), i = e.phonemes || [], a = e.syllableCount ?? i.filter((e) => qe.includes(R(e))).length, o = i[0], s = i.at(-1), c = t.sound || "с";
		if (t.task === "sound-analysis" && i.length) {
			let r = [...new Set(i.flatMap((e, t) => e === c ? [t === 0 ? 0 : t === i.length - 1 ? 2 : 1] : []))];
			if ((t.level ?? "positions") === "positions" && (!r.length || t.singlePosition && r.length !== 1)) continue;
			g(e, n, {
				kind: "sounds",
				tokens: i,
				level: t.level ?? "positions",
				positions: r,
				targetSound: c,
				stress: e.stressSyllable
			});
		}
		if (t.task === "sound-count" && i.length && g(e, n, z(String(i.length), "number")), t.task === "syllable-count" && a > 0 && g(e, n, z(String(a), "number")), t.task === "syllable-schema" && a > 0) {
			let t = {
				kind: "syllables",
				count: a
			}, r = ve({
				...t,
				stress: e.stressSyllable
			});
			g(e, n, r === void 0 ? {
				...t,
				variant: "count"
			} : {
				...t,
				variant: "stress",
				stress: r
			});
		}
		if (t.task === "stressed-vowel" && e.stressedVowel) {
			let r = z("[" + e.stressedVowel.toLocaleLowerCase("ru") + "]"), i = Be(t).includes("prompt");
			g(e, i ? n : r, i ? r : n);
		}
		if (t.task === "first-sound" && o && g(e, n, z("[" + o + "]")), t.task === "last-sound" && s && g(e, n, z("[" + s + "]")), t.task === "vowel-consonant" && o && (t.includeIotated || ![
			"е",
			"ё",
			"ю",
			"я"
		].includes(e.label[0]?.toLocaleLowerCase("ru"))) && g(e, n, z(qe.includes(R(o)) ? "Гласный" : "Согласный")), t.task === "sound-presence" && i.length) {
			let r = Ve(i, c, I(t.game) ? t.place : void 0);
			g(e, n, z(r ? "Есть звук" : "Нет звука"), "", r);
		}
		if (t.task === "hard-soft" && i.length) {
			let t = i.includes(R(c));
			t !== i.includes(R(c) + "'") && g(e, n, z(t ? "Твёрдый" : "Мягкий"));
		}
		if (t.task === "voiced-voiceless" && i.length) {
			let t = {
				б: "п",
				в: "ф",
				г: "к",
				д: "т",
				ж: "ш",
				з: "с"
			}, r = R(c), a = t[r] || "с", o = i.some((e) => R(e) === r);
			o !== i.some((e) => R(e) === a) && g(e, n, z(o ? "Звонкий" : "Глухой"));
		}
		if (t.task === "one-many") {
			let t = e.verifiedForms?.plural || e.suggestedForms?.plural || e.inflections?.nomn_plur, n = H(e), r = e.variants?.find((e) => (e.depictedCount ?? 0) > 1);
			t && n && (r || e.autoQuantityAllowed !== !1) && g(e, {
				kind: "image",
				src: n.src,
				label: e.label
			}, r ? {
				kind: "image",
				src: r.src,
				label: t
			} : {
				kind: "quantity",
				count: 7,
				srcs: [n.src],
				seed: h
			}, "", void 0, [j(e, t)]), m.at(-1)?.exercise?.sourceId === e.id && (m.at(-1).answer = t, m.at(-1).exercise.group = t);
		}
		if (t.task === "diminutive") {
			let i = e.verifiedForms?.diminutive || e.suggestedForms?.diminutive;
			if (i) {
				let a = e.formMaterials?.[i], o = r.filter((e) => !e.speechName && !e.aliasOf && !e.dataDisputed && e.label.toLocaleLowerCase("ru") === i.toLocaleLowerCase("ru")), s = o.length === 1 && ((t) => {
					if (t.meaning && t.meaning !== e.meaning) return !1;
					let n = e.categories || [], r = t.categories || [];
					return !n.length && !r.length || n.some((e) => r.some((t) => e === t || e.startsWith(t + "/") || t.startsWith(e + "/")));
				})(o[0]) ? o[0].variants?.[0] : void 0, c = a?.diminutiveImageAllowed === !1 ? void 0 : a?.variants?.[0] ?? (a?.sourceId ? void 0 : s);
				g(e, n, t.presentation === "image" && e.variants?.[0] ? c ? {
					kind: "image",
					src: c.src,
					label: i
				} : {
					kind: "image",
					src: e.variants[0].src,
					label: i,
					scale: .5
				} : z(i), "", void 0, [j(e, i)]);
			}
		}
		if (t.task === "gender") {
			let r = W(e);
			(e.gender === "мн" || !e.inflections?.nomn_sing && e.inflections?.nomn_plur) && t.genderDisplay === "possessive" && t.includePlural ? g(e, n, z("Мои")) : r && g(e, n, z(t.genderDisplay === "possessive" ? {
				м: "Мой",
				ж: "Моя",
				ср: "Моё"
			}[r] : {
				м: "Мужской род",
				ж: "Женский род",
				ср: "Средний род"
			}[r]));
		}
		if (t.task === "speech-count" && H(e) && e.countForms && W(e) && (!t.sourceId || e.id === t.sourceId)) {
			let t = [
				e.countForms.one,
				e.countForms.two,
				e.countForms.five
			].map((t) => j(e, t));
			for (let n = 1; n <= 5; n++) {
				let r = Xe(e, n);
				r && g(e, {
					kind: "quantity",
					count: n,
					srcs: [H(e).src],
					seed: h
				}, z(r, "phrase"), ":" + n, void 0, t);
			}
		}
		if (t.task === "figure-name" && Ze[e.label]) for (let n = 0; n < (t.game === "sorting" ? 3 : 1); n++) g(e, {
			kind: "shape",
			shape: Ze[e.label],
			color: [
				"#d88a38",
				"#498ba8",
				"#9766ab"
			][n],
			scale: .75 + n * .1
		}, z(e.label), ":" + n);
		if (t.task === "object-shape") {
			for (let t of e.variants || []) for (let n of t.depictedFacts || []) if (n.kind === "attribute" && n.polarity === "present" && n.facet === "shape") {
				let r = {
					круглый: "circle",
					квадратный: "square",
					треугольный: "triangle",
					прямоугольный: "rectangle",
					овальный: "oval"
				};
				r[n.label] && g(e, {
					kind: "image",
					src: t.src,
					label: e.label
				}, {
					kind: "shape",
					shape: r[n.label]
				}, ":" + t.id);
			}
		}
		if (t.task === "riddles") {
			let n = e.riddles || [], r = n.length ? (h % n.length + n.length) % n.length : 0;
			for (let i of [...n.slice(r), ...n.slice(0, r)]) {
				let n = i.variantId ? e.variants?.find((e) => e.id === i.variantId) : e.variants?.[0];
				(t.presentation !== "image" || !i.textOnly && n) && g(e, z(i.text, "riddle"), t.presentation === "image" && n ? {
					kind: "image",
					src: n.src,
					label: i.answer
				} : z(i.answer), ":" + i.id);
			}
		}
		if (t.task === "cases") {
			let t = {
				nom: "nomn",
				gen: "gent",
				dat: "datv",
				acc: "accs",
				ins: "ablt",
				prep: "loct"
			};
			for (let n of e.government || []) for (let r of n.participants) {
				let i = l.get(r), a = t[n.case];
				if (!i || !a) continue;
				let o = i.inflections || {}, s = o[a + (o.nomn_sing ? "_sing" : "_plur")];
				if (!s) continue;
				let c = e.label + (n.preposition ? " " + n.preposition : "");
				g(e, z(c + " (" + i.label + ")", "phrase"), z(c + " " + s, "phrase"), ":" + r + ":" + n.case + ":" + n.preposition, void 0, [j(i, s)]);
			}
		}
		if (t.task === "translation") {
			let r = e.translations?.[t.language || "en"];
			if (!r || r.disputed || !r.text) continue;
			let i = r.countable !== !1 && (r.number !== "plural" || ["fr", "es"].includes(t.language || "en"));
			if (t.article && i && !r.article) continue;
			let a = z((t.article && i ? r.article + " " : "") + r.text);
			if (t.game === "matching") {
				let t = e.variants?.[0];
				t && g(e, {
					kind: "image",
					src: t.src,
					label: r.text
				}, a);
			} else g(e, t.reverse ? a : n, t.reverse ? n : a);
		}
	}
	if (t.task === "same-first" || t.task === "same-last") {
		let e = /* @__PURE__ */ new Map();
		for (let n of u) {
			let r = t.task === "same-first" ? n.phonemes?.[0] : n.phonemes?.at(-1);
			r && (e.get(r) || e.set(r, []).get(r)).push(n);
		}
		for (let [n, r] of e) {
			let e = (h % r.length + r.length) % r.length, i = [...r.slice(e), ...r.slice(0, e)], a = i[0], o = i.find((e) => e.id !== a.id && e.label !== a.label && e.variants?.[0]?.src !== a.variants?.[0]?.src);
			o && g(a, U(a, t), U(o, t), ":" + n, void 0, [o]);
		}
	}
	let _ = I(t.game) && Fe(t.task) ? m.map((e) => ({
		...e,
		exercise: {
			...e.exercise,
			expected: t.target === void 0 ? void 0 : e.exercise.group === t.target
		}
	})) : m.filter((e) => !t.target || e.exercise.group === t.target);
	if (t.game === "memory" || t.game === "matching") {
		let e = /* @__PURE__ */ new Set();
		if (t.task === "cases") {
			let t = /* @__PURE__ */ new Map();
			for (let { exercise: n } of _) {
				let r = V(n.prompt), i = V(n.response), a = t.get(r);
				a === void 0 ? t.set(r, i) : a !== i && e.add(r);
			}
		}
		let n = /* @__PURE__ */ new Set(), r = /* @__PURE__ */ new Set(), i = /* @__PURE__ */ new Set();
		return _.filter((a) => {
			let { prompt: o, response: s } = a.exercise, c = V(o), l = V(s), u = t.task === "riddles" ? B(s).normalize("NFC").trim().toLocaleLowerCase("ru") : void 0;
			return e.has(c) || n.has(c) || r.has(l) || u !== void 0 && i.has(u) ? !1 : (n.add(c), r.add(l), u !== void 0 && i.add(u), !0);
		});
	}
	return _;
}
// src/math-material.ts
var G = {
	includeZero: !0,
	tenTransition: "any",
	kind: "examples",
	target: 10,
	add: !0,
	subtract: !0,
	multiply: !1,
	divide: !1
}, $e = [
	...Array.from({ length: 20 }, (e, t) => t + 1),
	30,
	40,
	50,
	60,
	70,
	80,
	90,
	100,
	200,
	300,
	400,
	500,
	1e3
], et = 1e3, tt = (e, t) => e % 10 + t % 10 >= 10, nt = (e, t) => e % 10 < t % 10;
function rt(e, t) {
	let n = e ?? "any";
	return n === "any" || (n === "only" ? t === !0 : t !== !0);
}
var it = (e) => ({
	text: e,
	unit: "expression"
});
function at(e = {}) {
	let t = {
		...G,
		...e
	}, n = Math.max(1, Math.min(et, Number.isFinite(t.target) ? Math.trunc(t.target) : G.target)), r = Math.max(1, Math.min(n, Number.isFinite(t.from) ? Math.trunc(t.from) : 2)), i = t.includeZero !== !1, a = [];
	if (t.kind === "composition") for (let e = r; e <= n; e++) for (let t = +!i; t <= e - +!i; t++) a.push([e + " = " + t + " + ?", e - t]);
	else {
		if (!t.add && !t.subtract && !t.multiply && !t.divide) return [];
		for (let e = +!i; e <= n; e++) {
			let r = Math.floor(e / 2);
			if (t.add) {
				let t = i ? r : Math.max(1, r), n = e - t;
				(i || t > 0 && n > 0) && a.push([t + " + " + n, e]);
			}
			if (t.subtract) {
				let t = i ? Math.min(e, Math.floor((n - e) / 2)) : Math.min(Math.max(1, Math.floor((n - e) / 2)), n - e);
				(i || t > 0) && e + t <= n && a.push([e + t + " − " + t, e]);
			}
			if (t.multiply) {
				if (e === 0) i && a.push(["0 × 2", 0]);
				else {
					let t = 1;
					for (let n = Math.min(12, Math.floor(Math.sqrt(e))); n >= 2; n--) if (e % n === 0) {
						t = n;
						break;
					}
					a.push([t + " × " + e / t, e]);
				}
			}
			if (t.divide) {
				let t = e === 0 ? 2 : Math.min(12, Math.floor(n / e));
				t >= 1 && (i || e > 0) && a.push([e * t + " ÷ " + t, e]);
			}
		}
	}
	if (t.answerOnly && t.kind === "examples") {
		a.length = 0;
		let e = n;
		for (let r = 0; r <= Math.min(32, n); r++) t.add && (i || r > 0 && e - r > 0) && a.push([r + " + " + (e - r), e]);
		for (let n = +!i; n <= Math.min(32, et - e); n++) t.subtract && a.push([e + n + " − " + n, e]);
		if (t.multiply) for (let t = 1; t <= Math.min(32, e); t++) e % t === 0 && a.push([t + " × " + e / t, e]);
		if (t.divide) for (let t = 1; t <= Math.min(32, Math.floor(et / e)); t++) a.push([e * t + " ÷ " + t, e]);
	}
	let o = Math.max(0, Math.min(n, Math.trunc(t.from ?? 0))), s = a.filter(([e, n]) => (t.kind !== "examples" || n >= o) && (i || n !== 0 && !/(^|\D)0(\D|$)/.test(e))), c = /* @__PURE__ */ new Map();
	for (let e of s) {
		let t = c.get(e[1]) || [];
		t.push(e), c.set(e[1], t);
	}
	return (t.answerOnly && t.kind === "examples" ? [...c.values()].flat().filter((e) => e[1] === n) : [...c.entries()].map(([e, t]) => t[e % t.length])).map(([e, t]) => ({
		id: "math:" + e,
		label: e,
		textMaterial: it(e),
		answer: String(t),
		topic: null,
		subcategory: null,
		position: "",
		type: null,
		opposition: [],
		weight: 50,
		images: 0
	}));
}
var ot = 998001;
[...$e];
var st = [
	5,
	10,
	20,
	100,
	1e3
], ct = [
	3,
	5,
	7,
	9,
	10
];
function lt(e = {}, t = 6) {
	let n = Math.min(5, t) - 1, r = {
		...G,
		...e
	}, i = r.kind === "composition" ? ct[n] : r.multiply && t >= 5 ? ot : r.multiply && t === 4 ? 8991 : r.divide && t >= 4 ? 999 : st[n];
	return {
		...r,
		target: e.target ?? i,
		from: e.from ?? (r.kind === "composition" ? 2 : 0)
	};
}
var ut = (e) => e <= 5 ? 1 : e <= 10 ? 2 : e <= 20 ? 3 : e <= 100 ? 4 : 5, dt = (e, t) => e <= 3 || t <= 3 ? 1 : [
	4,
	5,
	10
].includes(e) || [
	4,
	5,
	10
].includes(t) ? 2 : 3, ft = (e) => e <= 3 ? 1 : e <= 5 ? 2 : e <= 7 ? 3 : e <= 9 ? 4 : 5;
function pt(e, t, n, r = !1) {
	let i = Math.max(e, t, n), a = i > 10 && (r ? Math.floor(e / 10) !== Math.floor(n / 10) && t % 10 > e % 10 : e % 10 + t % 10 >= 10);
	return Math.max(ut(i), a ? 3 : 1);
}
function mt(e = {}, t) {
	if (t === void 0 && !(e.target && e.target > 1e3) && (e.tenTransition ?? "any") === "any") return at(e);
	let n = t ?? 6, r = {
		...G,
		...e
	}, i = Math.max(1, Math.min(ot, e.target ?? (r.answerOnly ? lt(e, n).target : r.kind === "composition" ? 10 : r.multiply ? 998001 : 1e3))), a = Math.max(0, Math.min(i, e.from ?? (r.kind === "composition" ? 2 : 0))), o = r.includeZero !== !1, s = /* @__PURE__ */ new Map();
	function c(e, t, n, c = null) {
		t < a || t > i || r.answerOnly && t !== i || !o && (t === 0 || /(^|\D)0(\D|$)/.test(e)) || !rt(r.tenTransition, c) || s.set(e, {
			label: e,
			answer: t,
			band: n
		});
	}
	if (r.kind === "composition") for (let e = Math.max(2, a); e <= Math.min(20, i); e++) for (let t = +!o; t <= e - +!o; t++) {
		let n = e + " = " + t + " + ?";
		s.set(n, {
			label: n,
			answer: e - t,
			band: ft(e)
		});
	}
	else {
		let e = r.answerOnly && r.subtract ? Math.min(1e3, Math.max(i + 20, i * 2)) : Math.min(1e3, i);
		for (let t = 0; t <= e; t++) {
			let e = [
				0,
				1,
				2,
				Math.floor(t / 3),
				Math.floor(t / 2),
				Math.floor(t * .73),
				t - 1,
				t
			];
			for (let n of new Set(e.filter((e) => e >= 0 && e <= t))) {
				let e = t - n;
				r.add && c(n + " + " + e, t, pt(n, e, t), tt(n, e)), r.subtract && c(t + " − " + n, e, pt(t, n, e, !0), nt(t, n));
			}
		}
		if (r.multiply || r.divide) {
			for (let e = 1; e <= 10; e++) for (let t = 1; t <= 10; t++) {
				let n = dt(e, t);
				r.multiply && c(e + " × " + t, e * t, n), r.divide && c(e * t + " ÷ " + e, t, e <= 3 ? 1 : [
					4,
					5,
					10
				].includes(e) ? 2 : 3);
			}
			for (let e = 10; e <= 999; e++) {
				for (let t = 1; t <= 9; t++) r.multiply && e > 10 && c(e + " × " + t, e * t, 4), r.divide && e % t === 0 && (e / t > 10 || e > 100) && c(e + " ÷ " + t, e / t, 4);
				let t = [
					10,
					11,
					12,
					25,
					50,
					100,
					125,
					250,
					500,
					999,
					10 + e * 37 % 990,
					10 + e * 73 % 990,
					10 + e * 113 % 990
				];
				if (r.multiply) for (let n of new Set(t)) c(e + " × " + n, e * n, 5);
				if (r.divide) for (let t = 10; t <= Math.min(e, 999); t++) e % t === 0 && c(e + " ÷ " + t, e / t, 5);
			}
			if (r.multiply && o) for (let e of [
				1,
				2,
				3,
				4,
				5,
				10,
				25,
				125
			]) c(e + " × 0", 0, e < 4 ? 1 : e <= 10 ? 2 : 4);
			if (r.divide && o) for (let e of [
				1,
				2,
				3,
				4,
				5,
				10,
				25,
				125
			]) c("0 ÷ " + e, 0, e < 4 ? 1 : e <= 10 ? 2 : 4);
			if (r.answerOnly && r.multiply) {
				for (let e = 1; e <= 999; e++) if (i % e === 0 && i / e <= 999) {
					let t = i / e;
					c(e + " × " + t, i, e <= 10 && t <= 10 ? dt(e, t) : Math.min(e, t) < 10 ? 4 : 5);
				}
			}
		}
	}
	let l = /* @__PURE__ */ new Map();
	for (let e of s.values()) {
		let t = r.answerOnly ? e.label : e.band + ":" + e.answer;
		(!l.has(t) || e.label.length > l.get(t).label.length) && l.set(t, e);
	}
	let u = /* @__PURE__ */ new Map();
	for (let e of l.values()) {
		let t = u.get(e.answer) || [];
		t.push(e), u.set(e.answer, t);
	}
	let d = [
		[
			100,
			0,
			0,
			0,
			0
		],
		[
			25,
			75,
			0,
			0,
			0
		],
		[
			10,
			25,
			65,
			0,
			0
		],
		[
			0,
			10,
			30,
			60,
			0
		],
		[
			0,
			0,
			10,
			35,
			55
		]
	];
	return (r.answerOnly ? [...l.values()] : [...u.entries()].map(([e, t]) => {
		if (n === 6) return t[e % t.length];
		let r = d[n - 1], i = t.filter((e) => r[e.band - 1] > 0);
		if (!i.length) {
			let e = t.filter((e) => e.band <= n);
			return (e.length ? e.sort((e, t) => t.band - e.band) : t.sort((e, t) => e.band - t.band))[0];
		}
		let a = (e * 37 + 17) % 100 / 100 * i.reduce((e, t) => e + r[t.band - 1], 0);
		for (let e of i) if (a -= r[e.band - 1], a < 0) return e;
		return i.at(-1);
	})).map(({ label: e, answer: t, band: n }) => ({
		id: "math:" + e,
		label: e,
		textMaterial: it(e),
		answer: String(t),
		topic: null,
		subcategory: null,
		position: "",
		type: null,
		opposition: [],
		weight: 50,
		images: 0,
		mathBand: n
	}));
}
function ht(e, t = 6) {
	if (e.task === "number-quantity" && e.game === "matching") return Math.max(1, Math.min(10, e.limit !== void 0 && e.limitManual !== !1 ? e.limit : [
		3,
		5,
		7,
		10,
		10
	][Math.min(5, t) - 1]));
	if (e.limit !== void 0 && e.limitManual !== !1) return e.limit;
	let n = Math.min(5, t) - 1;
	return e.task === "composition" ? ct[n] : e.task === "number-quantity" || e.task === "comparison" && e.quantityPictures ? [
		3,
		5,
		7,
		10,
		20
	][n] : [
		"neighbors",
		"comparison",
		"parity"
	].includes(e.task) ? st[n] : e.limit;
}
function gt(e, t = 6) {
	return e.limit !== void 0 && e.limitManual !== !1 || e.task === "composition" ? ht(e, t) : ht(e, 6);
}
// src/reading.ts
var _t = [..."аеёиоуыэюя"], K = [..."бвгджзйклмнпрстфхцчшщ"], vt = [..."абвгдеёжзийклмнопрстуфхцчшщъыьэюя"], yt = {
	VV: "Гласный + гласный",
	CV: "Прямые: согласный + гласный",
	VC: "Обратные: гласный + согласный",
	VCV: "Гласный + согласный + гласный",
	CCV: "Согласный + согласный + гласный",
	VCC: "Гласный + согласный + согласный",
	CVC: "Согласный + гласный + согласный",
	CCCV: "Три согласных + гласный",
	CCVC: "Два согласных + гласный + согласный",
	CVCC: "Согласный + гласный + два согласных",
	VCCC: "Гласный + три согласных"
}, bt = (e) => e.normalize("NFC").toLocaleLowerCase("ru").replace(/\u0301/g, ""), xt = (e) => {
	let t = D(e), n = e.mode === "reading" && t < 6 ? fe[Math.min(4, t - 1)] : [1, Infinity], r = e.mode === "reading" && t <= 2;
	return {
		available: vt,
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
}, q = (e) => e.contentKinds ?? ["words"], St = (e) => (e.syllablePatterns ?? (e.mode === "reading" ? Object.keys(yt) : ["CV", "VC"])).filter((t) => !(e.reading?.excludeClusters && t.includes("CC"))), Ct = (e) => RegExp("[" + K.join("") + "]{2}").test(bt(e));
function wt(e, t) {
	let n = {
		...xt(t),
		min: t.reading?.min ?? 1,
		max: t.reading?.max ?? Infinity,
		excludeClusters: t.reading?.excludeClusters ?? !1,
		withoutVowelReduction: t.reading?.withoutVowelReduction ?? !1,
		withoutConsonantChanges: D(t) <= 2 && (t.reading?.withoutConsonantChanges ?? !1)
	}, r = bt(e.label), i = [...r], a = S(e), o = e.readingPhenomena ?? de(e.label, e.phonemes);
	return !a && (n.withoutVowelReduction && (!o || o.vowelReduction) || n.withoutConsonantChanges && (!o || o.consonantChange)) ? !1 : /^[а-яё]+$/.test(r) && i.every((e) => n.available.includes(e)) && (a === "letters" || n.required.every((e) => i.includes(e))) && (!n.excludeClusters || !Ct(r)) && (!!a || i.length >= n.min && i.length <= n.max);
}
function Tt(e) {
	if (/[еяёю]/.test(e) || /[жшц][и]|[чщй][ыэ]|[гкх][ы]/.test(e)) return null;
	let t = [...e], n = t.map((e, n) => K.includes(e) && ([
		"ч",
		"щ",
		"й"
	].includes(e) || t[n + 1] === "и" && ![
		"ж",
		"ш",
		"ц"
	].includes(e)) ? e + "'" : e), r = "бвгджз", i = "пфктшсцчщх";
	if (r.includes(t.at(-1))) return null;
	for (let e = 0; e < t.length - 1; e++) {
		let n = t[e], a = t[e + 1];
		if (K.includes(n) && K.includes(a) && (r.includes(n) && i.includes(a) || i.includes(n) && r.replace("в", "").includes(a))) return null;
	}
	let a = {};
	return n.forEach((e, r) => {
		let i = t[r], o = r > 0 && K.includes(t[r - 1]) ? n[r - 1] : null, s = r < t.length - 1 && K.includes(t[r + 1]) ? n[r + 1] : null, c = !(K.includes(i) && s?.endsWith("'"));
		(a[e] ??= []).push({
			position: r === 0 ? "начало" : r === t.length - 1 ? "конец" : "середина",
			before: K.includes(i) ? o : null,
			after: K.includes(i) ? s : null,
			index: r,
			letter: i,
			letterIndex: r,
			eligibility: c ? "eligible" : "before_soft_consonant"
		});
	}), {
		phonemes: n,
		sounds: a
	};
}
function Et(e) {
	if (![
		"reading",
		"automation",
		"differentiation"
	].includes(e.mode) || !q(e).includes("syllables")) return [];
	let t = e.mode === "reading" ? xt(e).available : vt, n = {
		C: K.filter((e) => t.includes(e)),
		V: _t.filter((e) => t.includes(e))
	}, r = [];
	for (let t of St(e)) {
		let i = [""];
		for (let e of t) i = i.flatMap((t) => n[e].map((e) => t + e));
		if (e.mode === "reading" && (i = i.filter((t) => (e.reading?.required || []).every((e) => t.includes(e)))), i.length > 2400) {
			let e = Math.ceil(i.length / 2400);
			i = i.filter((t, n) => n % e === 0);
		}
		for (let n of i) {
			let i = e.mode === "reading" ? {} : Tt(n);
			if (i === null) continue;
			let a = {
				id: "combination:" + n,
				label: n,
				textMaterial: {
					text: n,
					unit: "syllable"
				},
				materialKind: "syllables",
				syllablePattern: t,
				topic: null,
				subcategory: null,
				position: "",
				type: null,
				opposition: [],
				weight: 100,
				images: 0,
				...i
			};
			(e.mode === "reading" || e.targetSlots?.[t] === void 0 || e.targetSlots[t].some((t) => e.sounds.includes(a.phonemes?.[t] || ""))) && (e.mode !== "reading" || wt(a, e)) && r.push(a);
		}
	}
	return r;
}
var Dt = (e) => Math.min(4, Math.max(1, Math.round(e.syllableChainLength || 1)));
function Ot(e, t) {
	let n = /* @__PURE__ */ new Map(), r = /* @__PURE__ */ new Map();
	for (let t of e) {
		let e = t.syllablePattern || "", r = n.get(e) || [];
		r.push(t), n.set(e, r);
	}
	for (let e of n.values()) {
		let n = e.length;
		for (let i = 0; i < Math.min(n, 120); i++) {
			let a = Math.floor(i * n / Math.min(n, 120));
			for (let i of [
				1,
				-1,
				2
			]) {
				let o = Array.from({ length: t }, (r, o) => e[(a + o * i + n * t) % n]);
				if (n >= t && new Set(o.map((e) => e.id)).size !== t) continue;
				let s = o.map((e) => e.label).join("–");
				r.set(s, {
					...o[0],
					id: "chain:" + o.map((e) => e.id).join("|"),
					label: s,
					textMaterial: {
						text: s,
						unit: "syllable"
					},
					syllableParts: o,
					phonemes: o.every((e) => e.phonemes) ? o.flatMap((e) => e.phonemes || []) : void 0,
					sounds: void 0
				});
			}
		}
	}
	return [...r.values()];
}
function kt(e, t) {
	let n = [...t.mode === "reading" && q(t).includes("letters") ? xt(t).available.map((e) => ({
		id: "letter:" + e,
		label: e,
		textMaterial: {
			text: e,
			unit: "letter"
		},
		materialKind: "letters",
		topic: null,
		subcategory: null,
		position: "",
		type: null,
		opposition: [],
		weight: 100,
		images: 0
	})) : [], ...Et(t)].concat((t.additional || []).flatMap((e) => kt([], e.learning))), r = /* @__PURE__ */ new Map();
	for (let e of n) r.set(e.label, e);
	return [...e, ...r.values()];
}
var At = "АЕЁИОУЫЭЮЯ", jt = /* @__PURE__ */ new Set(/* @__PURE__ */ "БЛ.БР.ВЗ.ВЛ.ВН.ВР.ГЛ.ГН.ГР.ДВ.ДР.ЖД.ЗВ.ЗД.ЗЛ.ЗН.КВ.КЛ.КР.ПЛ.ПР.СВ.СЛ.СМ.СН.СП.СТ.СТВ.СТЛ.СТН.СТР.ТВ.ТР.ФЛ.ФР.ХВ.ХЛ.ХР.ЧТ.ШЛ.ШН.СКВ.СКЛ.СКР.СПЛ.СПР.ВСТ.ВСТР".split("."));
function Mt(e, t, n) {
	let r = t + 1, i = e.slice(r, n);
	if (i.length === 0) return n;
	let a = i.lastIndexOf("Ъ");
	if (a !== -1) return r + a + 1;
	let o = i.lastIndexOf("Ь");
	if (o !== -1) return o === i.length - 1 ? r : r + o + 1;
	let s = i.lastIndexOf("Й");
	if (s !== -1) return r + s + 1;
	if (i.length === 1) return r;
	for (let e = 0; e < i.length - 1; e++) if (jt.has(i.slice(e).join(""))) return r + e;
	return n - 1;
}
function Nt(e) {
	let t = [...e], n = t.flatMap((e, t) => e === "́" ? [] : [{
		char: e.toLocaleUpperCase("ru"),
		index: t
	}]), r = n.map((e) => e.char), i = r.flatMap((e, t) => At.includes(e) ? [t] : []);
	if (i.length < 2) return e;
	let a = new Set(i.slice(0, -1).map((e, t) => n[Mt(r, e, i[t + 1])].index));
	return t.map((e, t) => (a.has(t) ? "-" : "") + e).join("");
}
Object.freeze({
	bankMinimum: 96,
	placedMinimum: 48,
	gap: 8
});
// src/learning.ts
var J = {
	"Ранний онтогенез": [
		"м",
		"м'",
		"н",
		"н'",
		"п",
		"п'",
		"б",
		"б'",
		"т",
		"т'",
		"д",
		"д'",
		"к",
		"к'",
		"г",
		"г'",
		"х",
		"х'",
		"в",
		"в'",
		"ф",
		"ф'"
	],
	Гласные: [
		"а",
		"о",
		"у",
		"ы",
		"э",
		"и"
	],
	Свистящие: [
		"с",
		"с'",
		"з",
		"з'",
		"ц"
	],
	Шипящие: [
		"ш",
		"ж",
		"ч'",
		"щ'"
	],
	Соноры: [
		"й'",
		"р",
		"р'",
		"л",
		"л'"
	]
}, Pt = {
	materialDifficulty: 6,
	mode: "any",
	sounds: [],
	rules: {},
	preferShared: !1,
	excludedSounds: []
};
function Y(t, n, r, i = !0) {
	if (t.speechName) return !1;
	if (t.syllableParts?.length) return [
		"reading",
		"automation",
		"differentiation"
	].includes(r.mode) && q(r).includes("syllables") && t.syllableParts.length === Dt(r) && t.syllableParts.every((e) => Y(e, n, r, i));
	let a = n.longStructures ? ee(t.label) : -1, o = a >= 0 ? n.longStructures.includes(a) : t.type === null ? n.untyped : n.types.includes(t.type), s = r.topics ?? (n.topic ? [n.topic] : []), c = r.categoryPaths === void 0 ? s.length > 0 && s.some((e) => t.topic === e && (!r.subtopics?.[e]?.length || r.subtopics[e].includes(t.subcategory || ""))) : v(t.categories, r.categoryPaths, r.categoryPathsExact), l = S(t), d = ([
		"reading",
		"automation",
		"differentiation"
	].includes(r.mode) ? q(r).includes(l || "words") && (l !== "syllables" || St(r).includes(t.syllablePattern)) : !l) && (r.mode === "reading" ? wt(t, r) && (!!l || o) && (!!l || !r.sounds.length || r.sounds.some((e) => h(t, e, r))) : r.mode === "any" ? !0 : r.mode === "lexical" ? c : r.mode === "structure" ? o : (l === "syllables" || o) && r.sounds.some((e) => h(t, e, r))), m = (r.exclusionsEdited === !1 ? [] : r.excludedSounds || []).filter((e) => !r.sounds.includes(e)), _ = (r.mode === "reading" && !r.sounds.length || !m.length || !!t.phonemes && !m.some((e) => g(t, e))) && (!u(r) || r.sounds.every((n) => f(t, n, r.rules[n] || e(r.mode))) && (r.sharedSoundPreference !== "exclude" || p(t, r) < 2)), y = d && (!n.noOpposition || r.mode !== "automation" || r.sounds[0] !== "р" || !xe(t)), b = (e) => e === "automation" || e === "differentiation", x = (e) => r.mode === "lexical" && b(e.mode) || b(r.mode) && e.mode === "lexical", te = (e) => ({
		...e,
		materialDifficulty: r.materialDifficulty ?? e.materialDifficulty,
		selectionMode: r.selectionMode ?? e.selectionMode
	}), C = r.additional || [], w = C.filter((e) => !x(e.learning)), T = C.filter((e) => x(e.learning)), ne = y && (!i || ce(t, {
		...r,
		topics: s
	})), re = w.some((e) => Y(t, e.filters, te(e.learning), i)), E = !T.length || T.some((e) => Y(t, e.filters, te(e.learning), i));
	return _ && (ne || re) && E && !(r.exclusions || []).some((e) => Y(t, e.filters, e.learning, !1));
}
function X(e, t, n, r = !0) {
	if (n.namingLanguage && n.mode === "lexical") {
		let i = n.namingLanguage;
		return X(e, t, {
			...n,
			namingLanguage: void 0
		}, r).flatMap((e) => {
			let t = e.translations?.[i];
			return t?.text && !t.disputed && e.variants?.length ? [{
				...e,
				label: t.text
			}] : [];
		});
	}
	let i = !r || n.selectionMode === "approved", a = i ? {
		...n,
		selectionMode: "approved"
	} : n;
	if (n.mode === "math") return mt(n.math, i ? 6 : D(n)).map((e) => O(e, a)).filter(k);
	if (n.mode === "exercise" && n.exercise && ([
		"composition",
		"neighbors",
		"parity"
	].includes(n.exercise.task) || n.exercise.task === "comparison" && !n.exercise.quantityPictures)) return Qe([], {
		...n.exercise,
		limit: gt(n.exercise, i ? 6 : D(n))
	}, i || D(n) === 6 ? void 0 : D(n), [], a).filter(k);
	let o = new Map(e.filter((e) => e.aliasOf).map((e) => [e.id, e.aliasOf])), s = n.selectionMode === "approved" ? new Set((n.approvedWordIds || []).map((e) => o.get(e) ?? e)) : null, c = (e) => O(e, a), l = (e) => ye(e) && (!s || s.has(e.formOf ?? e.id)) && (i || be(e)), u = n.mode === "lexical" ? n.additional?.filter((e) => e.learning.mode === "lexical") : void 0, d = (e) => !n.categoryPaths?.length || n.mode === "reading" && !!S(e) || v(e.categories, n.categoryPaths, n.categoryPathsExact) || u?.some(({ learning: t }) => v(e.categories, t.categoryPaths ?? [], t.categoryPathsExact)) === !0;
	if (n.mode === "exercise") {
		if (!n.exercise) return [];
		let o = new Set((n.exclusions || []).flatMap((t) => X(e, t.filters, t.learning, !1).map((e) => e.formOf ?? e.id)));
		return Qe((n.exercise.task === "riddles" && n.riddleSource ? X(e, t, {
			...n.riddleSource,
			materialDifficulty: n.materialDifficulty,
			riddleSource: void 0
		}, r).filter((e) => e.riddles?.length) : e.filter((e) => l(e) && d(e) && (!n.queryConstraint || y(e, n.queryConstraint, n))).map(c).filter(k)).filter((e) => !o.has(e.formOf ?? e.id)), {
			...n.exercise,
			limit: gt(n.exercise, i ? 6 : D(n))
		}, i || D(n) === 6 ? void 0 : D(n), e, a).filter(k);
	}
	let f = [
		"reading",
		"automation",
		"differentiation",
		"structure",
		"search"
	], p = f.includes(n.mode) || n.additional?.some((e) => f.includes(e.learning.mode)), h = new Map(e.filter((e) => !e.aliasOf).map((e) => [e.id, e])), g = e.filter((e) => e.aliasOf && e.formRole && h.has(e.aliasOf)).flatMap((e) => {
		let t = h.get(e.aliasOf);
		return !p && (!["any", "lexical"].includes(n.mode) || t.variants?.length || !e.variants?.length) ? [] : [{
			...e,
			aliasOf: void 0,
			formOf: t.id,
			weight: e.formWeight ?? t.weight,
			categories: t.categories,
			topic: t.topic,
			subcategory: t.subcategory
		}];
	}), _ = kt([...e, ...g], n), ee = Dt(n), b = (ee > 1 && [
		"reading",
		"automation",
		"differentiation"
	].includes(n.mode) && q(n).includes("syllables") ? [..._.filter((e) => S(e) !== "syllables"), ...Ot(_.filter((e) => S(e) === "syllables" && d(e) && Y(e, t, n, !1)), ee)] : _).filter((e) => (!n.queryConstraint || y(e, n.queryConstraint, n)) && l(e) && d(e) && Y(e, t, n, !1)).map(c).filter(k).map((e) => n.mode === "lexical" || n.additional?.some((e) => e.learning.mode === "lexical") ? {
		...e,
		weight: Se(e, !0)
	} : e).filter((e) => i || be(e)), x = /* @__PURE__ */ new Map();
	for (let e of b) {
		let t = e.formOf ?? e.id, n = x.get(t);
		(!n || !n.variants?.length && e.variants?.length || !!n.variants?.length == !!e.variants?.length && e.weight > n.weight) && x.set(t, e);
	}
	return [...x.values()].map((e) => {
		let t = m(e, n);
		return t > 1 ? {
			...e,
			selectionPriority: t
		} : e;
	});
}
var Ft = {
	а: ["о"],
	о: ["а", "у"],
	у: ["о"],
	ы: ["и"],
	и: ["ы"],
	м: ["м'", "н"],
	"м'": ["м", "н'"],
	н: ["н'", "м"],
	"н'": ["н", "м'"],
	п: ["п'", "б"],
	"п'": ["п", "б'"],
	б: ["б'", "п"],
	"б'": ["б", "п'"],
	т: [
		"т'",
		"д",
		"ц"
	],
	"т'": [
		"т",
		"д'",
		"ч'"
	],
	д: ["д'", "т"],
	"д'": ["д", "т'"],
	к: [
		"к'",
		"г",
		"х"
	],
	"к'": [
		"к",
		"г'",
		"х'"
	],
	г: ["г'", "к"],
	"г'": ["г", "к'"],
	х: ["х'", "к"],
	"х'": ["х", "к'"],
	в: [
		"в'",
		"ф",
		"л"
	],
	"в'": [
		"в",
		"ф'",
		"л'"
	],
	ф: [
		"ф'",
		"в",
		"с"
	],
	"ф'": [
		"ф",
		"в'",
		"с'"
	],
	с: [
		"с'",
		"з",
		"ш",
		"ц",
		"щ'",
		"ф"
	],
	"с'": [
		"с",
		"з'",
		"ц",
		"щ'",
		"ч'",
		"ф'"
	],
	з: [
		"з'",
		"с",
		"ж"
	],
	"з'": [
		"з",
		"с'",
		"ж"
	],
	ц: [
		"с",
		"с'",
		"ч'",
		"т"
	],
	ш: [
		"с",
		"ж",
		"щ'",
		"ч'"
	],
	ж: [
		"з",
		"ш",
		"щ'"
	],
	"ч'": [
		"т'",
		"щ'",
		"ц",
		"с'"
	],
	"щ'": [
		"с'",
		"ш",
		"ч'"
	],
	"й'": [
		"л'",
		"р",
		"р'"
	],
	р: [
		"р'",
		"л",
		"л'",
		"й'"
	],
	"р'": [
		"р",
		"л",
		"л'",
		"й'"
	],
	л: [
		"л'",
		"р",
		"р'",
		"в",
		"в'",
		"й'"
	],
	"л'": [
		"л",
		"р",
		"р'",
		"й'",
		"в'"
	]
}, It = [
	...J.Свистящие,
	...J.Шипящие,
	...J.Соноры
], Lt = {
	с: ["ж"],
	"с'": ["ж"],
	з: [
		"ш",
		"ч'",
		"щ'"
	],
	"з'": [
		"ш",
		"ч'",
		"щ'"
	]
};
function Rt(e) {
	let t = [...Ft[e] || [], ...Lt[e] || []];
	return J.Шипящие.includes(e) && t.push(...J.Свистящие), [...new Set(t)].filter((t) => t !== e);
}
function zt(e) {
	let t = Rt(e);
	return J.Свистящие.includes(e) && t.push("р", "р'", "л"), (J["Ранний онтогенез"].includes(e) || J.Гласные.includes(e)) && t.push(...It), [...new Set(t)].filter((t) => t !== e);
}
function Bt(e, t, n) {
	let r = n ? e.mode === "automation" ? [t] : [.../* @__PURE__ */ new Set([...e.sounds, t])] : e.sounds.filter((e) => e !== t), i = e.exclusionsEdited === !0 || e.exclusionsEdited === void 0 && !!e.excludedSounds?.length, a = (i ? e.excludedSounds || [] : [...new Set(r.flatMap(zt))]).filter((e) => !r.includes(e));
	return {
		...e,
		sounds: r,
		excludedSounds: a,
		exclusionsEdited: i
	};
}
function Vt(e) {
	let t = [...new Set(e.sounds)], n = {
		...e,
		sounds: t,
		rules: Object.fromEntries(Object.entries(e.rules).filter(([e]) => t.includes(e))),
		excludedSounds: (e.excludedSounds || []).filter((e) => !t.includes(e))
	};
	return t.length === 1 ? Bt({
		...n,
		mode: "automation"
	}, t[0], !0) : {
		...n,
		mode: t.length > 1 ? "differentiation" : "automation"
	};
}
var Ht = [
	["phonetics", 1],
	["morphology", 2],
	["semantics", 4],
	["translations", 8]
];
function Ut(e, t) {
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
function Wt(e) {
	if (!Array.isArray(e)) throw Error("Библиотека должна быть массивом.");
	let t = /* @__PURE__ */ new Set();
	for (let n of e) {
		if (!n || typeof n.id != "string" || !n.id || t.has(n.id) || typeof n.label != "string" || !Number.isFinite(n.weight) || !Array.isArray(n.opposition)) throw Error("Некорректная запись библиотеки.");
		t.add(n.id);
	}
	return e;
}
async function Gt(e, t) {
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
var Kt = /* @__PURE__ */ new Map();
function qt(e) {
	let t = Kt.get(e);
	return t || (t = Gt(e).catch((t) => {
		throw Kt.delete(e), t;
	}), Kt.set(e, t)), t;
}
async function Jt(e, t, n = 15) {
	let r = new URL(".", e).href;
	try {
		let e = await qt(r + "library-index.json"), i = await Promise.all(Ht.filter(([, e]) => n & e).map(async ([e]) => {
			let t = await qt(r + "library-sections/" + e + ".json");
			if (t.section !== e) throw Error("Incorrect runtime section");
			return t;
		}));
		if (t?.aborted) throw new DOMException("Aborted", "AbortError");
		return Wt(Ut(e, i));
	} catch (n) {
		if (t?.aborted) throw n;
		return Wt(await Gt(e, t));
	}
}
// src/model.ts
var Z = {
	topic: "",
	subcategory: "",
	position: "",
	types: Array.from({ length: 15 }, (e, t) => t + 1),
	untyped: !0,
	noOpposition: !1
};
// src/task-material-policy.ts
function Yt(e, t) {
	return (t.exclusionsEdited === !1 ? [] : t.excludedSounds || []).filter((e) => !t.sounds.includes(e)).some((t) => g(e, t)) ? !1 : t.mode === "lexical" ? !(e.categories || []).some((e) => (t.categoryPaths?.length ? t.categoryPaths : t.topics || []).some((t) => e === t || e.startsWith(t + "/") || t.startsWith(e + "/"))) : ![
		"automation",
		"search",
		"differentiation"
	].includes(t.mode) || !t.sounds.some((n) => t.searchTarget === "letter" ? !!e.letters?.[n]?.length : g(e, n));
}
var Xt = (e, t) => {
	let n = 0;
	for (; n < e.length && n < t.length && e[n] === t[n];) n++;
	return n;
};
function Zt(e, t) {
	if (t.mode === "lexical") {
		let n = t.categoryPaths?.length ? t.categoryPaths : t.topics || [], r = n.filter((e) => !n.some((t) => t !== e && e.startsWith(t + "/"))), i = 3;
		for (let t of r) for (let n of e.categories || []) {
			let e = t.split("/"), r = n.split("/"), a = Xt(e, r), o = a >= 2 && a === e.length - 1 && a < r.length ? 0 : a >= 2 ? 1 : a === 1 ? 2 : 3;
			i = Math.min(i, o);
		}
		return i;
	}
	return [
		"automation",
		"search",
		"differentiation"
	].includes(t.mode) && t.searchTarget !== "letter" ? [...new Set(Object.values(J).filter((e) => e.some((e) => t.sounds.includes(e))).flat().filter((e) => !t.sounds.includes(e)))].some((t) => g(e, t)) ? 0 : t.sounds.flatMap(Rt).some((t) => g(e, t)) ? 1 : 2 : 2;
}
// src/conveyor.ts
function Qt(e, t) {
	return [
		"automation",
		"differentiation",
		"search"
	].includes(t.mode) ? t.searchTarget === "letter" ? !t.sounds.some((t) => !!e.letters?.[t]?.length) : !t.sounds.some((t) => g(e, t)) : !0;
}
// src/workshop-material-worker.ts
var Q = globalThis, $t, en = (e) => $t ??= Jt(e).catch((e) => {
	throw $t = void 0, e;
}), tn = (e) => e?.split("/").pop();
function $(e) {
	let t = e.exercise?.prompt, n = e.exercise?.response, r = t?.kind === "text" ? t.text : t?.kind === "image" ? t.label : e.label, i = t?.kind === "image" ? t.src : t ? void 0 : e.variants?.[0]?.src;
	return {
		id: e.id,
		word: r,
		syllables: Nt(r),
		image: tn(i),
		answer: n?.kind === "text" ? n.text : e.answer,
		prompt: t,
		response: n,
		band: e.selectionProfile?.band,
		number: e.numericValue
	};
}
Q.onmessage = (t) => {
	let n = t.data;
	(async () => {
		try {
			let t = await en(n.url), r = n.presets[0];
			if (!r) throw Error("Учебная задача не выбрана");
			let i = {
				...structuredClone(r.learning),
				materialDifficulty: n.level
			};
			if (n.presets.length > 1 && (i = {
				...i,
				categoryPaths: [...new Set(n.presets.flatMap((e) => e.learning.categoryPaths || []))]
			}), i.mode === "math" && (i = {
				...i,
				math: {
					...i.math,
					from: n.from,
					target: n.to
				}
			}), ["automation", "differentiation"].includes(i.mode) && n.sounds) {
				let t = [
					"",
					"начало",
					"середина",
					"конец"
				][n.pos], r = {
					...e(i.mode),
					...t ? { positions: [t] } : {}
				}, a = i.mode === "differentiation" && i.sounds.length > 1 ? [n.sounds, ...i.sounds.slice(1).filter((e) => e !== n.sounds)] : [n.sounds];
				i = Vt({
					...i,
					sounds: a,
					rules: {
						...i.rules,
						[n.sounds]: r
					}
				});
			}
			let a = (e) => (e || []).map((e) => ({
				learning: e.learning,
				filters: e.filters || Z
			}));
			i = {
				...i,
				additional: [...i.additional || [], ...a(n.additional)],
				exclusions: [...i.exclusions || [], ...a(n.exclusions)]
			};
			let o = n.groupRules?.length ? [...new Map(n.groupRules.flatMap((e) => X(t, e.filters || Z, {
				...e.learning,
				materialDifficulty: n.level,
				additional: [...e.learning.additional || [], ...a(n.additional)],
				exclusions: [...e.learning.exclusions || [], ...a(n.exclusions)]
			})).map((e) => [e.id, e])).values()] : X(t, r.filters || Z, i), s = i.mode !== "math" && i.mode !== "exercise" && !i.contentKinds?.includes("letters"), c = o.filter((e) => {
				if (!s) return !0;
				let t = e.label.length, r = e.syllableCount ?? (e.label.match(/[аеёиоуыэюя]/gi) || []).length;
				return t >= n.min && t <= n.max && r >= n.syllMin && r <= n.syllMax;
			}), l = Ce(n.presentation === "pictures" && i.mode !== "math" && i.mode !== "exercise" ? c.filter((e) => e.variants?.length) : c).sort((e, t) => (e.selectionProfile?.band ?? 6) - (t.selectionProfile?.band ?? 6) || t.weight - e.weight);
			if (n.singleGroup && n.groupRules?.length === 1) {
				let e = n.groupRules[0], r = {
					...e.learning,
					materialDifficulty: n.level,
					additional: [...e.learning.additional || [], ...a(n.additional)],
					exclusions: [...e.learning.exclusions || [], ...a(n.exclusions)]
				}, i = e.filters || Z, o = new Set(X(t, i, r, !1).map((e) => e.id)), s = new Set((r.exclusions || []).flatMap((e) => X(t, e.filters, e.learning, !1).map((e) => e.id))), c = X(t, i, {
					...Pt,
					materialDifficulty: n.level,
					contentKinds: r.contentKinds,
					additional: a(n.additional),
					exclusions: a(n.exclusions)
				}), u = new Set(l.map((e) => e.label.toLocaleLowerCase("ru"))), d = Ce(c.filter((e) => !o.has(e.id) && !s.has(e.id) && !u.has(e.label.toLocaleLowerCase("ru")) && Qt(e, r) && Yt(e, r) && (r.mode !== "lexical" || !!e.categories?.length) && (![
					"automation",
					"differentiation",
					"search"
				].includes(r.mode) || r.searchTarget === "letter" || !!e.phonemes) && (r.mode !== "structure" || e.type != null) && (n.presentation !== "pictures" || !!e.variants?.length) && e.label.length >= n.min && e.label.length <= n.max && (e.syllableCount ?? (e.label.match(/[аеёиоуыэюя]/gi) || []).length) >= n.syllMin && (e.syllableCount ?? (e.label.match(/[аеёиоуыэюя]/gi) || []).length) <= n.syllMax).map((e) => A(e, r)).filter((e) => !!e)).sort((e, t) => Zt(e, r) - Zt(t, r) || t.weight - e.weight);
				if (![
					"lexical",
					"automation",
					"differentiation",
					"search",
					"structure"
				].includes(r.mode)) {
					Q.postMessage({
						id: n.id,
						error: "Для этого условия пока не настроен подбор неподходящих карточек.",
						rows: []
					});
					return;
				}
				if (!l.length || !d.length) {
					Q.postMessage({
						id: n.id,
						error: "Недостаточно подходящих и неподходящих элементов для проверки условия.",
						rows: []
					});
					return;
				}
				let f = [];
				for (let e = 0; e < Math.max(l.length, d.length); e++) e < l.length && f.push({
					...$(l[e]),
					matchesGroup: !0
				}), e < d.length && f.push({
					...$(d[e]),
					matchesGroup: !1
				});
				Q.postMessage({
					id: n.id,
					rows: f
				});
				return;
			}
			Q.postMessage({
				id: n.id,
				rows: l.map($)
			});
		} catch (e) {
			Q.postMessage({
				id: n.id,
				error: e instanceof Error ? e.message : String(e),
				rows: []
			});
		}
	})();
};
