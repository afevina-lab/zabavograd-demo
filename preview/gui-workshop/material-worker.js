// src/syllable-structure.ts
function e(e) {
	let t = e.toLowerCase().replaceAll("́", "");
	if (!/^[а-яё]+$/.test(t) || (t.match(/[аеёиоуыэюя]/g)?.length ?? 0) < 5) return -1;
	let n = t.replace(/[ьъ]/g, "").match(/[бвгджзйклмнпрстфхцчшщ]{2,}/g)?.length ?? 0, r = !/[аеёиоуыэюя]$/.test(t);
	return n >= 2 ? 4 : n ? r ? 3 : 2 : +!!r;
}
// src/settings/topic-navigation.ts
function t(e) {
	let t = [...new Set(e)];
	return t.filter((e) => !t.some((t) => t !== e && t.startsWith(e + "/")));
}
function n(e, n, r = !1) {
	return r ? t(e || []).some((e) => n.includes(e)) : (e || []).some((e) => n.some((t) => e === t || e.startsWith(t + "/")));
}
// src/speech-difficulty.ts
var r = /* @__PURE__ */ new Set([
	"а",
	"о",
	"у",
	"ы",
	"э",
	"и"
]), i = (e) => e.toLocaleLowerCase("ru").replace(/[’ь]/g, "'").replace(/^[йчщ]$/u, (e) => e + "'"), a = /* @__PURE__ */ new Set([
	"с",
	"с'",
	"з",
	"з'",
	"л'"
]), o = /* @__PURE__ */ new Set([
	"ц",
	"ш",
	"ж",
	"ч'",
	"щ'",
	"л"
]), s = /* @__PURE__ */ new Set(["р", "р'"]);
function c(e) {
	let t = i(e);
	return s.has(t) ? 4 : o.has(t) ? 3 : a.has(t) ? 2 : 1;
}
function l(e) {
	let t = [[]];
	for (let n of e) n === " " || n === "-" ? t.at(-1).length && t.push([]) : t.at(-1).push(i(n));
	let n = t.filter((e) => e.length).map((e) => {
		let t = e.filter((e) => r.has(e)).length;
		if (!t) return null;
		let n = 0, i = [];
		for (let t of [...e, "а"]) r.has(t) ? (n > 1 && i.push(n), n = 0) : n++;
		let a = !r.has(e.at(-1)), o = i.length, s = i.some((e) => e >= 3);
		return o ? t >= 5 ? 5 : t === 4 ? o === 1 && !s ? 4 : 5 : t === 3 ? s || o >= 3 ? 5 : o === 1 && !a ? 3 : 4 : s ? o >= 2 ? 5 : 4 : o === 1 ? 3 : o === 2 ? 4 : 5 : t <= 2 && !a ? 1 : t <= 2 || t === 3 && !a ? 2 : t === 3 ? 3 : 4;
	});
	return !n.length || n.some((e) => e === null) ? null : Math.max(...n.map((e) => e));
}
function u(e, t = []) {
	if (!e.phonemes?.length) return null;
	let n = e.phonemes.map(i), r = new Set(t.map(i)), a = l(n);
	if (a === null) return null;
	let o = n.filter((e) => e !== " " && e !== "-" && !r.has(e)), s = Math.max(1, ...o.map(c)), u = n.filter((e) => r.has(e)).length, d = o.filter((e) => c(e) > 1).length;
	return Math.min(5, Math.max(s, a) + +(u >= 2 || d >= 2));
}
function d(e) {
	return e === "prototype" ? 1 : e === "typical" || e === void 0 ? 2 : e === "atypical" ? 4 : e === "conditional" ? 5 : 2;
}
function f(e, t) {
	let n = e.categoryTypicality;
	if (!n) return null;
	let r = t.categoryPaths?.length ? t.categoryPaths : t.topics?.length ? t.topics : [];
	if (!r.length) return null;
	let i = Object.entries(n).filter(([e]) => r.some((t) => e === t || e.startsWith(t + "/")));
	return i.length ? Math.min(...i.map(([, e]) => d(e))) : null;
}
function p(e, t) {
	let n = t.materialDifficulty;
	if (!n || t.selectionMode === "approved" || n >= 5) return !0;
	if (t.mode === "automation" || t.mode === "differentiation") {
		let r = u(e, t.sounds);
		return r !== null && r <= n;
	}
	if (t.mode === "lexical") {
		let r = f(e, t);
		return r === null || r <= n;
	}
	return !0;
}
// src/reading-phenomena.ts
var m = "аэоуыиеёюя", h = "бвгджзйклмнпрстфхцчшщ";
function g(e, t) {
	if (!t?.length) return null;
	let n = [...e.toLocaleLowerCase("ru").replace(/\u0301/g, "")], r = t.map((e) => e.replace(/[’']/g, "")), i = n.filter((e) => m.includes(e)), a = r.filter((e) => "аэоуыи".includes(e)), o = {
		е: "э",
		ё: "о",
		ю: "у",
		я: "а"
	}, s = i.length !== a.length || i.some((e, t) => "оея".includes(e) && (o[e] || e) !== a[t]), c = n.filter((e, t) => "еёюя".includes(e) && (t === 0 || m.includes(n[t - 1]) || "ьъ".includes(n[t - 1]))).length, l = r.filter((e) => h.includes(e)).filter((e) => e === "й" && c ? (c--, !1) : !0), u = n.filter((e) => h.includes(e));
	return {
		vowelReduction: s,
		consonantChange: l.length !== u.length || u.some((e, t) => e !== l[t])
	};
}
// src/material-difficulty-profile.ts
var _ = (e) => e.materialDifficulty ?? 6, v = [
	[2, 4],
	[3, 5],
	[4, 7],
	[5, 9],
	[7, Infinity]
], y = {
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
function b(e) {
	if (e.materialKind === "letters") return 1;
	if (e.materialKind === "syllables") return y[e.syllablePattern || ""] ?? 5;
	let t = [...e.label.normalize("NFC").replace(/\u0301/g, "")].length, n = e.readingPhenomena ?? g(e.label, e.phonemes), r = /[бвгджзйклмнпрстфхцчшщ]{2}/iu.test(e.label);
	return t <= 4 && !r && n && !n.vowelReduction && !n.consonantChange ? 1 : t <= 5 && !r && n && !n.vowelReduction && !n.consonantChange ? 2 : t >= 7 && (t >= 10 || /[бвгджзйклмнпрстфхцчшщ]{3}/iu.test(e.label) || r && n?.consonantChange && n?.vowelReduction) ? 5 : t <= 7 ? 3 : t <= 9 ? 4 : 5;
}
function x(e) {
	let t = e.acquisitionAge, n = typeof t == "number" && Number.isFinite(t) ? t <= 3 ? 1 : t <= 5 ? 2 : t <= 7 ? 3 : t <= 12 ? 4 : 5 : 1, r = e.weight >= 75 ? 1 : e.weight >= 55 ? 2 : e.weight >= 35 ? 3 : e.weight >= 15 ? 4 : 5;
	return Math.max(n, r);
}
function ee(e, t) {
	return Math.max(x(e), f(e, t) ?? 1);
}
function S(e, t) {
	let n = _(t);
	if (n === 6 || t.selectionMode === "approved") {
		let { selectionProfile: n, selectionManual: r, ...i } = e;
		return t.selectionMode === "approved" ? {
			...i,
			selectionManual: !0
		} : i;
	}
	let r = [t, ...(t.additional || []).map((e) => e.learning)], i = r.filter((e) => e.mode === "automation" || e.mode === "differentiation"), a = r.filter((e) => e.mode === "lexical"), o = r.some((e) => e.mode === "reading"), s = [];
	e.exercise && e.selectionProfile?.level === n && s.push(e.selectionProfile.band);
	let c = !e.materialKind && !e.mathBand && !["math"].includes(t.mode);
	c && s.push(x(e));
	for (let t of i) s.push(u(e, t.sounds) ?? 5);
	for (let t of a) s.push(ee(e, t));
	return o && s.push(b(e)), c && t.mode === "exercise" && t.categoryPaths?.length && s.push(f(e, t) ?? 1), c && t.mode === "exercise" && [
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
	].includes(t.exercise?.task || "") && s.push(l(e.phonemes || []) ?? 5), r.some((e) => e.mode === "structure") && s.push(e.phonemes?.length ? l(e.phonemes) ?? 5 : 5), e.mathBand && s.push(e.mathBand), s.length ? {
		...e,
		selectionManual: void 0,
		selectionProfile: {
			level: n,
			band: Math.max(...s),
			lexical: !i.length && !o && (a.length > 0 || t.mode === "any" || t.mode === "exercise" && !e.mathBand)
		}
	} : e;
}
// src/material-policy.ts
function te(e) {
	return !e.speechName && !e.aliasOf && !e.dataDisputed;
}
function C(e) {
	return te(e) && Number.isFinite(e.weight) && e.weight > 0;
}
function ne(e) {
	return e.phonemes === null ? !0 : e.phonemes ? e.phonemes.some((e) => [
		"р'",
		"л",
		"л'",
		"й",
		"й'"
	].includes(e)) : e.opposition.length > 0;
}
function re(e, t = !1) {
	return t ? e.taskWeights?.lexical_topic ?? e.weight : e.weight;
}
function ie(e) {
	let t = /* @__PURE__ */ new Map();
	for (let n of e) {
		let e = n.label.normalize("NFC").toLowerCase(), r = t.get(e);
		(!r || n.selectionProfile && r.selectionProfile && n.selectionProfile.band < r.selectionProfile.band) && t.set(e, n);
	}
	return [...t.values()];
}
// src/material-eligibility.ts
var w = (e) => {
	let t = e.selectionProfile;
	return !t || (!!e.materialKind || !!e.mathBand || t.level >= 5 || typeof e.acquisitionAge == "number" && Number.isFinite(e.acquisitionAge) && e.acquisitionAge <= [
		3,
		5,
		7,
		12
	][t.level - 1]) && t.band <= Math.min(5, t.level + 1);
};
function T(e, t) {
	let n = S(e, t);
	return te(n) && (t.selectionMode === "approved" || C(n)) && w(n) ? n : null;
}
function E(e, t) {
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
function ae(e, t, n) {
	let r = [e, ...t].map((e) => T(e, n));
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
var oe = {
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
function se(e, t) {
	let n = oe[e];
	return t === "four" ? n === 4 : t === "angles" ? n > 0 : t === "round" && n === 0;
}
[...[..."бвгдзклмнпрстфх"].map((e) => e + "-" + e + "'")];
// src/settings/compatibility.ts
var ce = {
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
}, D = ["Называние", "Вычисление"];
[...D], [...D], [...D], [...D];
var le = [
	"memory",
	"matching",
	"transformations",
	"sorting",
	"conveyor",
	"maze"
];
function ue(e, t, n = !1) {
	let r = ce[e === "maze" && n ? "arrows" : e] || [];
	return t.filter((e) => r.includes(e));
}
// src/task-registry.ts
var de = {}, O = ["Пара", "Воспроизведение"], k = [
	"Однозначное соответствие",
	"Классификация",
	"Воспроизведение",
	"Да/нет"
];
function fe(e, t) {
	return de[e] = t, le.filter((e) => ue(e, t).length > 0);
}
var A = (e, t, n, r, i, a = [], o = "available") => ({
	id: e,
	module: t,
	category: n,
	title: r,
	games: fe(e, i),
	requires: a,
	status: o,
	materialParameters: ["categoryPaths", "sourceId"],
	assignmentParameters: [
		"target",
		"sound",
		"level",
		"limit",
		"reverse"
	],
	displayParameters: [
		"presentation",
		"captions",
		"quantityPictures",
		"heterogeneous"
	],
	presentations: [
		"one-many",
		"speech-count",
		"whose-trace",
		"first-sound",
		"last-sound",
		"same-first",
		"same-last"
	].includes(e) ? ["image"] : ["word", "image"],
	answerCheck: "explicit-target"
}), pe = [
	A("sound-analysis", "Фонематические процессы", "Звуковой анализ", "Звуковой анализ", [
		"Однозначное соответствие",
		"Классификация",
		"Воспроизведение"
	], ["phonemes"]),
	A("sound-count", "Фонематические процессы", "Звуковой анализ", "Количество звуков", [
		"Однозначное соответствие",
		"Классификация",
		"Воспроизведение",
		"Да/нет"
	], ["phonemes"]),
	A("syllable-count", "Грамота", "Слоговой анализ", "Количество слогов", [
		"Однозначное соответствие",
		"Классификация",
		"Воспроизведение",
		"Да/нет"
	], ["syllables"]),
	A("syllable-schema", "Грамота", "Слоговой анализ", "Схема слогов и ударения", [
		"Однозначное соответствие",
		"Классификация",
		"Воспроизведение"
	], ["syllables"]),
	A("stressed-vowel", "Грамота", "Ударение", "Ударный гласный — слово", [...O, "Классификация"], ["stress"]),
	A("first-sound", "Фонематические процессы", "Звуки слова", "Определение первого звука", ["Да/нет"], ["phonemes"]),
	A("last-sound", "Фонематические процессы", "Звуки слова", "Определение последнего звука", ["Да/нет"], ["phonemes"]),
	A("same-first", "Фонематические процессы", "Звуки слова", "Подбор слов с одинаковым первым звуком", ["Совпадение по признаку", "Воспроизведение"], ["phonemes"]),
	A("same-last", "Фонематические процессы", "Звуки слова", "Подбор слов с одинаковым последним звуком", ["Совпадение по признаку", "Воспроизведение"], ["phonemes"]),
	A("vowel-consonant", "Фонематические процессы", "Классификация звуков", "Гласный или согласный", k, ["phonemes"]),
	A("hard-soft", "Фонематические процессы", "Дифференциация", "Твёрдый или мягкий", k, ["phonemes"]),
	A("voiced-voiceless", "Фонематические процессы", "Дифференциация", "Звонкий или глухой", k, ["phonemes"]),
	A("sound-presence", "Фонематические процессы", "Дифференциация", "Наличие звука", [
		"Классификация",
		"Воспроизведение",
		"Да/нет"
	], ["phonemes"]),
	A("one-many", "Речь", "Словоизменение", "Один — много", O, ["plural", "images"]),
	A("diminutive", "Речь", "Словообразование", "Назови ласково", O, ["diminutive", "images"]),
	A("gender", "Речь", "Словоизменение", "Род и число", [
		"Классификация",
		"Воспроизведение",
		"Да/нет"
	], ["gender"]),
	A("part-whole", "Речь", "Лексические отношения", "Часть — целое", [...O, "Классификация"], ["part_of"]),
	A("whose-trace", "Речь", "Лексические отношения", "Кто оставил след?", [...O, "Классификация"], ["images", "belongs_to"]),
	A("dwelling", "Речь", "Лексические отношения", "Кто где живёт", [...O, "Классификация"], ["dwells_in"]),
	A("nutrition", "Речь", "Лексические отношения", "Кто чем питается", [...O, "Классификация"], ["eats"]),
	A("voice", "Речь", "Лексические отношения", "Кто как голос подаёт", O, ["typical_voice", "verb_form"]),
	A("offspring", "Речь", "Лексические отношения", "Кто чей детёныш", O, ["offspring"]),
	A("produces", "Речь", "Лексические отношения", "Кто что даёт", O, ["produces"]),
	A("purpose", "Речь", "Лексические отношения", "Что для чего", O, ["used_for"]),
	A("source-product", "Речь", "Лексические отношения", "Что из чего получают", [...O, "Классификация"], ["made_from"]),
	A("profession-tool", "Речь", "Лексические отношения", "Кому что нужно", [...O, "Классификация"], ["needs_tool"]),
	A("property-object", "Речь", "Лексические отношения", "Признак — предмет", [
		...O,
		"Классификация",
		"Да/нет"
	], ["property"]),
	A("riddles", "Речь", "Лексические отношения", "Загадки", ["Однозначное соответствие", "Воспроизведение"], ["riddles"]),
	A("made-of", "Речь", "Лексические отношения", "Из чего сделано", [...O, "Классификация"], ["made_of"]),
	A("object-action", "Речь", "Лексические отношения", "Кто что делает", [...O, "Классификация"], ["typically_does"]),
	A("tool-action", "Речь", "Лексические отношения", "Чем выполняют действие", [...O, "Классификация"], ["purpose_of"]),
	A("cases", "Речь", "Словоизменение", "Употребление падежных форм", ["Однозначное соответствие", "Воспроизведение"], ["government", "inflections"]),
	A("synonyms", "Речь", "Значения слов", "Синонимы", O, ["synonym"]),
	A("antonyms", "Речь", "Значения слов", "Антонимы", O, ["antonym"]),
	A("speech-count", "Речь", "Словоизменение", "Посчитай", ["Воспроизведение"], [
		"count_forms",
		"gender",
		"images"
	]),
	A("composition", "Математика", "Числа", "Состав числа", [
		"Однозначное соответствие",
		"Воспроизведение",
		"Да/нет"
	]),
	A("number-quantity", "Математика", "Числа", "Число — количество", [...O, "Классификация"], ["images"]),
	A("neighbors", "Математика", "Числа", "Соседи числа", ["Однозначное соответствие", "Воспроизведение"]),
	A("comparison", "Математика", "Сравнение", "Больше — меньше — равно", [
		"Классификация",
		"Да/нет",
		"Воспроизведение"
	]),
	A("parity", "Математика", "Числа", "Чётные и нечётные", ["Классификация", "Да/нет"]),
	A("figure-rule", "Математика", "Форма", "Фигуры по признаку", ["Да/нет"], ["geometry"]),
	A("figure-name", "Математика", "Форма", "Фигура — название", [...O, "Классификация"]),
	A("object-shape", "Математика", "Форма", "Форма предмета — фигура", [...O, "Классификация"], ["pictured_shape"]),
	A("translation", "Иностранные языки", "Лексика", "Перевод слов", O, ["translation"]),
	...[
		"schema-coloring",
		"adjective-agreement",
		"verb-forms",
		"ordinal-count",
		"number-sequence"
	].map((e) => A(e, "Резерв", "Запланировано", e, [], [], "disabled"))
], me = (e) => pe.find((t) => t.id === e), j = (e) => e === "conveyor" || e === "maze", he = (e) => [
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
function ge(e, t) {
	let n = me(e);
	return n?.status === "available" && n.games.includes(t);
}
// src/settings/pedagogy.ts
function _e(e, t, n) {
	return n === "start" ? e[0] === t : n === "end" ? e.at(-1) === t : n === "middle" ? e.slice(1, -1).includes(t) : e.includes(t);
}
// src/semantic-pair-policy.ts
var ve = /* @__PURE__ */ new Set([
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
]), ye = (e) => /* @__PURE__ */ new Set([
	...e,
	...e.includes("typically_has_property") ? ["possibly_has_property"] : [],
	...e.includes("typically_does") ? ["possibly_does", "typical_voice"] : []
]), be = (e, t) => t === e || t.startsWith(e + "/");
function xe(e, t, n, r) {
	if (e.target === t || e.all.has(t)) return !0;
	let i = r.get(t), a = new Set(i?.genusAncestors?.map((e) => e.id) || []), o = n.some((e) => ve.has(e));
	if (o && [...e.all].some((e) => a.has(e))) return !0;
	let s = ye(n);
	for (let n of e.word.pairExclusions || []) if (s.has(n.type) && (n.targetIds.includes(t) || o && n.targetIds.some((e) => a.has(e)) || i?.categories?.some((e) => n.targetCategories.some((t) => be(t, e))))) return !0;
	return !1;
}
function Se(e, t, n, r) {
	return e.target === t.target || xe(e, t.target, n, r) || xe(t, e.target, n, r);
}
// src/exercise-generator.ts
var Ce = "аэоуыи", M = (e) => e.replace(/[’']/g, ""), N = (e) => ({
	kind: "text",
	text: e
});
function P(e) {
	switch (e.kind) {
		case "text": return e.text;
		case "image": return e.label;
		case "sounds": return e.level === "positions" ? (e.positions || []).map((e) => [
			"Начало",
			"Середина",
			"Конец"
		][e]).join(", ") : e.tokens.map((e) => Ce.includes(M(e)) ? "🟥" : e.endsWith("'") || [
			"ч",
			"щ",
			"й"
		].includes(M(e)) ? "🟩" : "🟦").join(" ");
		case "syllables": return Array.from({ length: e.count }, (t, n) => n + 1 === e.stress ? "▬́" : "▬").join(" ");
		case "quantity": return String(e.count);
		case "composition": return (e.whole ?? "?") + " = " + (e.parts[0] ?? "?") + " + " + (e.parts[1] ?? "?");
		case "comparison": return e.left + " " + (e.operator || "?") + " " + e.right;
		case "shape": return e.shape;
	}
}
function we(e) {
	return e.kind === "quantity" ? JSON.stringify([
		e.kind,
		e.count,
		e.srcs
	]) : e.kind === "image" ? JSON.stringify([e.src, e.scale ?? 1]) : P(e).toLocaleLowerCase("ru");
}
var F = (e) => ({
	id: e,
	label: "",
	topic: null,
	subcategory: null,
	position: "",
	type: null,
	opposition: [],
	weight: 70,
	images: 0
}), I = (e) => e.variants?.find((e) => e.depictedCount === 1) || (e.autoQuantityAllowed ? e.variants?.find((e) => e.depictedCount == null && e.quantityUnit === "inferred") : void 0), L = (e, t) => t.presentation === "image" && e.variants?.[0] ? {
	kind: "image",
	src: e.variants[0].src,
	label: e.label
} : N(e.label);
function Te(e, t, n, r, i, a) {
	return {
		...i || F(t),
		id: "exercise:" + e + ":" + t,
		label: P(n),
		answer: P(r),
		exercise: {
			task: e,
			prompt: n,
			response: r,
			group: P(r),
			sourceId: i?.id,
			expected: a
		},
		materialKind: void 0,
		weight: Math.max(1, i?.weight || 70)
	};
}
function Ee(e) {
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
function De(e, t) {
	if (!e.countForms) return null;
	let n = Ee(e);
	return n ? (t === 1 ? n === "ж" ? "одна" : n === "ср" ? "одно" : "один" : t === 2 ? n === "ж" ? "две" : "два" : t === 3 ? "три" : t === 4 ? "четыре" : "пять") + " " + (t === 1 ? e.countForms.one : t < 5 ? e.countForms.two : e.countForms.five) : null;
}
var Oe = {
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
}, ke = {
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
function Ae(e, t, n, r = e, i) {
	if (!ge(t.task, t.game)) return [];
	let a = i ?? {
		mode: "exercise",
		sounds: [],
		rules: {},
		preferShared: !1,
		materialDifficulty: n ?? 6,
		exercise: t
	};
	if (t.task === "figure-rule") return Object.entries(ke).map(([e, n], r) => {
		let i = se(n, t.geometry || "four"), o = S({
			...F("geometry-" + r),
			mathBand: n === "pentagon" || n === "hexagon" ? 3 : 1
		}, a);
		return {
			...Te(t.task, n, {
				kind: "shape",
				shape: n,
				color: "#358e9d"
			}, N(i ? "Да" : "Нет"), o, i),
			label: e
		};
	});
	if ([
		"first-sound",
		"last-sound",
		"same-first",
		"same-last"
	].includes(t.task) && t.presentation !== "image" && (t = {
		...t,
		presentation: "image"
	}), t.game === "maze") return Ae(e, {
		...t,
		game: "conveyor"
	}, n, r, i);
	let o = [
		"composition",
		"neighbors",
		"comparison",
		"parity",
		"number-quantity"
	].includes(t.task), s = t.task === "number-quantity" || t.task === "comparison" && t.quantityPictures, c = new Map(o ? [] : r.map((e) => [e.id, e])), l = o && !s ? [] : e.filter((e) => !e.speechName && !e.aliasOf && !e.dataDisputed && !e.exercise && (t.presentation !== "image" || !!e.variants?.length || ["cases", "tool-action"].includes(t.task))).map((e) => T(e, a)).filter((e) => !!e), u = [], d = Math.max(t.task === "number-quantity" ? 1 : 2, Math.min(t.task === "number-quantity" && t.game === "matching" ? 10 : ["composition", "number-quantity"].includes(t.task) ? 20 : 1e3, t.limit ?? (t.task === "composition" ? 7 : 10))), f = t.seed ?? 0, p = (e, n, r, i = "", o, s = []) => {
		let c = ae(e, s, a);
		c && u.push(Te(t.task, e.id + i, n, r, c, o));
	};
	if ([
		"composition",
		"neighbors",
		"comparison",
		"parity",
		"number-quantity"
	].includes(t.task)) {
		let e = l.filter((e) => I(e)).map((e) => ({
			...e,
			variants: [I(e)]
		})), n = (n, r = f) => {
			let i = Array.from({ length: Math.max(1, n) }, (n, i) => e[((t.heterogeneous ? i : 0) + r) % e.length]).filter(Boolean);
			return {
				kind: "quantity",
				count: n,
				srcs: i.map((e) => e.variants[0].src),
				labels: i.map((e) => e.label),
				seed: f
			};
		}, r = /* @__PURE__ */ new Map();
		if (t.game === "sorting" && t.task === "number-quantity") for (let t = 0; t < e.length && r.size < 8; t++) {
			let n = (t + f) % e.length;
			r.set(e[n].variants[0].src, n);
		}
		for (let i = t.task === "composition" ? d : 1; i <= d; i++) {
			let a = {
				...F(String(i)),
				mathBand: t.task === "composition" ? i <= 3 ? 1 : i <= 5 ? 2 : i <= 7 ? 3 : i <= 9 ? 4 : 5 : t.task === "number-quantity" ? i <= 3 ? 1 : i <= 5 ? 2 : i <= 7 ? 3 : i <= 10 ? 4 : 5 : i <= 5 ? 1 : i <= 10 ? 2 : i <= 20 ? 3 : i <= 100 ? 4 : 5
			};
			if (t.task === "composition") for (let e = 1; e < i; e++) if (t.game === "conveyor") for (let n of [!0, !1]) {
				let r = i - e + +!n, o = e + r === (t.limit ?? 7);
				p(a, {
					kind: "composition",
					whole: null,
					parts: [e, r]
				}, N(o ? "Да" : "Нет"), ":" + e + ":" + r, o);
			}
			else {
				let t = (e + f) % 2;
				p(a, {
					kind: "composition",
					whole: i,
					parts: t ? [i - e, null] : [null, i - e]
				}, N(String(e)), ":" + e);
			}
			if (t.task === "neighbors" && i < d && p(a, N(i - 1 + "  ?  " + (i + 1)), N(String(i))), t.task === "parity" && p(a, N(String(i)), N(i % 2 ? "Нечётные" : "Чётные")), t.task === "number-quantity" && t.game === "sorting") {
				let e = /* @__PURE__ */ new Set();
				for (let t of r.values()) {
					let r = n(i, t);
					if (r.kind !== "quantity") continue;
					let o = JSON.stringify([...r.srcs || []].sort());
					e.has(o) || (e.add(o), p(a, r, N(String(i)), ":" + t));
				}
			} else if (t.task === "number-quantity" && e.length && i <= 20) {
				let e = n(i), r = t.game === "matching" && !!t.reverse;
				p(a, r ? N(String(i)) : e, r ? e : N(String(i)));
			}
			if (t.task === "comparison") for (let n of [
				Math.max(0, i - 1),
				i,
				i + 1
			].filter((e) => e <= d)) {
				if (t.quantityPictures && !e.length) continue;
				let r = i < n ? "<" : i > n ? ">" : "=", o = {
					kind: "comparison",
					left: i,
					right: n,
					srcs: t.quantityPictures ? e.map((e) => e.variants[0].src) : void 0,
					seed: f
				};
				if (t.game === "conveyor") for (let e of [
					"<",
					"=",
					">"
				]) p(a, {
					...o,
					operator: e
				}, N(e === r ? "Да" : "Нет"), ":" + n + e, e === r);
				else p(a, o, N(r), ":" + n);
			}
		}
	} else if (t.task === "property-object" && j(t.game)) {
		let e = {
			круглый: "Без углов",
			овальный: "Без углов",
			квадратный: "С углами",
			прямоугольный: "С углами",
			треугольный: "С углами"
		};
		for (let t of l) for (let n of t.variants || []) {
			let r = new Set((n.depictedFacts || []).filter((e) => e.facet === "shape" && e.kind === "attribute" && e.polarity === "present").map((t) => e[t.label])), i = [...r][0];
			r.size === 1 && i && p({
				...t,
				variants: [n]
			}, {
				kind: "image",
				src: n.src,
				label: t.label
			}, N(i), ":" + n.id);
		}
	} else if (Oe[t.task]) {
		let e = [];
		for (let r of l) {
			let i = Oe[t.task], a = (r.relations || []).filter((e) => i.includes(e.type)), o = ye(i), s = new Set((r.relations || []).filter((e) => o.has(e.type)).map((e) => e.targetId)), c = (e) => {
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
			let t = 2166136261 + f >>> 0;
			for (let n of e) t = Math.imul(t ^ n.charCodeAt(0), 16777619) >>> 0;
			return t;
		};
		t.seed !== void 0 && e.sort((e, t) => r(e.word.id + ":" + e.target + ":" + (e.variantId || "")) - r(t.word.id + ":" + t.target + ":" + (t.variantId || "")));
		let i = [];
		for (let r of e) {
			let e = c.get(r.target);
			if (!e && n && n < 5 && a.selectionMode !== "approved") continue;
			let o = ae(r.word, e ? [E(e, r.label)] : [], a);
			if (!o || (r.word = o, ["memory", "matching"].includes(t.game) && i.some((e) => e.word.id === r.word.id && e.variantId === r.variantId)) || ["memory", "matching"].includes(t.game) && i.some((e) => Se(e, r, Oe[t.task], c))) continue;
			i.push(r);
			let s = L(r.word, t), l = t.task === "tool-action" && t.presentation === "image" && e?.variants?.[0] ? {
				kind: "image",
				src: e.variants[0].src,
				label: e.label
			} : N(r.label), d = !!t.reverse != (t.task === "property-object");
			if (t.game === "sorting") {
				let e = Te(t.task, d ? r.target : r.word.id + (r.variantId ? ":" + r.variantId : ""), d ? l : s, d ? s : l, r.word);
				e.exercise.sourceId = d ? r.target : r.word.id, u.push(e);
			} else p(r.word, d ? l : s, d ? s : l, ":" + r.target + (r.variantId ? ":" + r.variantId : ""));
		}
	} else for (let e of l) {
		let n = L(e, t), i = e.phonemes || [], a = e.syllableCount ?? i.filter((e) => Ce.includes(M(e))).length, o = i[0], s = i.at(-1), l = t.sound || "с";
		if (t.task === "sound-analysis" && i.length) {
			let r = [...new Set(i.flatMap((e, t) => e === l ? [t === 0 ? 0 : t === i.length - 1 ? 2 : 1] : []))];
			if ((t.level ?? "positions") === "positions" && (!r.length || t.singlePosition && r.length !== 1)) continue;
			p(e, n, {
				kind: "sounds",
				tokens: i,
				level: t.level ?? "positions",
				positions: r,
				targetSound: l,
				stress: e.stressSyllable
			});
		}
		if (t.task === "sound-count" && i.length && p(e, n, N(String(i.length))), t.task === "syllable-count" && a > 0 && p(e, n, N(String(a))), t.task === "syllable-schema" && a > 0 && p(e, n, {
			kind: "syllables",
			count: a,
			stress: e.stressSyllable
		}), t.task === "stressed-vowel" && e.stressedVowel) {
			let r = N("[" + e.stressedVowel.toLocaleLowerCase("ru") + "]"), i = ["sorting", "transformations"].includes(t.game);
			p(e, i ? n : r, i ? r : n);
		}
		if (t.task === "first-sound" && o && p(e, n, N("[" + o + "]")), t.task === "last-sound" && s && p(e, n, N("[" + s + "]")), t.task === "vowel-consonant" && o && (t.includeIotated || ![
			"е",
			"ё",
			"ю",
			"я"
		].includes(e.label[0]?.toLocaleLowerCase("ru"))) && p(e, n, N(Ce.includes(M(o)) ? "Гласный" : "Согласный")), t.task === "sound-presence" && i.length) {
			let r = _e(i, l, j(t.game) ? t.place : void 0);
			p(e, n, N(r ? "Есть звук" : "Нет звука"), "", r);
		}
		if (t.task === "hard-soft" && i.length) {
			let t = i.includes(M(l));
			t !== i.includes(M(l) + "'") && p(e, n, N(t ? "Твёрдый" : "Мягкий"));
		}
		if (t.task === "voiced-voiceless" && i.length) {
			let t = {
				б: "п",
				в: "ф",
				г: "к",
				д: "т",
				ж: "ш",
				з: "с"
			}, r = M(l), a = t[r] || "с", o = i.some((e) => M(e) === r);
			o !== i.some((e) => M(e) === a) && p(e, n, N(o ? "Звонкий" : "Глухой"));
		}
		if (t.task === "one-many") {
			let t = e.verifiedForms?.plural || e.suggestedForms?.plural || e.inflections?.nomn_plur, n = I(e), r = e.variants?.find((e) => (e.depictedCount ?? 0) > 1);
			t && n && (r || e.autoQuantityAllowed !== !1) && p(e, {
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
				seed: f
			}, "", void 0, [E(e, t)]), u.at(-1)?.exercise?.sourceId === e.id && (u.at(-1).answer = t, u.at(-1).exercise.group = t);
		}
		if (t.task === "diminutive") {
			let i = e.verifiedForms?.diminutive || e.suggestedForms?.diminutive;
			if (i) {
				let a = e.formMaterials?.[i], o = r.filter((e) => !e.speechName && !e.aliasOf && !e.dataDisputed && e.label.toLocaleLowerCase("ru") === i.toLocaleLowerCase("ru")), s = o.length === 1 && ((t) => {
					if (t.meaning && t.meaning !== e.meaning) return !1;
					let n = e.categories || [], r = t.categories || [];
					return !n.length && !r.length || n.some((e) => r.some((t) => e === t || e.startsWith(t + "/") || t.startsWith(e + "/")));
				})(o[0]) ? o[0].variants?.[0] : void 0, c = a?.diminutiveImageAllowed === !1 ? void 0 : a?.variants?.[0] ?? (a?.sourceId ? void 0 : s);
				p(e, n, t.presentation === "image" && e.variants?.[0] ? c ? {
					kind: "image",
					src: c.src,
					label: i
				} : {
					kind: "image",
					src: e.variants[0].src,
					label: i,
					scale: .5
				} : N(i), "", void 0, [E(e, i)]);
			}
		}
		if (t.task === "gender") {
			let r = Ee(e);
			(e.gender === "мн" || !e.inflections?.nomn_sing && e.inflections?.nomn_plur) && t.genderDisplay === "possessive" && t.includePlural ? p(e, n, N("Мои")) : r && p(e, n, N(t.genderDisplay === "possessive" ? {
				м: "Мой",
				ж: "Моя",
				ср: "Моё"
			}[r] : {
				м: "Мужской род",
				ж: "Женский род",
				ср: "Средний род"
			}[r]));
		}
		if (t.task === "speech-count" && I(e) && e.countForms && Ee(e) && (!t.sourceId || e.id === t.sourceId)) {
			let t = [
				e.countForms.one,
				e.countForms.two,
				e.countForms.five
			].map((t) => E(e, t));
			for (let n = 1; n <= 5; n++) {
				let r = De(e, n);
				r && p(e, {
					kind: "quantity",
					count: n,
					srcs: [I(e).src],
					seed: f
				}, N(r), ":" + n, void 0, t);
			}
		}
		if (t.task === "figure-name" && ke[e.label]) for (let n = 0; n < (t.game === "sorting" ? 3 : 1); n++) p(e, {
			kind: "shape",
			shape: ke[e.label],
			color: [
				"#d88a38",
				"#498ba8",
				"#9766ab"
			][n],
			scale: .75 + n * .1
		}, N(e.label), ":" + n);
		if (t.task === "object-shape") {
			for (let t of e.variants || []) for (let n of t.depictedFacts || []) if (n.kind === "attribute" && n.polarity === "present" && n.facet === "shape") {
				let r = {
					круглый: "circle",
					квадратный: "square",
					треугольный: "triangle",
					прямоугольный: "rectangle",
					овальный: "oval"
				};
				r[n.label] && p(e, {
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
			let n = e.riddles || [], r = n.length ? (f % n.length + n.length) % n.length : 0;
			for (let i of [...n.slice(r), ...n.slice(0, r)]) {
				let n = i.variantId ? e.variants?.find((e) => e.id === i.variantId) : e.variants?.[0];
				(t.presentation !== "image" || !i.textOnly && n) && p(e, N(i.text), t.presentation === "image" && n ? {
					kind: "image",
					src: n.src,
					label: i.answer
				} : N(i.answer), ":" + i.id);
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
				let i = c.get(r), a = t[n.case];
				if (!i || !a) continue;
				let o = i.inflections || {}, s = o[a + (o.nomn_sing ? "_sing" : "_plur")];
				if (!s) continue;
				let l = e.label + (n.preposition ? " " + n.preposition : "");
				p(e, N(l + " (" + i.label + ")"), N(l + " " + s), ":" + r + ":" + n.case + ":" + n.preposition, void 0, [E(i, s)]);
			}
		}
		if (t.task === "translation") {
			let r = e.translations?.[t.language || "en"];
			if (!r || r.disputed || !r.text) continue;
			let i = r.countable !== !1 && (r.number !== "plural" || ["fr", "es"].includes(t.language || "en"));
			if (t.article && i && !r.article) continue;
			let a = N((t.article && i ? r.article + " " : "") + r.text);
			if (t.game === "matching") {
				let t = e.variants?.[0];
				t && p(e, {
					kind: "image",
					src: t.src,
					label: r.text
				}, a);
			} else p(e, t.reverse ? a : n, t.reverse ? n : a);
		}
	}
	if (t.task === "same-first" || t.task === "same-last") {
		let e = /* @__PURE__ */ new Map();
		for (let n of l) {
			let r = t.task === "same-first" ? n.phonemes?.[0] : n.phonemes?.at(-1);
			r && (e.get(r) || e.set(r, []).get(r)).push(n);
		}
		for (let [n, r] of e) {
			let e = (f % r.length + r.length) % r.length, i = [...r.slice(e), ...r.slice(0, e)], a = i[0], o = i.find((e) => e.id !== a.id && e.label !== a.label && e.variants?.[0]?.src !== a.variants?.[0]?.src);
			o && p(a, L(a, t), L(o, t), ":" + n, void 0, [o]);
		}
	}
	let m = j(t.game) && he(t.task) ? u.map((e) => ({
		...e,
		exercise: {
			...e.exercise,
			expected: t.target === void 0 ? void 0 : e.exercise.group === t.target
		}
	})) : u.filter((e) => !t.target || e.exercise.group === t.target);
	if (t.game === "memory" || t.game === "matching") {
		let e = /* @__PURE__ */ new Set(), t = /* @__PURE__ */ new Set();
		return m.filter((n) => {
			let r = we(n.exercise.prompt), i = we(n.exercise.response);
			return e.has(r) || t.has(i) ? !1 : (e.add(r), t.add(i), !0);
		});
	}
	return m;
}
// src/math-material.ts
var R = {
	includeZero: !0,
	kind: "examples",
	target: 10,
	add: !0,
	subtract: !0,
	multiply: !1,
	divide: !1
}, je = [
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
], Me = 1e3;
function Ne(e = {}) {
	let t = {
		...R,
		...e
	}, n = Math.max(1, Math.min(Me, Number.isFinite(t.target) ? Math.trunc(t.target) : R.target)), r = Math.max(1, Math.min(n, Number.isFinite(t.from) ? Math.trunc(t.from) : 2)), i = t.includeZero !== !1, a = [];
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
		for (let n = +!i; n <= Math.min(32, Me - e); n++) t.subtract && a.push([e + n + " − " + n, e]);
		if (t.multiply) for (let t = 1; t <= Math.min(32, e); t++) e % t === 0 && a.push([t + " × " + e / t, e]);
		if (t.divide) for (let t = 1; t <= Math.min(32, Math.floor(Me / e)); t++) a.push([e * t + " ÷ " + t, e]);
	}
	let o = Math.max(0, Math.min(n, Math.trunc(t.from ?? 0))), s = a.filter(([e, n]) => (t.kind !== "examples" || n >= o) && (i || n !== 0 && !/(^|\D)0(\D|$)/.test(e))), c = /* @__PURE__ */ new Map();
	for (let e of s) {
		let t = c.get(e[1]) || [];
		t.push(e), c.set(e[1], t);
	}
	return (t.answerOnly && t.kind === "examples" ? [...c.values()].flat().filter((e) => e[1] === n) : [...c.entries()].map(([e, t]) => t[e % t.length])).map(([e, t]) => ({
		id: "math:" + e,
		label: e,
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
var Pe = 998001;
[...je];
var Fe = [
	5,
	10,
	20,
	100,
	1e3
], Ie = [
	3,
	5,
	7,
	9,
	10
];
function Le(e = {}, t = 6) {
	let n = Math.min(5, t) - 1, r = {
		...R,
		...e
	}, i = r.kind === "composition" ? Ie[n] : r.multiply && t >= 5 ? Pe : r.multiply && t === 4 ? 8991 : r.divide && t >= 4 ? 999 : Fe[n];
	return {
		...r,
		target: e.target ?? i,
		from: e.from ?? (r.kind === "composition" ? 2 : 0)
	};
}
var Re = (e) => e <= 5 ? 1 : e <= 10 ? 2 : e <= 20 ? 3 : e <= 100 ? 4 : 5, ze = (e, t) => e <= 3 || t <= 3 ? 1 : [
	4,
	5,
	10
].includes(e) || [
	4,
	5,
	10
].includes(t) ? 2 : 3, Be = (e) => e <= 3 ? 1 : e <= 5 ? 2 : e <= 7 ? 3 : e <= 9 ? 4 : 5;
function Ve(e, t, n, r = !1) {
	let i = Math.max(e, t, n), a = i > 10 && (r ? Math.floor(e / 10) !== Math.floor(n / 10) && t % 10 > e % 10 : e % 10 + t % 10 >= 10);
	return Math.max(Re(i), a ? 3 : 1);
}
function He(e = {}, t) {
	if (t === void 0 && !(e.target && e.target > 1e3)) return Ne(e);
	let n = t ?? 6, r = {
		...R,
		...e
	}, i = Math.max(1, Math.min(Pe, e.target ?? (r.answerOnly ? Le(e, n).target : r.kind === "composition" ? 10 : r.multiply ? 998001 : 1e3))), a = Math.max(0, Math.min(i, e.from ?? (r.kind === "composition" ? 2 : 0))), o = r.includeZero !== !1, s = /* @__PURE__ */ new Map();
	function c(e, t, n) {
		t < a || t > i || r.answerOnly && t !== i || !o && (t === 0 || /(^|\D)0(\D|$)/.test(e)) || s.set(e, {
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
			band: Be(e)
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
				r.add && c(n + " + " + e, t, Ve(n, e, t)), r.subtract && c(t + " − " + n, e, Ve(t, n, e, !0));
			}
		}
		if (r.multiply || r.divide) {
			for (let e = 1; e <= 10; e++) for (let t = 1; t <= 10; t++) {
				let n = ze(e, t);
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
					c(e + " × " + t, i, e <= 10 && t <= 10 ? ze(e, t) : Math.min(e, t) < 10 ? 4 : 5);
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
function Ue(e, t = 6) {
	if (e.task === "number-quantity" && e.game === "matching") return Math.max(1, Math.min(10, e.limit !== void 0 && e.limitManual !== !1 ? e.limit : [
		3,
		5,
		7,
		10,
		10
	][Math.min(5, t) - 1]));
	if (e.limit !== void 0 && e.limitManual !== !1) return e.limit;
	let n = Math.min(5, t) - 1;
	return e.task === "composition" ? Ie[n] : e.task === "number-quantity" || e.task === "comparison" && e.quantityPictures ? [
		3,
		5,
		7,
		10,
		20
	][n] : [
		"neighbors",
		"comparison",
		"parity"
	].includes(e.task) ? Fe[n] : e.limit;
}
function We(e, t = 6) {
	return e.limit !== void 0 && e.limitManual !== !1 || e.task === "composition" ? Ue(e, t) : Ue(e, 6);
}
// src/reading.ts
var Ge = [..."аеёиоуыэюя"], z = [..."бвгджзйклмнпрстфхцчшщ"], Ke = [..."абвгдеёжзийклмнопрстуфхцчшщъыьэюя"], qe = {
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
}, Je = (e) => e.normalize("NFC").toLocaleLowerCase("ru").replace(/\u0301/g, ""), B = (e) => {
	let t = _(e), n = e.mode === "reading" && t < 6 ? v[Math.min(4, t - 1)] : [1, Infinity], r = e.mode === "reading" && t <= 2;
	return {
		available: Ke,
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
}, V = (e) => e.contentKinds ?? ["words"], Ye = (e) => (e.syllablePatterns ?? (e.mode === "reading" ? Object.keys(qe) : ["CV", "VC"])).filter((t) => !(e.reading?.excludeClusters && t.includes("CC"))), Xe = (e) => RegExp("[" + z.join("") + "]{2}").test(Je(e));
function Ze(e, t) {
	let n = {
		...B(t),
		min: t.reading?.min ?? 1,
		max: t.reading?.max ?? Infinity,
		excludeClusters: t.reading?.excludeClusters ?? !1,
		withoutVowelReduction: t.reading?.withoutVowelReduction ?? !1,
		withoutConsonantChanges: _(t) <= 2 && (t.reading?.withoutConsonantChanges ?? !1)
	}, r = Je(e.label), i = [...r], a = e.readingPhenomena ?? g(e.label, e.phonemes);
	return !e.materialKind && (n.withoutVowelReduction && (!a || a.vowelReduction) || n.withoutConsonantChanges && (!a || a.consonantChange)) ? !1 : /^[а-яё]+$/.test(r) && i.every((e) => n.available.includes(e)) && (e.materialKind === "letters" || n.required.every((e) => i.includes(e))) && (!n.excludeClusters || !Xe(r)) && (!!e.materialKind || i.length >= n.min && i.length <= n.max);
}
function Qe(e) {
	if (/[еяёю]/.test(e) || /[жшц][и]|[чщй][ыэ]|[гкх][ы]/.test(e)) return null;
	let t = [...e], n = t.map((e, n) => z.includes(e) && ([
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
		if (z.includes(n) && z.includes(a) && (r.includes(n) && i.includes(a) || i.includes(n) && r.replace("в", "").includes(a))) return null;
	}
	let a = {};
	return n.forEach((e, r) => {
		let i = t[r], o = r > 0 && z.includes(t[r - 1]) ? n[r - 1] : null, s = r < t.length - 1 && z.includes(t[r + 1]) ? n[r + 1] : null, c = !(z.includes(i) && s?.endsWith("'"));
		(a[e] ??= []).push({
			position: r === 0 ? "начало" : r === t.length - 1 ? "конец" : "середина",
			before: z.includes(i) ? o : null,
			after: z.includes(i) ? s : null,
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
function $e(e) {
	if (![
		"reading",
		"automation",
		"differentiation"
	].includes(e.mode) || !V(e).includes("syllables")) return [];
	let t = e.mode === "reading" ? B(e).available : Ke, n = {
		C: z.filter((e) => t.includes(e)),
		V: Ge.filter((e) => t.includes(e))
	}, r = [];
	for (let t of Ye(e)) {
		let i = [""];
		for (let e of t) i = i.flatMap((t) => n[e].map((e) => t + e));
		if (e.mode === "reading" && (i = i.filter((t) => (e.reading?.required || []).every((e) => t.includes(e)))), i.length > 2400) {
			let e = Math.ceil(i.length / 2400);
			i = i.filter((t, n) => n % e === 0);
		}
		for (let n of i) {
			let i = e.mode === "reading" ? {} : Qe(n);
			if (i === null) continue;
			let a = {
				id: "combination:" + n,
				label: n,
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
			(e.mode === "reading" || e.targetSlots?.[t] === void 0 || e.targetSlots[t].some((t) => e.sounds.includes(a.phonemes?.[t] || ""))) && (e.mode !== "reading" || Ze(a, e)) && r.push(a);
		}
	}
	return r;
}
var et = (e) => Math.min(4, Math.max(1, Math.round(e.syllableChainLength || 1)));
function tt(e, t) {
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
					syllableParts: o,
					phonemes: o.every((e) => e.phonemes) ? o.flatMap((e) => e.phonemes || []) : void 0,
					sounds: void 0
				});
			}
		}
	}
	return [...r.values()];
}
function nt(e, t) {
	let n = [...t.mode === "reading" && V(t).includes("letters") ? B(t).available.map((e) => ({
		id: "letter:" + e,
		label: e,
		materialKind: "letters",
		topic: null,
		subcategory: null,
		position: "",
		type: null,
		opposition: [],
		weight: 100,
		images: 0
	})) : [], ...$e(t)].concat((t.additional || []).flatMap((e) => nt([], e.learning))), r = /* @__PURE__ */ new Map();
	for (let e of n) r.set(e.label, e);
	return [...e, ...r.values()];
}
var rt = "АЕЁИОУЫЭЮЯ", it = /* @__PURE__ */ new Set(/* @__PURE__ */ "БЛ.БР.ВЗ.ВЛ.ВН.ВР.ГЛ.ГН.ГР.ДВ.ДР.ЖД.ЗВ.ЗД.ЗЛ.ЗН.КВ.КЛ.КР.ПЛ.ПР.СВ.СЛ.СМ.СН.СП.СТ.СТВ.СТЛ.СТН.СТР.ТВ.ТР.ФЛ.ФР.ХВ.ХЛ.ХР.ЧТ.ШЛ.ШН.СКВ.СКЛ.СКР.СПЛ.СПР.ВСТ.ВСТР".split("."));
function at(e, t, n) {
	let r = t + 1, i = e.slice(r, n);
	if (i.length === 0) return n;
	let a = i.lastIndexOf("Ъ");
	if (a !== -1) return r + a + 1;
	let o = i.lastIndexOf("Ь");
	if (o !== -1) return o === i.length - 1 ? r : r + o + 1;
	let s = i.lastIndexOf("Й");
	if (s !== -1) return r + s + 1;
	if (i.length === 1) return r;
	for (let e = 0; e < i.length - 1; e++) if (it.has(i.slice(e).join(""))) return r + e;
	return n - 1;
}
function ot(e) {
	let t = [...e], n = t.flatMap((e, t) => e === "́" ? [] : [{
		char: e.toLocaleUpperCase("ru"),
		index: t
	}]), r = n.map((e) => e.char), i = r.flatMap((e, t) => rt.includes(e) ? [t] : []);
	if (i.length < 2) return e;
	let a = new Set(i.slice(0, -1).map((e, t) => n[at(r, e, i[t + 1])].index));
	return t.map((e, t) => (a.has(t) ? "-" : "") + e).join("");
}
// src/learning.ts
var H = {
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
}, st = {
	materialDifficulty: 6,
	mode: "any",
	sounds: [],
	rules: {},
	preferShared: !1,
	excludedSounds: []
}, U = (e) => ({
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
}), W = (e) => !!(e.before || e.after), ct = (e) => e.eligibility === void 0 || e.eligibility === "eligible";
function G(e, t, n) {
	if (!W(e)) return !1;
	let r = n.clusterDirections || ["before", "after"], i = (e.before && r.includes("before") ? [e.before + t] : []).concat(e.after && r.includes("after") ? [t + e.after] : []);
	return i.length === 0 ? !1 : n.clusters === null || i.some((e) => n.clusters.includes(e));
}
var lt = {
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
}, K = (e) => e.replace(/'/g, ""), ut = (e) => {
	let t = lt[K(e)];
	return t ? t + (e.endsWith("'") ? "'" : "") : null;
}, dt = (e) => "бвгдзклмнпрстфх".includes(K(e)) ? e.endsWith("'") ? K(e) : e + "'" : null, ft = (e) => e.eligibility === "letter_sound_mismatch" && e.alignment === "aligned" && !!e.letter;
function q(e, t, n) {
	let r = [];
	for (let i of e.sounds?.[t] || []) ct(i) ? r.push({
		sound: t,
		occurrence: i
	}) : n.allowAssimilation && i.eligibility === "before_soft_consonant" ? r.push({
		sound: t,
		occurrence: i,
		alternative: "assimilation"
	}) : n.allowLetterMismatch && ft(i) && r.push({
		sound: t,
		occurrence: i,
		alternative: "heard"
	});
	let i = dt(t);
	if (n.allowAssimilation && i) for (let n of e.sounds?.[i] || []) n.eligibility === "before_soft_consonant" && n.alignment === "aligned" && n.letter === K(t) && r.push({
		sound: i,
		occurrence: n,
		alternative: "assimilation"
	});
	let a = ut(t);
	if (n.allowWrittenTarget && a) for (let n of e.sounds?.[a] || []) ft(n) && n.letter === K(t) && r.push({
		sound: a,
		occurrence: n,
		alternative: "written"
	});
	return r;
}
var pt = (e) => [
	"automation",
	"differentiation",
	"reading"
].includes(e.mode) && e.sounds.length > 0, mt = (e, t, n) => Math.max(e.sounds?.[t]?.length || 0, q(e, t, n).length);
function ht(e, t, n) {
	return !(n.repeatPreference === "exclude" && mt(e, t, n) > 1 || n.clusterPreference === "exclude" && [...e.sounds?.[t] || [], ...q(e, t, n).map((e) => e.occurrence)].some(W));
}
function gt(e, t) {
	return t.sounds.filter((n) => mt(e, n, t.rules[n] || U(t.mode)) > 0).length;
}
function _t(e, t) {
	if (e.syllableParts?.length) return Math.max(...e.syllableParts.map((e) => _t(e, t)));
	if (!pt(t)) return 1;
	let n = 0;
	for (let r of t.sounds) {
		let i = t.rules[r] || U(t.mode), a = q(e, r, i);
		i.repeatPreference === "prefer" && a.length > 1 && n++, i.clusterPreference === "prefer" && a.some((e) => G(e.occurrence, e.sound, i)) && n++;
	}
	return t.sharedSoundPreference === "prefer" && gt(e, t) > 1 && n++, 1 + Math.min(3, n);
}
function vt(e, t, n) {
	if (e.syllableParts?.length) return e.syllableParts.some((e) => vt(e, t, n));
	let r = n.mode === "search", i = n.rules[t] || U(n.mode);
	if (r && n.searchTarget === "letter") {
		let n = e.letters?.[t] || [];
		return i.atLeastTwo && n.length < 2 ? !1 : n.some((e) => i.positions.includes(e.position || ""));
	}
	let a = e.sounds?.[t] || [], o = r ? a.map((e) => ({
		sound: t,
		occurrence: e
	})) : q(e, t, i);
	return i.repeatPreference === void 0 && i.atLeastTwo && o.length < 2 || i.repeatPreference === void 0 && i.excludeMultiple && a.length >= 2 || !r && !ht(e, t, i) ? !1 : r ? o.some(({ occurrence: e }) => !(!i.positions.includes(e.position) || i.searchClusters === "only" && !W(e) || i.searchClusters === "without" && W(e) || i.searchClusters === "only" && !G(e, t, i))) : o.some(({ sound: e, occurrence: t }) => W(t) ? (i.positions.includes("стечения") || i.positions.includes("после согласного") && !!t.before || i.positions.includes("перед согласным") && !!t.after) && G(t, e, i) : i.positions.includes(t.position));
}
function J(e, t) {
	return e.syllableParts?.length && e.syllableParts.some((e) => J(e, t)) || e.phonemes?.includes(t) || (e.sounds?.[t]?.length || 0) > 0 ? !0 : !t.endsWith("'") && !!e.sounds?.[t + "'"]?.some((e) => e.eligibility === "before_soft_consonant");
}
function Y(t, r, i, a = !0) {
	if (t.speechName) return !1;
	if (t.syllableParts?.length) return [
		"reading",
		"automation",
		"differentiation"
	].includes(i.mode) && V(i).includes("syllables") && t.syllableParts.length === et(i) && t.syllableParts.every((e) => Y(e, r, i, a));
	let o = r.longStructures ? e(t.label) : -1, s = o >= 0 ? r.longStructures.includes(o) : t.type === null ? r.untyped : r.types.includes(t.type), c = i.topics ?? (r.topic ? [r.topic] : []), l = i.categoryPaths === void 0 ? c.length > 0 && c.some((e) => t.topic === e && (!i.subtopics?.[e]?.length || i.subtopics[e].includes(t.subcategory || ""))) : n(t.categories, i.categoryPaths, i.categoryPathsExact), u = ([
		"reading",
		"automation",
		"differentiation"
	].includes(i.mode) ? V(i).includes(t.materialKind || "words") && (t.materialKind !== "syllables" || Ye(i).includes(t.syllablePattern)) : !t.materialKind) && (i.mode === "reading" ? Ze(t, i) && (!!t.materialKind || s) && (!!t.materialKind || !i.sounds.length || i.sounds.some((e) => vt(t, e, i))) : i.mode === "any" ? !0 : i.mode === "lexical" ? l : i.mode === "structure" ? s : (t.materialKind === "syllables" || s) && i.sounds.some((e) => vt(t, e, i))), d = (i.exclusionsEdited === !1 ? [] : i.excludedSounds || []).filter((e) => !i.sounds.includes(e)), f = (i.mode === "reading" && !i.sounds.length || !d.length || !!t.phonemes && !d.some((e) => J(t, e))) && (!pt(i) || i.sounds.every((e) => ht(t, e, i.rules[e] || U(i.mode))) && (i.sharedSoundPreference !== "exclude" || gt(t, i) < 2)), m = u && (!r.noOpposition || i.mode !== "automation" || i.sounds[0] !== "р" || !ne(t)), h = (e) => e === "automation" || e === "differentiation", g = (e) => i.mode === "lexical" && h(e.mode) || h(i.mode) && e.mode === "lexical", _ = (e) => ({
		...e,
		materialDifficulty: i.materialDifficulty ?? e.materialDifficulty,
		selectionMode: i.selectionMode ?? e.selectionMode
	}), v = i.additional || [], y = v.filter((e) => !g(e.learning)), b = v.filter((e) => g(e.learning)), x = m && (!a || p(t, {
		...i,
		topics: c
	})), ee = y.some((e) => Y(t, e.filters, _(e.learning), a)), S = !b.length || b.some((e) => Y(t, e.filters, _(e.learning), a));
	return f && (x || ee) && S && !(i.exclusions || []).some((e) => Y(t, e.filters, e.learning, !1));
}
function X(e, t, r, i = !0) {
	if (r.namingLanguage && r.mode === "lexical") {
		let n = r.namingLanguage;
		return X(e, t, {
			...r,
			namingLanguage: void 0
		}, i).flatMap((e) => {
			let t = e.translations?.[n];
			return t?.text && !t.disputed && e.variants?.length ? [{
				...e,
				label: t.text
			}] : [];
		});
	}
	let a = !i || r.selectionMode === "approved", o = a ? {
		...r,
		selectionMode: "approved"
	} : r;
	if (r.mode === "math") return He(r.math, a ? 6 : _(r)).map((e) => S(e, o)).filter(w);
	if (r.mode === "exercise" && r.exercise && ([
		"composition",
		"neighbors",
		"parity"
	].includes(r.exercise.task) || r.exercise.task === "comparison" && !r.exercise.quantityPictures)) return Ae([], {
		...r.exercise,
		limit: We(r.exercise, a ? 6 : _(r))
	}, a || _(r) === 6 ? void 0 : _(r), [], o).filter(w);
	let s = new Map(e.filter((e) => e.aliasOf).map((e) => [e.id, e.aliasOf])), c = r.selectionMode === "approved" ? new Set((r.approvedWordIds || []).map((e) => s.get(e) ?? e)) : null, l = (e) => S(e, o), u = (e) => te(e) && (!c || c.has(e.formOf ?? e.id)) && (a || C(e)), d = r.mode === "lexical" ? r.additional?.filter((e) => e.learning.mode === "lexical") : void 0, f = (e) => !r.categoryPaths?.length || r.mode === "reading" && !!e.materialKind || n(e.categories, r.categoryPaths, r.categoryPathsExact) || d?.some(({ learning: t }) => n(e.categories, t.categoryPaths ?? [], t.categoryPathsExact)) === !0;
	if (r.mode === "exercise") return r.exercise ? Ae(r.exercise.task === "riddles" && r.riddleSource ? X(e, t, {
		...r.riddleSource,
		materialDifficulty: r.materialDifficulty,
		riddleSource: void 0
	}, i).filter((e) => e.riddles?.length) : e.filter((e) => u(e) && f(e)).map(l).filter(w), {
		...r.exercise,
		limit: We(r.exercise, a ? 6 : _(r))
	}, a || _(r) === 6 ? void 0 : _(r), e, o).filter(w) : [];
	let p = [
		"reading",
		"automation",
		"differentiation",
		"structure",
		"search"
	], m = p.includes(r.mode) || r.additional?.some((e) => p.includes(e.learning.mode)), h = new Map(e.filter((e) => !e.aliasOf).map((e) => [e.id, e])), g = e.filter((e) => e.aliasOf && e.formRole && h.has(e.aliasOf)).flatMap((e) => {
		let t = h.get(e.aliasOf);
		return !m && (!["any", "lexical"].includes(r.mode) || t.variants?.length || !e.variants?.length) ? [] : [{
			...e,
			aliasOf: void 0,
			formOf: t.id,
			weight: e.formWeight ?? t.weight,
			categories: t.categories,
			topic: t.topic,
			subcategory: t.subcategory
		}];
	}), v = nt([...e, ...g], r), y = et(r), b = (y > 1 && [
		"reading",
		"automation",
		"differentiation"
	].includes(r.mode) && V(r).includes("syllables") ? [...v.filter((e) => e.materialKind !== "syllables"), ...tt(v.filter((e) => e.materialKind === "syllables" && f(e) && Y(e, t, r, !1)), y)] : v).filter((e) => u(e) && f(e) && Y(e, t, r, !1)).map(l).filter(w).map((e) => r.mode === "lexical" || r.additional?.some((e) => e.learning.mode === "lexical") ? {
		...e,
		weight: re(e, !0)
	} : e).filter((e) => a || C(e)), x = /* @__PURE__ */ new Map();
	for (let e of b) {
		let t = e.formOf ?? e.id, n = x.get(t);
		(!n || !n.variants?.length && e.variants?.length || !!n.variants?.length == !!e.variants?.length && e.weight > n.weight) && x.set(t, e);
	}
	return [...x.values()].map((e) => {
		let t = _t(e, r);
		return t > 1 ? {
			...e,
			selectionPriority: t
		} : e;
	});
}
var yt = {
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
}, bt = [
	...H.Свистящие,
	...H.Шипящие,
	...H.Соноры
], xt = {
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
function St(e) {
	let t = [...yt[e] || [], ...xt[e] || []];
	return H.Шипящие.includes(e) && t.push(...H.Свистящие), [...new Set(t)].filter((t) => t !== e);
}
function Ct(e) {
	let t = St(e);
	return H.Свистящие.includes(e) && t.push("р", "р'", "л"), (H["Ранний онтогенез"].includes(e) || H.Гласные.includes(e)) && t.push(...bt), [...new Set(t)].filter((t) => t !== e);
}
function wt(e, t, n) {
	let r = n ? e.mode === "automation" ? [t] : [.../* @__PURE__ */ new Set([...e.sounds, t])] : e.sounds.filter((e) => e !== t), i = e.exclusionsEdited === !0 || e.exclusionsEdited === void 0 && !!e.excludedSounds?.length, a = (i ? e.excludedSounds || [] : [...new Set(r.flatMap(Ct))]).filter((e) => !r.includes(e));
	return {
		...e,
		sounds: r,
		excludedSounds: a,
		exclusionsEdited: i
	};
}
function Tt(e) {
	let t = [...new Set(e.sounds)], n = {
		...e,
		sounds: t,
		rules: Object.fromEntries(Object.entries(e.rules).filter(([e]) => t.includes(e))),
		excludedSounds: (e.excludedSounds || []).filter((e) => !t.includes(e))
	};
	return t.length === 1 ? wt({
		...n,
		mode: "automation"
	}, t[0], !0) : {
		...n,
		mode: t.length > 1 ? "differentiation" : "automation"
	};
}
var Et = [
	["phonetics", 1],
	["morphology", 2],
	["semantics", 4],
	["translations", 8]
];
function Dt(e, t) {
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
function Ot(e) {
	if (!Array.isArray(e)) throw Error("Библиотека должна быть массивом.");
	let t = /* @__PURE__ */ new Set();
	for (let n of e) {
		if (!n || typeof n.id != "string" || !n.id || t.has(n.id) || typeof n.label != "string" || !Number.isFinite(n.weight) || !Array.isArray(n.opposition)) throw Error("Некорректная запись библиотеки.");
		t.add(n.id);
	}
	return e;
}
async function kt(e, t) {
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
var Z = /* @__PURE__ */ new Map();
function At(e) {
	let t = Z.get(e);
	return t || (t = kt(e).catch((t) => {
		throw Z.delete(e), t;
	}), Z.set(e, t)), t;
}
async function jt(e, t, n = 15) {
	let r = new URL(".", e).href;
	try {
		let e = await At(r + "library-index.json"), i = await Promise.all(Et.filter(([, e]) => n & e).map(async ([e]) => {
			let t = await At(r + "library-sections/" + e + ".json");
			if (t.section !== e) throw Error("Incorrect runtime section");
			return t;
		}));
		if (t?.aborted) throw new DOMException("Aborted", "AbortError");
		return Ot(Dt(e, i));
	} catch (n) {
		if (t?.aborted) throw n;
		return Ot(await kt(e, t));
	}
}
// src/model.ts
var Q = {
	topic: "",
	subcategory: "",
	position: "",
	types: Array.from({ length: 15 }, (e, t) => t + 1),
	untyped: !0,
	noOpposition: !1
};
// src/task-material-policy.ts
function Mt(e, t) {
	return (t.exclusionsEdited === !1 ? [] : t.excludedSounds || []).filter((e) => !t.sounds.includes(e)).some((t) => J(e, t)) ? !1 : t.mode === "lexical" ? !(e.categories || []).some((e) => (t.categoryPaths?.length ? t.categoryPaths : t.topics || []).some((t) => e === t || e.startsWith(t + "/") || t.startsWith(e + "/"))) : ![
		"automation",
		"search",
		"differentiation"
	].includes(t.mode) || !t.sounds.some((n) => t.searchTarget === "letter" ? !!e.letters?.[n]?.length : J(e, n));
}
var Nt = (e, t) => {
	let n = 0;
	for (; n < e.length && n < t.length && e[n] === t[n];) n++;
	return n;
};
function Pt(e, t) {
	if (t.mode === "lexical") {
		let n = t.categoryPaths?.length ? t.categoryPaths : t.topics || [], r = n.filter((e) => !n.some((t) => t !== e && e.startsWith(t + "/"))), i = 3;
		for (let t of r) for (let n of e.categories || []) {
			let e = t.split("/"), r = n.split("/"), a = Nt(e, r), o = a >= 2 && a === e.length - 1 && a < r.length ? 0 : a >= 2 ? 1 : a === 1 ? 2 : 3;
			i = Math.min(i, o);
		}
		return i;
	}
	return [
		"automation",
		"search",
		"differentiation"
	].includes(t.mode) && t.searchTarget !== "letter" ? [...new Set(Object.values(H).filter((e) => e.some((e) => t.sounds.includes(e))).flat().filter((e) => !t.sounds.includes(e)))].some((t) => J(e, t)) ? 0 : t.sounds.flatMap(St).some((t) => J(e, t)) ? 1 : 2 : 2;
}
// src/conveyor.ts
function Ft(e, t) {
	return [
		"automation",
		"differentiation",
		"search"
	].includes(t.mode) ? t.searchTarget === "letter" ? !t.sounds.some((t) => !!e.letters?.[t]?.length) : !t.sounds.some((t) => J(e, t)) : !0;
}
// src/workshop-material-worker.ts
var $ = globalThis, It, Lt = (e) => It ??= jt(e).catch((e) => {
	throw It = void 0, e;
}), Rt = (e) => e?.split("/").pop();
function zt(e) {
	let t = e.exercise?.prompt, n = e.exercise?.response, r = t?.kind === "text" ? t.text : t?.kind === "image" ? t.label : e.label, i = t?.kind === "image" ? t.src : t ? void 0 : e.variants?.[0]?.src;
	return {
		id: e.id,
		word: r,
		syllables: ot(r),
		image: Rt(i),
		answer: n?.kind === "text" ? n.text : e.answer,
		prompt: t,
		response: n,
		band: e.selectionProfile?.band,
		number: e.numericValue
	};
}
$.onmessage = (e) => {
	let t = e.data;
	(async () => {
		try {
			let e = await Lt(t.url), n = t.presets[0];
			if (!n) throw Error("Учебная задача не выбрана");
			let r = {
				...structuredClone(n.learning),
				materialDifficulty: t.level
			};
			if (t.presets.length > 1 && (r = {
				...r,
				categoryPaths: [...new Set(t.presets.flatMap((e) => e.learning.categoryPaths || []))]
			}), r.mode === "math" && (r = {
				...r,
				math: {
					...r.math,
					from: t.from,
					target: t.to
				}
			}), ["automation", "differentiation"].includes(r.mode) && t.sounds) {
				let e = [
					"",
					"начало",
					"середина",
					"конец"
				][t.pos], n = {
					...U(r.mode),
					...e ? { positions: [e] } : {}
				}, i = r.mode === "differentiation" && r.sounds.length > 1 ? [t.sounds, ...r.sounds.slice(1).filter((e) => e !== t.sounds)] : [t.sounds];
				r = Tt({
					...r,
					sounds: i,
					rules: {
						...r.rules,
						[t.sounds]: n
					}
				});
			}
			let i = (e) => (e || []).map((e) => ({
				learning: e.learning,
				filters: e.filters || Q
			}));
			r = {
				...r,
				additional: [...r.additional || [], ...i(t.additional)],
				exclusions: [...r.exclusions || [], ...i(t.exclusions)]
			};
			let a = t.groupRules?.length ? [...new Map(t.groupRules.flatMap((n) => X(e, n.filters || Q, {
				...n.learning,
				materialDifficulty: t.level,
				additional: [...n.learning.additional || [], ...i(t.additional)],
				exclusions: [...n.learning.exclusions || [], ...i(t.exclusions)]
			})).map((e) => [e.id, e])).values()] : X(e, n.filters || Q, r), o = r.mode !== "math" && r.mode !== "exercise" && !r.contentKinds?.includes("letters"), s = a.filter((e) => {
				if (!o) return !0;
				let n = e.label.length, r = e.syllableCount ?? (e.label.match(/[аеёиоуыэюя]/gi) || []).length;
				return n >= t.min && n <= t.max && r >= t.syllMin && r <= t.syllMax;
			}), c = ie(t.presentation === "pictures" && r.mode !== "math" && r.mode !== "exercise" ? s.filter((e) => e.variants?.length) : s).sort((e, t) => (e.selectionProfile?.band ?? 6) - (t.selectionProfile?.band ?? 6) || t.weight - e.weight);
			if (t.singleGroup && t.groupRules?.length === 1) {
				let n = t.groupRules[0], r = {
					...n.learning,
					materialDifficulty: t.level,
					additional: [...n.learning.additional || [], ...i(t.additional)],
					exclusions: [...n.learning.exclusions || [], ...i(t.exclusions)]
				}, a = n.filters || Q, o = new Set(X(e, a, r, !1).map((e) => e.id)), s = new Set((r.exclusions || []).flatMap((t) => X(e, t.filters, t.learning, !1).map((e) => e.id))), l = X(e, a, {
					...st,
					materialDifficulty: t.level,
					contentKinds: r.contentKinds,
					additional: i(t.additional),
					exclusions: i(t.exclusions)
				}), u = new Set(c.map((e) => e.label.toLocaleLowerCase("ru"))), d = ie(l.filter((e) => !o.has(e.id) && !s.has(e.id) && !u.has(e.label.toLocaleLowerCase("ru")) && Ft(e, r) && Mt(e, r) && (r.mode !== "lexical" || !!e.categories?.length) && (![
					"automation",
					"differentiation",
					"search"
				].includes(r.mode) || r.searchTarget === "letter" || !!e.phonemes) && (r.mode !== "structure" || e.type != null) && (t.presentation !== "pictures" || !!e.variants?.length) && e.label.length >= t.min && e.label.length <= t.max && (e.syllableCount ?? (e.label.match(/[аеёиоуыэюя]/gi) || []).length) >= t.syllMin && (e.syllableCount ?? (e.label.match(/[аеёиоуыэюя]/gi) || []).length) <= t.syllMax).map((e) => T(e, r)).filter((e) => !!e)).sort((e, t) => Pt(e, r) - Pt(t, r) || t.weight - e.weight);
				if (![
					"lexical",
					"automation",
					"differentiation",
					"search",
					"structure"
				].includes(r.mode)) {
					$.postMessage({
						id: t.id,
						error: "Для этого условия пока не настроен подбор неподходящих карточек.",
						rows: []
					});
					return;
				}
				if (!c.length || !d.length) {
					$.postMessage({
						id: t.id,
						error: "Недостаточно подходящих и неподходящих элементов для проверки условия.",
						rows: []
					});
					return;
				}
				let f = [];
				for (let e = 0; e < Math.max(c.length, d.length); e++) e < c.length && f.push({
					...zt(c[e]),
					matchesGroup: !0
				}), e < d.length && f.push({
					...zt(d[e]),
					matchesGroup: !1
				});
				$.postMessage({
					id: t.id,
					rows: f
				});
				return;
			}
			$.postMessage({
				id: t.id,
				rows: c.map(zt)
			});
		} catch (e) {
			$.postMessage({
				id: t.id,
				error: e instanceof Error ? e.message : String(e),
				rows: []
			});
		}
	})();
};
