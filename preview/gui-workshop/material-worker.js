// src/settings/topic-navigation.ts
function e(e) {
	let t = [...new Set(e)];
	return t.filter((e) => !t.some((t) => t !== e && t.startsWith(e + "/")));
}
function t(t, n, r = !1) {
	return r ? e(t || []).some((e) => n.includes(e)) : (t || []).some((e) => n.some((t) => e === t || e.startsWith(t + "/")));
}
// src/speech-difficulty.ts
var n = /* @__PURE__ */ new Set([
	"а",
	"о",
	"у",
	"ы",
	"э",
	"и"
]), r = (e) => e.toLocaleLowerCase("ru").replace(/[’ь]/g, "'").replace(/^[йчщ]$/u, (e) => e + "'"), i = /* @__PURE__ */ new Set([
	"с",
	"с'",
	"з",
	"з'",
	"л'"
]), a = /* @__PURE__ */ new Set([
	"ц",
	"ш",
	"ж",
	"ч'",
	"щ'",
	"л"
]), o = /* @__PURE__ */ new Set(["р", "р'"]);
function s(e) {
	let t = r(e);
	return o.has(t) ? 4 : a.has(t) ? 3 : i.has(t) ? 2 : 1;
}
function c(e) {
	let t = [[]];
	for (let n of e) n === " " || n === "-" ? t.at(-1).length && t.push([]) : t.at(-1).push(r(n));
	let i = t.filter((e) => e.length).map((e) => {
		let t = e.filter((e) => n.has(e)).length;
		if (!t) return null;
		let r = 0, i = [];
		for (let t of [...e, "а"]) n.has(t) ? (r > 1 && i.push(r), r = 0) : r++;
		let a = !n.has(e.at(-1)), o = i.length, s = i.some((e) => e >= 3);
		return o ? t >= 5 ? 5 : t === 4 ? o === 1 && !s ? 4 : 5 : t === 3 ? s || o >= 3 ? 5 : o === 1 && !a ? 3 : 4 : s ? o >= 2 ? 5 : 4 : o === 1 ? 3 : o === 2 ? 4 : 5 : t <= 2 && !a ? 1 : t <= 2 || t === 3 && !a ? 2 : t === 3 ? 3 : 4;
	});
	return !i.length || i.some((e) => e === null) ? null : Math.max(...i.map((e) => e));
}
function l(e, t = []) {
	if (!e.phonemes?.length) return null;
	let n = e.phonemes.map(r), i = new Set(t.map(r)), a = c(n);
	if (a === null) return null;
	let o = n.filter((e) => e !== " " && e !== "-" && !i.has(e)), l = Math.max(1, ...o.map(s)), u = n.filter((e) => i.has(e)).length, d = o.filter((e) => s(e) > 1).length;
	return Math.min(5, Math.max(l, a) + +(u >= 2 || d >= 2));
}
function u(e) {
	return e === "prototype" ? 1 : e === "typical" || e === void 0 ? 2 : e === "atypical" ? 4 : e === "conditional" ? 5 : 2;
}
function d(e, t) {
	let n = e.categoryTypicality;
	if (!n) return null;
	let r = t.categoryPaths?.length ? t.categoryPaths : t.topics?.length ? t.topics : [];
	if (!r.length) return null;
	let i = Object.entries(n).filter(([e]) => r.some((t) => e === t || e.startsWith(t + "/")));
	return i.length ? Math.min(...i.map(([, e]) => u(e))) : null;
}
function f(e, t) {
	let n = t.materialDifficulty;
	if (!n || t.selectionMode === "approved" || n >= 5) return !0;
	if (t.mode === "automation" || t.mode === "differentiation") {
		let r = l(e, t.sounds);
		return r !== null && r <= n;
	}
	if (t.mode === "lexical") {
		let r = d(e, t);
		return r === null || r <= n;
	}
	return !0;
}
// src/reading-phenomena.ts
var p = "аэоуыиеёюя", m = "бвгджзйклмнпрстфхцчшщ";
function h(e, t) {
	if (!t?.length) return null;
	let n = [...e.toLocaleLowerCase("ru").replace(/\u0301/g, "")], r = t.map((e) => e.replace(/[’']/g, "")), i = n.filter((e) => p.includes(e)), a = r.filter((e) => "аэоуыи".includes(e)), o = {
		е: "э",
		ё: "о",
		ю: "у",
		я: "а"
	}, s = i.length !== a.length || i.some((e, t) => "оея".includes(e) && (o[e] || e) !== a[t]), c = n.filter((e, t) => "еёюя".includes(e) && (t === 0 || p.includes(n[t - 1]) || "ьъ".includes(n[t - 1]))).length, l = r.filter((e) => m.includes(e)).filter((e) => e === "й" && c ? (c--, !1) : !0), u = n.filter((e) => m.includes(e));
	return {
		vowelReduction: s,
		consonantChange: l.length !== u.length || u.some((e, t) => e !== l[t])
	};
}
// src/material-difficulty-profile.ts
var g = (e) => e.materialDifficulty ?? 6, _ = [
	[2, 4],
	[3, 5],
	[4, 7],
	[5, 9],
	[7, Infinity]
], v = {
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
function y(e) {
	if (e.materialKind === "letters") return 1;
	if (e.materialKind === "syllables") return v[e.syllablePattern || ""] ?? 5;
	let t = [...e.label.normalize("NFC").replace(/\u0301/g, "")].length, n = e.readingPhenomena ?? h(e.label, e.phonemes), r = /[бвгджзйклмнпрстфхцчшщ]{2}/iu.test(e.label);
	return t <= 4 && !r && n && !n.vowelReduction && !n.consonantChange ? 1 : t <= 5 && !r && n && !n.vowelReduction && !n.consonantChange ? 2 : t >= 7 && (t >= 10 || /[бвгджзйклмнпрстфхцчшщ]{3}/iu.test(e.label) || r && n?.consonantChange && n?.vowelReduction) ? 5 : t <= 7 ? 3 : t <= 9 ? 4 : 5;
}
function b(e) {
	let t = e.acquisitionAge, n = typeof t == "number" && Number.isFinite(t) ? t <= 3 ? 1 : t <= 5 ? 2 : t <= 7 ? 3 : t <= 12 ? 4 : 5 : 1, r = e.weight >= 75 ? 1 : e.weight >= 55 ? 2 : e.weight >= 35 ? 3 : e.weight >= 15 ? 4 : 5;
	return Math.max(n, r);
}
function x(e, t) {
	return Math.max(b(e), d(e, t) ?? 1);
}
function ee(e, t) {
	let n = g(t);
	if (n === 6 || t.selectionMode === "approved") {
		let { selectionProfile: n, selectionManual: r, ...i } = e;
		return t.selectionMode === "approved" ? {
			...i,
			selectionManual: !0
		} : i;
	}
	let r = [t, ...(t.additional || []).map((e) => e.learning)], i = r.filter((e) => e.mode === "automation" || e.mode === "differentiation"), a = r.filter((e) => e.mode === "lexical"), o = r.some((e) => e.mode === "reading"), s = [];
	e.exercise && e.selectionProfile?.level === n && s.push(e.selectionProfile.band);
	let u = !e.materialKind && !e.mathBand && !["math"].includes(t.mode);
	u && s.push(b(e));
	for (let t of i) s.push(l(e, t.sounds) ?? 5);
	for (let t of a) s.push(x(e, t));
	return o && s.push(y(e)), u && t.mode === "exercise" && t.categoryPaths?.length && s.push(d(e, t) ?? 1), u && t.mode === "exercise" && [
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
	].includes(t.exercise?.task || "") && s.push(c(e.phonemes || []) ?? 5), r.some((e) => e.mode === "structure") && s.push(e.phonemes?.length ? c(e.phonemes) ?? 5 : 5), e.mathBand && s.push(e.mathBand), s.length ? {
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
function S(e) {
	return !e.aliasOf && !e.dataDisputed;
}
function C(e) {
	return S(e) && Number.isFinite(e.weight) && e.weight > 0;
}
function te(e) {
	return e.phonemes === null ? !0 : e.phonemes ? e.phonemes.some((e) => [
		"р'",
		"л",
		"л'",
		"й",
		"й'"
	].includes(e)) : e.opposition.length > 0;
}
function ne(e, t = !1) {
	return t ? e.taskWeights?.lexical_topic ?? e.weight : e.weight;
}
function re(e) {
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
	let n = ee(e, t);
	return S(n) && (t.selectionMode === "approved" || C(n)) && w(n) ? n : null;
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
function ie(e, t, n) {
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
// src/task-registry.ts
var D = [
	"memory",
	"matching",
	"transformations"
], O = [
	"matching",
	"sorting",
	"transformations",
	"conveyor"
], k = (e, t, n, r, i, a = [], o = "available") => ({
	id: e,
	module: t,
	category: n,
	title: r,
	games: i,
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
}), ae = [
	k("sound-analysis", "Фонематические процессы", "Звуковой анализ", "Звуковой анализ", [
		"matching",
		"sorting",
		"transformations"
	], ["phonemes"]),
	k("sound-count", "Фонематические процессы", "Звуковой анализ", "Количество звуков", [
		"matching",
		"sorting",
		"transformations",
		"conveyor"
	], ["phonemes"]),
	k("syllable-count", "Грамота", "Слоговой анализ", "Количество слогов", [
		"matching",
		"sorting",
		"transformations",
		"conveyor"
	], ["syllables"]),
	k("syllable-schema", "Грамота", "Слоговой анализ", "Схема слогов и ударения", [
		"matching",
		"sorting",
		"transformations"
	], ["syllables"]),
	k("stressed-vowel", "Грамота", "Ударение", "Ударный гласный — слово", [...D, "sorting"], ["stress"]),
	k("first-sound", "Фонематические процессы", "Звуки слова", "Определение первого звука", ["conveyor"], ["phonemes"]),
	k("last-sound", "Фонематические процессы", "Звуки слова", "Определение последнего звука", ["conveyor"], ["phonemes"]),
	k("same-first", "Фонематические процессы", "Звуки слова", "Подбор слов с одинаковым первым звуком", D, ["phonemes"]),
	k("same-last", "Фонематические процессы", "Звуки слова", "Подбор слов с одинаковым последним звуком", D, ["phonemes"]),
	k("vowel-consonant", "Фонематические процессы", "Классификация звуков", "Гласный или согласный", O, ["phonemes"]),
	k("hard-soft", "Фонематические процессы", "Дифференциация", "Твёрдый или мягкий", O, ["phonemes"]),
	k("voiced-voiceless", "Фонематические процессы", "Дифференциация", "Звонкий или глухой", O, ["phonemes"]),
	k("sound-presence", "Фонематические процессы", "Дифференциация", "Есть звук — нет звука", O, ["phonemes"]),
	k("one-many", "Речь", "Словоизменение", "Один — много", D, ["plural", "images"]),
	k("diminutive", "Речь", "Словообразование", "Назови ласково", D, ["diminutive", "images"]),
	k("gender", "Речь", "Словоизменение", "Род и число", [
		"sorting",
		"transformations",
		"conveyor"
	], ["gender"]),
	k("part-whole", "Речь", "Лексические отношения", "Часть — целое", [...D, "sorting"], ["part_of"]),
	k("whose-trace", "Речь", "Лексические отношения", "Кто оставил след?", [...D, "sorting"], ["images", "belongs_to"]),
	k("dwelling", "Речь", "Лексические отношения", "Кто где живёт", [...D, "sorting"], ["dwells_in"]),
	k("nutrition", "Речь", "Лексические отношения", "Кто чем питается", [...D, "sorting"], ["eats"]),
	k("voice", "Речь", "Лексические отношения", "Кто как голос подаёт", D, ["typical_voice", "verb_form"]),
	k("offspring", "Речь", "Лексические отношения", "Кто чей детёныш", D, ["offspring"]),
	k("produces", "Речь", "Лексические отношения", "Кто что даёт", D, ["produces"]),
	k("purpose", "Речь", "Лексические отношения", "Что для чего", D, ["used_for"]),
	k("source-product", "Речь", "Лексические отношения", "Что из чего получают", [...D, "sorting"], ["made_from"]),
	k("profession-tool", "Речь", "Лексические отношения", "Кому что нужно", [...D, "sorting"], ["needs_tool"]),
	k("property-object", "Речь", "Лексические отношения", "Признак — предмет", [
		...D,
		"sorting",
		"conveyor"
	], ["property"]),
	k("riddles", "Речь", "Лексические отношения", "Загадки", ["matching", "transformations"], ["riddles"]),
	k("synonyms", "Речь", "Значения слов", "Синонимы", D, ["synonym"]),
	k("antonyms", "Речь", "Значения слов", "Антонимы", D, ["antonym"]),
	k("speech-count", "Речь", "Словоизменение", "Посчитай", ["transformations"], [
		"count_forms",
		"gender",
		"images"
	]),
	k("composition", "Математика", "Числа", "Состав числа", [
		"matching",
		"transformations",
		"conveyor"
	]),
	k("number-quantity", "Математика", "Числа", "Число — количество", [...D, "sorting"], ["images"]),
	k("neighbors", "Математика", "Числа", "Соседи числа", ["matching", "transformations"]),
	k("comparison", "Математика", "Сравнение", "Больше — меньше — равно", [
		"sorting",
		"conveyor",
		"transformations"
	]),
	k("parity", "Математика", "Числа", "Чётные и нечётные", ["sorting", "conveyor"]),
	k("figure-name", "Математика", "Форма", "Фигура — название", [...D, "sorting"]),
	k("object-shape", "Математика", "Форма", "Форма предмета — фигура", [...D, "sorting"], ["pictured_shape"]),
	k("translation", "Иностранные языки", "Лексика", "Перевод слов", D, ["translation"]),
	...[
		"schema-coloring",
		"cases",
		"adjective-agreement",
		"verb-forms",
		"made-of",
		"object-action",
		"tool-action",
		"ordinal-count",
		"number-sequence"
	].map((e) => k(e, "Резерв", "Запланировано", e, [], [], "disabled"))
], oe = (e) => ae.find((t) => t.id === e), se = (e) => e === "conveyor" || e === "maze", ce = (e) => [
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
function le(e, t) {
	let n = oe(e);
	return n?.status === "available" && n.games.includes(t === "maze" ? "conveyor" : t);
}
// src/exercise-generator.ts
var A = "аэоуыи", j = (e) => e.replace(/[’']/g, ""), M = (e) => ({
	kind: "text",
	text: e
});
function N(e) {
	switch (e.kind) {
		case "text": return e.text;
		case "image": return e.label;
		case "sounds": return e.level === "positions" ? (e.positions || []).map((e) => [
			"Начало",
			"Середина",
			"Конец"
		][e]).join(", ") : e.tokens.map((e) => A.includes(j(e)) ? "🟥" : e.endsWith("'") || [
			"ч",
			"щ",
			"й"
		].includes(j(e)) ? "🟩" : "🟦").join(" ");
		case "syllables": return Array.from({ length: e.count }, (t, n) => n + 1 === e.stress ? "▬́" : "▬").join(" ");
		case "quantity": return String(e.count);
		case "composition": return (e.whole ?? "?") + " = " + (e.parts[0] ?? "?") + " + " + (e.parts[1] ?? "?");
		case "comparison": return e.left + " " + (e.operator || "?") + " " + e.right;
		case "shape": return e.shape;
	}
}
function ue(e) {
	return e.kind === "quantity" ? JSON.stringify([
		e.kind,
		e.count,
		e.srcs
	]) : e.kind === "image" ? JSON.stringify([e.src, e.scale ?? 1]) : N(e).toLocaleLowerCase("ru");
}
var de = (e) => ({
	id: e,
	label: "",
	topic: null,
	subcategory: null,
	position: "",
	type: null,
	opposition: [],
	weight: 70,
	images: 0
}), P = (e) => e.variants?.find((e) => e.depictedCount === 1) || (e.autoQuantityAllowed ? e.variants?.find((e) => e.depictedCount == null && e.quantityUnit === "inferred") : void 0), F = (e, t) => t.presentation === "image" && e.variants?.[0] ? {
	kind: "image",
	src: e.variants[0].src,
	label: e.label
} : M(e.label);
function fe(e, t, n, r, i, a) {
	return {
		...i || de(t),
		id: "exercise:" + e + ":" + t,
		label: N(n),
		answer: N(r),
		exercise: {
			task: e,
			prompt: n,
			response: r,
			group: N(r),
			sourceId: i?.id,
			expected: a
		},
		materialKind: void 0,
		weight: Math.max(1, i?.weight || 70)
	};
}
function I(e) {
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
function pe(e, t) {
	if (!e.countForms) return null;
	let n = I(e);
	return n ? (t === 1 ? n === "ж" ? "одна" : n === "ср" ? "одно" : "один" : t === 2 ? n === "ж" ? "две" : "два" : t === 3 ? "три" : t === 4 ? "четыре" : "пять") + " " + (t === 1 ? e.countForms.one : t < 5 ? e.countForms.two : e.countForms.five) : null;
}
var me = {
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
	antonyms: ["antonym"]
}, he = {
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
function L(e, t, n, r = e, i) {
	if (!le(t.task, t.game)) return [];
	if ([
		"first-sound",
		"last-sound",
		"same-first",
		"same-last"
	].includes(t.task) && t.presentation !== "image" && (t = {
		...t,
		presentation: "image"
	}), t.game === "maze") return L(e, {
		...t,
		game: "conveyor"
	}, n, r, i);
	let a = i ?? {
		mode: "exercise",
		sounds: [],
		rules: {},
		preferShared: !1,
		materialDifficulty: n ?? 6,
		exercise: t
	}, o = [
		"composition",
		"neighbors",
		"comparison",
		"parity",
		"number-quantity"
	].includes(t.task), s = t.task === "number-quantity" || t.task === "comparison" && t.quantityPictures, c = new Map(o ? [] : r.map((e) => [e.id, e])), l = o && !s ? [] : e.filter((e) => !e.aliasOf && !e.dataDisputed && !e.exercise && (t.presentation !== "image" || !!e.variants?.length)).map((e) => T(e, a)).filter((e) => !!e), u = [], d = Math.max(t.task === "number-quantity" ? 1 : 2, Math.min(t.task === "number-quantity" && t.game === "matching" ? 10 : ["composition", "number-quantity"].includes(t.task) ? 20 : 1e3, t.limit ?? (t.task === "composition" ? 7 : 10))), f = t.seed ?? 0, p = (e, n, r, i = "", o, s = []) => {
		let c = ie(e, s, a);
		c && u.push(fe(t.task, e.id + i, n, r, c, o));
	};
	if ([
		"composition",
		"neighbors",
		"comparison",
		"parity",
		"number-quantity"
	].includes(t.task)) {
		let e = l.filter((e) => P(e)).map((e) => ({
			...e,
			variants: [P(e)]
		})), n = (n) => {
			let r = Array.from({ length: Math.max(1, n) }, (n, r) => e[t.heterogeneous ? (r + f) % e.length : f % e.length]).filter(Boolean);
			return {
				kind: "quantity",
				count: n,
				srcs: r.map((e) => e.variants[0].src),
				labels: r.map((e) => e.label),
				seed: f
			};
		};
		for (let r = t.task === "composition" ? d : 1; r <= d; r++) {
			let i = {
				...de(String(r)),
				mathBand: t.task === "composition" ? r <= 3 ? 1 : r <= 5 ? 2 : r <= 7 ? 3 : r <= 9 ? 4 : 5 : t.task === "number-quantity" ? r <= 3 ? 1 : r <= 5 ? 2 : r <= 7 ? 3 : r <= 10 ? 4 : 5 : r <= 5 ? 1 : r <= 10 ? 2 : r <= 20 ? 3 : r <= 100 ? 4 : 5
			};
			if (t.task === "composition") for (let e = 1; e < r; e++) if (t.game === "conveyor") for (let n of [!0, !1]) {
				let a = r - e + +!n, o = e + a === (t.limit ?? 7);
				p(i, {
					kind: "composition",
					whole: null,
					parts: [e, a]
				}, M(o ? "Да" : "Нет"), ":" + e + ":" + a, o);
			}
			else {
				let t = (e + f) % 2;
				p(i, {
					kind: "composition",
					whole: r,
					parts: t ? [r - e, null] : [null, r - e]
				}, M(String(e)), ":" + e);
			}
			if (t.task === "neighbors" && r < d && p(i, M(r - 1 + "  ?  " + (r + 1)), M(String(r))), t.task === "parity" && p(i, M(String(r)), M(r % 2 ? "Нечётные" : "Чётные")), t.task === "number-quantity" && e.length && r <= 20) {
				let e = n(r), a = t.game === "matching" && !!t.reverse;
				p(i, a ? M(String(r)) : e, a ? e : M(String(r)));
			}
			if (t.task === "comparison") for (let n of [
				Math.max(0, r - 1),
				r,
				r + 1
			].filter((e) => e <= d)) {
				if (t.quantityPictures && !e.length) continue;
				let a = r < n ? "<" : r > n ? ">" : "=", o = {
					kind: "comparison",
					left: r,
					right: n,
					srcs: t.quantityPictures ? e.map((e) => e.variants[0].src) : void 0,
					seed: f
				};
				if (t.game === "conveyor") for (let e of [
					"<",
					"=",
					">"
				]) p(i, {
					...o,
					operator: e
				}, M(e === a ? "Да" : "Нет"), ":" + n + e, e === a);
				else p(i, o, M(a), ":" + n);
			}
		}
	} else if (me[t.task]) {
		let e = [];
		for (let r of l) {
			let i = me[t.task], a = (r.relations || []).filter((e) => i.includes(e.type)), o = (e, t = !1) => !n || !e || e === "characteristic" || e === "allowed" && n >= 3 || e === "contextual" && (t || n === 5), s = t.presentation === "image" ? (r.variants || []).flatMap((e) => {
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
				return [...new Map(t.map((e) => [e.targetId, e])).values()].filter((e) => o(e.characteristicness, !0)).map((n) => ({
					word: {
						...r,
						variants: [e]
					},
					variantId: e.id,
					target: n.targetId,
					label: n.label,
					all: /* @__PURE__ */ new Set([...a.map((e) => e.targetId), ...t.map((e) => e.targetId)])
				}));
			}) : [];
			for (let n of a) {
				if (!o(n.characteristicness)) continue;
				let i = n.label;
				t.task === "voice" && (i = n.forms?.present_3sg || "", !i) || e.push({
					word: r,
					target: n.targetId,
					label: i,
					all: new Set(a.map((e) => e.targetId))
				});
			}
			e.push(...s);
		}
		let r = [];
		for (let i of e) {
			let e = c.get(i.target);
			if (!e && n && n < 5 && a.selectionMode !== "approved") continue;
			let o = ie(i.word, e ? [E(e, i.label)] : [], a);
			if (!o || (i.word = o, t.game !== "sorting" && r.some((e) => e.word.id === i.word.id && e.variantId === i.variantId)) || ["memory", "matching"].includes(t.game) && r.some((e) => e.target === i.target || e.all.has(i.target) || i.all.has(e.target))) continue;
			r.push(i);
			let s = F(i.word, t), l = M(i.label), d = !!t.reverse != (t.task === "property-object");
			if (t.game === "sorting") {
				let e = fe(t.task, d ? i.target : i.word.id + (i.variantId ? ":" + i.variantId : ""), d ? l : s, d ? s : l, i.word);
				e.exercise.sourceId = d ? i.target : i.word.id, u.push(e);
			} else p(i.word, d ? l : s, d ? s : l, ":" + i.target + (i.variantId ? ":" + i.variantId : ""));
		}
	} else for (let e of l) {
		let n = F(e, t), i = e.phonemes || [], a = e.syllableCount ?? i.filter((e) => A.includes(j(e))).length, o = i[0], s = i.at(-1), c = t.sound || "с";
		if (t.task === "sound-analysis" && i.length) {
			let r = [...new Set(i.flatMap((e, t) => e === c ? [t === 0 ? 0 : t === i.length - 1 ? 2 : 1] : []))];
			if ((t.level ?? "positions") === "positions" && !r.length) continue;
			p(e, n, {
				kind: "sounds",
				tokens: i,
				level: t.level ?? "positions",
				positions: r,
				targetSound: c,
				stress: e.stressSyllable
			});
		}
		if (t.task === "sound-count" && i.length && p(e, n, M(String(i.length))), t.task === "syllable-count" && a > 0 && p(e, n, M(String(a))), t.task === "syllable-schema" && a > 0 && p(e, n, {
			kind: "syllables",
			count: a,
			stress: e.stressSyllable
		}), t.task === "stressed-vowel" && e.stressedVowel) {
			let r = M("[" + e.stressedVowel.toLocaleLowerCase("ru") + "]"), i = ["sorting", "transformations"].includes(t.game);
			p(e, i ? n : r, i ? r : n);
		}
		if (t.task === "first-sound" && o && p(e, n, M("[" + o + "]")), t.task === "last-sound" && s && p(e, n, M("[" + s + "]")), t.task === "vowel-consonant" && o && (t.includeIotated || ![
			"е",
			"ё",
			"ю",
			"я"
		].includes(e.label[0]?.toLocaleLowerCase("ru"))) && p(e, n, M(A.includes(j(o)) ? "Гласный" : "Согласный")), t.task === "sound-presence" && i.length && p(e, n, M(i.includes(c) ? "Есть звук" : "Нет звука"), "", i.includes(c)), t.task === "hard-soft" && i.length) {
			let t = i.includes(j(c));
			t !== i.includes(j(c) + "'") && p(e, n, M(t ? "Твёрдый" : "Мягкий"));
		}
		if (t.task === "voiced-voiceless" && i.length) {
			let t = {
				б: "п",
				в: "ф",
				г: "к",
				д: "т",
				ж: "ш",
				з: "с"
			}, r = j(c), a = t[r] || "с", o = i.some((e) => j(e) === r);
			o !== i.some((e) => j(e) === a) && p(e, n, M(o ? "Звонкий" : "Глухой"));
		}
		if (t.task === "one-many") {
			let t = e.verifiedForms?.plural || e.suggestedForms?.plural || e.inflections?.nomn_plur, n = P(e), r = e.variants?.find((e) => (e.depictedCount ?? 0) > 1);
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
				let a = e.formMaterials?.[i], o = r.filter((e) => !e.aliasOf && !e.dataDisputed && e.label.toLocaleLowerCase("ru") === i.toLocaleLowerCase("ru")), s = o.length === 1 && ((t) => {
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
				} : M(i), "", void 0, [E(e, i)]);
			}
		}
		if (t.task === "gender") {
			let r = I(e);
			(e.gender === "мн" || !e.inflections?.nomn_sing && e.inflections?.nomn_plur) && t.genderDisplay === "possessive" && t.includePlural ? p(e, n, M("Мои")) : r && p(e, n, M(t.genderDisplay === "possessive" ? {
				м: "Мой",
				ж: "Моя",
				ср: "Моё"
			}[r] : {
				м: "Мужской род",
				ж: "Женский род",
				ср: "Средний род"
			}[r]));
		}
		if (t.task === "speech-count" && P(e) && e.countForms && I(e) && (!t.sourceId || e.id === t.sourceId)) {
			let t = [
				e.countForms.one,
				e.countForms.two,
				e.countForms.five
			].map((t) => E(e, t));
			for (let n = 1; n <= 5; n++) {
				let r = pe(e, n);
				r && p(e, {
					kind: "quantity",
					count: n,
					srcs: [P(e).src],
					seed: f
				}, M(r), ":" + n, void 0, t);
			}
		}
		if (t.task === "figure-name" && he[e.label]) for (let n = 0; n < (t.game === "sorting" ? 3 : 1); n++) p(e, {
			kind: "shape",
			shape: he[e.label],
			color: [
				"#d88a38",
				"#498ba8",
				"#9766ab"
			][n],
			scale: .75 + n * .1
		}, M(e.label), ":" + n);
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
				(t.presentation !== "image" || !i.textOnly && n) && p(e, M(i.text), t.presentation === "image" && n ? {
					kind: "image",
					src: n.src,
					label: i.answer
				} : M(i.answer), ":" + i.id);
			}
		}
		if (t.task === "translation") {
			let r = e.translations?.[t.language || "en"];
			if (!r || r.disputed || !r.text) continue;
			let i = r.countable !== !1 && (r.number !== "plural" || ["fr", "es"].includes(t.language || "en"));
			if (t.article && i && !r.article) continue;
			let a = M((t.article && i ? r.article + " " : "") + r.text);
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
			let e = r[0], i = r.find((t) => t.id !== e.id && t.label !== e.label && t.variants?.[0]?.src !== e.variants?.[0]?.src);
			i && p(e, F(e, t), F(i, t), ":" + n, void 0, [i]);
		}
	}
	let m = se(t.game) && ce(t.task) ? u.map((e) => ({
		...e,
		exercise: {
			...e.exercise,
			expected: t.target === void 0 ? void 0 : e.exercise.group === t.target
		}
	})) : u.filter((e) => !t.target || e.exercise.group === t.target);
	if (t.game === "memory" || t.game === "matching") {
		let e = /* @__PURE__ */ new Set(), t = /* @__PURE__ */ new Set();
		return m.filter((n) => {
			let r = ue(n.exercise.prompt), i = ue(n.exercise.response);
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
}, ge = [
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
], z = 1e3;
function _e(e = {}) {
	let t = {
		...R,
		...e
	}, n = Math.max(1, Math.min(z, Number.isFinite(t.target) ? Math.trunc(t.target) : R.target)), r = Math.max(1, Math.min(n, Number.isFinite(t.from) ? Math.trunc(t.from) : 2)), i = t.includeZero !== !1, a = [];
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
		for (let n = +!i; n <= Math.min(32, z - e); n++) t.subtract && a.push([e + n + " − " + n, e]);
		if (t.multiply) for (let t = 1; t <= Math.min(32, e); t++) e % t === 0 && a.push([t + " × " + e / t, e]);
		if (t.divide) for (let t = 1; t <= Math.min(32, Math.floor(z / e)); t++) a.push([e * t + " ÷ " + t, e]);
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
var ve = 998001;
[...ge];
var ye = [
	5,
	10,
	20,
	100,
	1e3
], be = [
	3,
	5,
	7,
	9,
	10
];
function xe(e = {}, t = 6) {
	let n = Math.min(5, t) - 1, r = {
		...R,
		...e
	}, i = r.kind === "composition" ? be[n] : r.multiply && t >= 5 ? ve : r.multiply && t === 4 ? 8991 : r.divide && t >= 4 ? 999 : ye[n];
	return {
		...r,
		target: e.target ?? i,
		from: e.from ?? (r.kind === "composition" ? 2 : 0)
	};
}
var Se = (e) => e <= 5 ? 1 : e <= 10 ? 2 : e <= 20 ? 3 : e <= 100 ? 4 : 5, Ce = (e, t) => e <= 3 || t <= 3 ? 1 : [
	4,
	5,
	10
].includes(e) || [
	4,
	5,
	10
].includes(t) ? 2 : 3, we = (e) => e <= 3 ? 1 : e <= 5 ? 2 : e <= 7 ? 3 : e <= 9 ? 4 : 5;
function Te(e, t, n, r = !1) {
	let i = Math.max(e, t, n), a = i > 10 && (r ? Math.floor(e / 10) !== Math.floor(n / 10) && t % 10 > e % 10 : e % 10 + t % 10 >= 10);
	return Math.max(Se(i), a ? 3 : 1);
}
function Ee(e = {}, t) {
	if (t === void 0 && !(e.target && e.target > 1e3)) return _e(e);
	let n = t ?? 6, r = {
		...R,
		...e
	}, i = Math.max(1, Math.min(ve, e.target ?? (r.answerOnly ? xe(e, n).target : r.kind === "composition" ? 10 : r.multiply ? 998001 : 1e3))), a = Math.max(0, Math.min(i, e.from ?? (r.kind === "composition" ? 2 : 0))), o = r.includeZero !== !1, s = /* @__PURE__ */ new Map();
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
			band: we(e)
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
				r.add && c(n + " + " + e, t, Te(n, e, t)), r.subtract && c(t + " − " + n, e, Te(t, n, e, !0));
			}
		}
		if (r.multiply || r.divide) {
			for (let e = 1; e <= 10; e++) for (let t = 1; t <= 10; t++) {
				let n = Ce(e, t);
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
					c(e + " × " + t, i, e <= 10 && t <= 10 ? Ce(e, t) : Math.min(e, t) < 10 ? 4 : 5);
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
function De(e, t = 6) {
	if (e.task === "number-quantity" && e.game === "matching") return Math.max(1, Math.min(10, e.limit !== void 0 && e.limitManual !== !1 ? e.limit : [
		3,
		5,
		7,
		10,
		10
	][Math.min(5, t) - 1]));
	if (e.limit !== void 0 && e.limitManual !== !1) return e.limit;
	let n = Math.min(5, t) - 1;
	return e.task === "composition" ? be[n] : e.task === "number-quantity" || e.task === "comparison" && e.quantityPictures ? [
		3,
		5,
		7,
		10,
		20
	][n] : [
		"neighbors",
		"comparison",
		"parity"
	].includes(e.task) ? ye[n] : e.limit;
}
function Oe(e, t = 6) {
	return e.limit !== void 0 && e.limitManual !== !1 || e.task === "composition" ? De(e, t) : De(e, 6);
}
// src/reading.ts
var ke = [..."аеёиоуыэюя"], B = [..."бвгджзйклмнпрстфхцчшщ"], Ae = [..."абвгдеёжзийклмнопрстуфхцчшщъыьэюя"], je = {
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
}, Me = (e) => e.normalize("NFC").toLocaleLowerCase("ru").replace(/\u0301/g, ""), V = (e) => {
	let t = g(e), n = e.mode === "reading" && t < 6 ? _[Math.min(4, t - 1)] : [1, Infinity], r = e.mode === "reading" && t <= 2;
	return {
		available: Ae,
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
}, H = (e) => e.contentKinds ?? ["words"], Ne = (e) => (e.syllablePatterns ?? (e.mode === "reading" ? Object.keys(je) : ["CV", "VC"])).filter((t) => !(e.reading?.excludeClusters && t.includes("CC"))), Pe = (e) => RegExp("[" + B.join("") + "]{2}").test(Me(e));
function Fe(e, t) {
	let n = {
		...V(t),
		min: t.reading?.min ?? 1,
		max: t.reading?.max ?? Infinity,
		excludeClusters: t.reading?.excludeClusters ?? !1,
		withoutVowelReduction: t.reading?.withoutVowelReduction ?? !1,
		withoutConsonantChanges: g(t) <= 2 && (t.reading?.withoutConsonantChanges ?? !1)
	}, r = Me(e.label), i = [...r], a = e.readingPhenomena ?? h(e.label, e.phonemes);
	return !e.materialKind && (n.withoutVowelReduction && (!a || a.vowelReduction) || n.withoutConsonantChanges && (!a || a.consonantChange)) ? !1 : /^[а-яё]+$/.test(r) && i.every((e) => n.available.includes(e)) && (e.materialKind === "letters" || n.required.every((e) => i.includes(e))) && (!n.excludeClusters || !Pe(r)) && (!!e.materialKind || i.length >= n.min && i.length <= n.max);
}
function Ie(e) {
	if (/[еяёю]/.test(e) || /[жшц][и]|[чщй][ыэ]|[гкх][ы]/.test(e)) return null;
	let t = [...e], n = t.map((e, n) => B.includes(e) && ([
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
		if (B.includes(n) && B.includes(a) && (r.includes(n) && i.includes(a) || i.includes(n) && r.replace("в", "").includes(a))) return null;
	}
	let a = {};
	return n.forEach((e, r) => {
		let i = t[r], o = r > 0 && B.includes(t[r - 1]) ? n[r - 1] : null, s = r < t.length - 1 && B.includes(t[r + 1]) ? n[r + 1] : null, c = !(B.includes(i) && s?.endsWith("'"));
		(a[e] ??= []).push({
			position: r === 0 ? "начало" : r === t.length - 1 ? "конец" : "середина",
			before: B.includes(i) ? o : null,
			after: B.includes(i) ? s : null,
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
function Le(e) {
	if (![
		"reading",
		"automation",
		"differentiation"
	].includes(e.mode) || !H(e).includes("syllables")) return [];
	let t = e.mode === "reading" ? V(e).available : Ae, n = {
		C: B.filter((e) => t.includes(e)),
		V: ke.filter((e) => t.includes(e))
	}, r = [];
	for (let t of Ne(e)) {
		let i = [""];
		for (let e of t) i = i.flatMap((t) => n[e].map((e) => t + e));
		if (e.mode === "reading" && (i = i.filter((t) => (e.reading?.required || []).every((e) => t.includes(e)))), i.length > 2400) {
			let e = Math.ceil(i.length / 2400);
			i = i.filter((t, n) => n % e === 0);
		}
		for (let n of i) {
			let i = e.mode === "reading" ? {} : Ie(n);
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
			(e.mode === "reading" || e.targetSlots?.[t] === void 0 || e.targetSlots[t].some((t) => e.sounds.includes(a.phonemes?.[t] || ""))) && (e.mode !== "reading" || Fe(a, e)) && r.push(a);
		}
	}
	return r;
}
var Re = (e) => Math.min(4, Math.max(1, Math.round(e.syllableChainLength || 1)));
function ze(e, t) {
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
function Be(e, t) {
	let n = [...t.mode === "reading" && H(t).includes("letters") ? V(t).available.map((e) => ({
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
	})) : [], ...Le(t)].concat((t.additional || []).flatMap((e) => Be([], e.learning))), r = /* @__PURE__ */ new Map();
	for (let e of n) r.set(e.label, e);
	return [...e, ...r.values()];
}
var Ve = "АЕЁИОУЫЭЮЯ", He = /* @__PURE__ */ new Set(/* @__PURE__ */ "БЛ.БР.ВЗ.ВЛ.ВН.ВР.ГЛ.ГН.ГР.ДВ.ДР.ЖД.ЗВ.ЗД.ЗЛ.ЗН.КВ.КЛ.КР.ПЛ.ПР.СВ.СЛ.СМ.СН.СП.СТ.СТВ.СТЛ.СТН.СТР.ТВ.ТР.ФЛ.ФР.ХВ.ХЛ.ХР.ЧТ.ШЛ.ШН.СКВ.СКЛ.СКР.СПЛ.СПР.ВСТ.ВСТР".split("."));
function Ue(e, t, n) {
	let r = t + 1, i = e.slice(r, n);
	if (i.length === 0) return n;
	let a = i.lastIndexOf("Ъ");
	if (a !== -1) return r + a + 1;
	let o = i.lastIndexOf("Ь");
	if (o !== -1) return o === i.length - 1 ? r : r + o + 1;
	let s = i.lastIndexOf("Й");
	if (s !== -1) return r + s + 1;
	if (i.length === 1) return r;
	for (let e = 0; e < i.length - 1; e++) if (He.has(i.slice(e).join(""))) return r + e;
	return n - 1;
}
function We(e) {
	let t = [...e], n = t.flatMap((e, t) => e === "́" ? [] : [{
		char: e.toLocaleUpperCase("ru"),
		index: t
	}]), r = n.map((e) => e.char), i = r.flatMap((e, t) => Ve.includes(e) ? [t] : []);
	if (i.length < 2) return e;
	let a = new Set(i.slice(0, -1).map((e, t) => n[Ue(r, e, i[t + 1])].index));
	return t.map((e, t) => (a.has(t) ? "-" : "") + e).join("");
}
// src/learning.ts
var U = {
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
}, Ge = {
	materialDifficulty: 6,
	mode: "any",
	sounds: [],
	rules: {},
	preferShared: !1,
	excludedSounds: []
}, W = (e) => ({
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
}), G = (e) => !!(e.before || e.after), Ke = (e) => e.eligibility === void 0 || e.eligibility === "eligible";
function qe(e, t, n) {
	if (!G(e)) return !1;
	let r = n.clusterDirections || ["before", "after"], i = (e.before && r.includes("before") ? [e.before + t] : []).concat(e.after && r.includes("after") ? [t + e.after] : []);
	return i.length === 0 ? !1 : n.clusters === null || i.some((e) => n.clusters.includes(e));
}
var Je = {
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
}, K = (e) => e.replace(/'/g, ""), Ye = (e) => {
	let t = Je[K(e)];
	return t ? t + (e.endsWith("'") ? "'" : "") : null;
}, Xe = (e) => "бвгдзклмнпрстфх".includes(K(e)) ? e.endsWith("'") ? K(e) : e + "'" : null, Ze = (e) => e.eligibility === "letter_sound_mismatch" && e.alignment === "aligned" && !!e.letter;
function q(e, t, n) {
	let r = [];
	for (let i of e.sounds?.[t] || []) Ke(i) ? r.push({
		sound: t,
		occurrence: i
	}) : n.allowAssimilation && i.eligibility === "before_soft_consonant" ? r.push({
		sound: t,
		occurrence: i,
		alternative: "assimilation"
	}) : n.allowLetterMismatch && Ze(i) && r.push({
		sound: t,
		occurrence: i,
		alternative: "heard"
	});
	let i = Xe(t);
	if (n.allowAssimilation && i) for (let n of e.sounds?.[i] || []) n.eligibility === "before_soft_consonant" && n.alignment === "aligned" && n.letter === K(t) && r.push({
		sound: i,
		occurrence: n,
		alternative: "assimilation"
	});
	let a = Ye(t);
	if (n.allowWrittenTarget && a) for (let n of e.sounds?.[a] || []) Ze(n) && n.letter === K(t) && r.push({
		sound: a,
		occurrence: n,
		alternative: "written"
	});
	return r;
}
var Qe = (e) => [
	"automation",
	"differentiation",
	"reading"
].includes(e.mode) && e.sounds.length > 0, $e = (e, t, n) => Math.max(e.sounds?.[t]?.length || 0, q(e, t, n).length);
function et(e, t, n) {
	return !(n.repeatPreference === "exclude" && $e(e, t, n) > 1 || n.clusterPreference === "exclude" && [...e.sounds?.[t] || [], ...q(e, t, n).map((e) => e.occurrence)].some(G));
}
function tt(e, t) {
	return t.sounds.filter((n) => $e(e, n, t.rules[n] || W(t.mode)) > 0).length;
}
function nt(e, t) {
	if (e.syllableParts?.length) return Math.max(...e.syllableParts.map((e) => nt(e, t)));
	if (!Qe(t)) return 1;
	let n = 0;
	for (let r of t.sounds) {
		let i = t.rules[r] || W(t.mode), a = q(e, r, i);
		i.repeatPreference === "prefer" && a.length > 1 && n++, i.clusterPreference === "prefer" && a.some((e) => qe(e.occurrence, e.sound, i)) && n++;
	}
	return t.sharedSoundPreference === "prefer" && tt(e, t) > 1 && n++, 1 + Math.min(3, n);
}
function J(e, t, n) {
	if (e.syllableParts?.length) return e.syllableParts.some((e) => J(e, t, n));
	let r = n.mode === "search", i = n.rules[t] || W(n.mode);
	if (r && n.searchTarget === "letter") {
		let n = e.letters?.[t] || [];
		return i.atLeastTwo && n.length < 2 ? !1 : n.some((e) => i.positions.includes(e.position || ""));
	}
	let a = e.sounds?.[t] || [], o = r ? a.map((e) => ({
		sound: t,
		occurrence: e
	})) : q(e, t, i);
	return i.repeatPreference === void 0 && i.atLeastTwo && o.length < 2 || i.repeatPreference === void 0 && i.excludeMultiple && a.length >= 2 || !r && !et(e, t, i) ? !1 : r ? o.some(({ occurrence: e }) => !(!i.positions.includes(e.position) || i.searchClusters === "only" && !G(e) || i.searchClusters === "without" && G(e) || i.searchClusters === "only" && !qe(e, t, i))) : o.some(({ sound: e, occurrence: t }) => G(t) ? (i.positions.includes("стечения") || i.positions.includes("после согласного") && !!t.before || i.positions.includes("перед согласным") && !!t.after) && qe(t, e, i) : i.positions.includes(t.position));
}
function Y(e, t) {
	return e.phonemes?.includes(t) || (e.sounds?.[t]?.length || 0) > 0 ? !0 : !t.endsWith("'") && !!e.sounds?.[t + "'"]?.some((e) => e.eligibility === "before_soft_consonant");
}
function X(e, n, r, i = !0) {
	if (e.syllableParts?.length) return [
		"reading",
		"automation",
		"differentiation"
	].includes(r.mode) && H(r).includes("syllables") && e.syllableParts.length === Re(r) && e.syllableParts.every((e) => X(e, n, r, i));
	let a = e.type === null ? n.untyped : n.types.includes(e.type), o = r.topics ?? (n.topic ? [n.topic] : []), s = r.categoryPaths === void 0 ? o.length > 0 && o.some((t) => e.topic === t && (!r.subtopics?.[t]?.length || r.subtopics[t].includes(e.subcategory || ""))) : t(e.categories, r.categoryPaths, r.categoryPathsExact), c = ([
		"reading",
		"automation",
		"differentiation"
	].includes(r.mode) ? H(r).includes(e.materialKind || "words") && (e.materialKind !== "syllables" || Ne(r).includes(e.syllablePattern)) : !e.materialKind) && (r.mode === "reading" ? Fe(e, r) && (!!e.materialKind || a) && (!!e.materialKind || !r.sounds.length || r.sounds.some((t) => J(e, t, r))) : r.mode === "any" ? !0 : r.mode === "lexical" ? s : r.mode === "structure" ? a : (e.materialKind === "syllables" || a) && r.sounds.some((t) => J(e, t, r))), l = (r.exclusionsEdited === !1 ? [] : r.excludedSounds || []).filter((e) => !r.sounds.includes(e)), u = (r.mode === "reading" && !r.sounds.length || !l.length || !!e.phonemes && !l.some((t) => Y(e, t))) && (!Qe(r) || r.sounds.every((t) => et(e, t, r.rules[t] || W(r.mode))) && (r.sharedSoundPreference !== "exclude" || tt(e, r) < 2)), d = c && (!n.noOpposition || r.mode !== "automation" || r.sounds[0] !== "р" || !te(e)), p = (e) => e === "automation" || e === "differentiation", m = (e) => r.mode === "lexical" && p(e.mode) || p(r.mode) && e.mode === "lexical", h = (e) => ({
		...e,
		materialDifficulty: r.materialDifficulty ?? e.materialDifficulty,
		selectionMode: r.selectionMode ?? e.selectionMode
	}), g = r.additional || [], _ = g.filter((e) => !m(e.learning)), v = g.filter((e) => m(e.learning)), y = d && (!i || f(e, {
		...r,
		topics: o
	})), b = _.some((t) => X(e, t.filters, h(t.learning), i)), x = !v.length || v.some((t) => X(e, t.filters, h(t.learning), i));
	return u && (y || b) && x && !(r.exclusions || []).some((t) => X(e, t.filters, t.learning, !1));
}
function Z(e, n, r, i = !0) {
	let a = !i || r.selectionMode === "approved", o = a ? {
		...r,
		selectionMode: "approved"
	} : r;
	if (r.mode === "math") return Ee(r.math, a ? 6 : g(r)).map((e) => ee(e, o)).filter(w);
	if (r.mode === "exercise" && r.exercise && ([
		"composition",
		"neighbors",
		"parity"
	].includes(r.exercise.task) || r.exercise.task === "comparison" && !r.exercise.quantityPictures)) return L([], {
		...r.exercise,
		limit: Oe(r.exercise, a ? 6 : g(r))
	}, a || g(r) === 6 ? void 0 : g(r), [], o).filter(w);
	let s = new Map(e.filter((e) => e.aliasOf).map((e) => [e.id, e.aliasOf])), c = r.selectionMode === "approved" ? new Set((r.approvedWordIds || []).map((e) => s.get(e) ?? e)) : null, l = (e) => ee(e, o), u = (e) => S(e) && (!c || c.has(e.formOf ?? e.id)) && (a || C(e)), d = r.mode === "lexical" ? r.additional?.filter((e) => e.learning.mode === "lexical") : void 0, f = (e) => !r.categoryPaths?.length || t(e.categories, r.categoryPaths, r.categoryPathsExact) || d?.some(({ learning: n }) => t(e.categories, n.categoryPaths ?? [], n.categoryPathsExact)) === !0;
	if (r.mode === "exercise") return r.exercise ? L(e.filter((e) => u(e) && f(e)).map(l).filter(w), {
		...r.exercise,
		limit: Oe(r.exercise, a ? 6 : g(r))
	}, a || g(r) === 6 ? void 0 : g(r), e, o).filter(w) : [];
	let p = [
		"reading",
		"automation",
		"differentiation",
		"structure",
		"search"
	], m = p.includes(r.mode) || r.additional?.some((e) => p.includes(e.learning.mode)), h = new Map(e.filter((e) => !e.aliasOf).map((e) => [e.id, e])), _ = e.filter((e) => e.aliasOf && e.formRole && h.has(e.aliasOf)).flatMap((e) => {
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
	}), v = Be([...e, ..._], r), y = Re(r), b = (y > 1 && [
		"reading",
		"automation",
		"differentiation"
	].includes(r.mode) && H(r).includes("syllables") ? [...v.filter((e) => e.materialKind !== "syllables"), ...ze(v.filter((e) => e.materialKind === "syllables" && f(e) && X(e, n, r, !1)), y)] : v).filter((e) => u(e) && f(e) && X(e, n, r, !1)).map(l).filter(w).map((e) => r.mode === "lexical" || r.additional?.some((e) => e.learning.mode === "lexical") ? {
		...e,
		weight: ne(e, !0)
	} : e).filter((e) => a || C(e)), x = /* @__PURE__ */ new Map();
	for (let e of b) {
		let t = e.formOf ?? e.id, n = x.get(t);
		(!n || !n.variants?.length && e.variants?.length || !!n.variants?.length == !!e.variants?.length && e.weight > n.weight) && x.set(t, e);
	}
	return [...x.values()].map((e) => {
		let t = nt(e, r);
		return t > 1 ? {
			...e,
			selectionPriority: t
		} : e;
	});
}
var rt = {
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
}, it = [
	...U.Свистящие,
	...U.Шипящие,
	...U.Соноры
], at = {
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
function ot(e) {
	let t = [...rt[e] || [], ...at[e] || []];
	return U.Шипящие.includes(e) && t.push(...U.Свистящие), [...new Set(t)].filter((t) => t !== e);
}
function st(e) {
	let t = ot(e);
	return U.Свистящие.includes(e) && t.push("р", "р'", "л"), (U["Ранний онтогенез"].includes(e) || U.Гласные.includes(e)) && t.push(...it), [...new Set(t)].filter((t) => t !== e);
}
function ct(e, t, n) {
	let r = n ? e.mode === "automation" ? [t] : [.../* @__PURE__ */ new Set([...e.sounds, t])] : e.sounds.filter((e) => e !== t), i = e.exclusionsEdited === !0 || e.exclusionsEdited === void 0 && !!e.excludedSounds?.length, a = (i ? e.excludedSounds || [] : [...new Set(r.flatMap(st))]).filter((e) => !r.includes(e));
	return {
		...e,
		sounds: r,
		excludedSounds: a,
		exclusionsEdited: i
	};
}
function lt(e) {
	let t = [...new Set(e.sounds)], n = {
		...e,
		sounds: t,
		rules: Object.fromEntries(Object.entries(e.rules).filter(([e]) => t.includes(e))),
		excludedSounds: (e.excludedSounds || []).filter((e) => !t.includes(e))
	};
	return t.length === 1 ? ct({
		...n,
		mode: "automation"
	}, t[0], !0) : {
		...n,
		mode: t.length > 1 ? "differentiation" : "automation"
	};
}
// src/library-loader.ts
function ut(e) {
	if (!Array.isArray(e)) throw Error("Библиотека должна быть массивом.");
	let t = /* @__PURE__ */ new Set();
	for (let n of e) {
		if (!n || typeof n.id != "string" || !n.id || t.has(n.id) || typeof n.label != "string" || !Number.isFinite(n.weight) || !Array.isArray(n.opposition)) throw Error("Некорректная запись библиотеки.");
		t.add(n.id);
	}
	return e;
}
async function dt(e, t) {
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
async function ft(e, t) {
	return ut(await dt(e, t));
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
function pt(e, t) {
	return (t.exclusionsEdited === !1 ? [] : t.excludedSounds || []).filter((e) => !t.sounds.includes(e)).some((t) => Y(e, t)) ? !1 : t.mode === "lexical" ? !(e.categories || []).some((e) => (t.categoryPaths?.length ? t.categoryPaths : t.topics || []).some((t) => e === t || e.startsWith(t + "/") || t.startsWith(e + "/"))) : ![
		"automation",
		"search",
		"differentiation"
	].includes(t.mode) || !t.sounds.some((n) => t.searchTarget === "letter" ? !!e.letters?.[n]?.length : Y(e, n));
}
var mt = (e, t) => {
	let n = 0;
	for (; n < e.length && n < t.length && e[n] === t[n];) n++;
	return n;
};
function ht(e, t) {
	if (t.mode === "lexical") {
		let n = t.categoryPaths?.length ? t.categoryPaths : t.topics || [], r = n.filter((e) => !n.some((t) => t !== e && e.startsWith(t + "/"))), i = 3;
		for (let t of r) for (let n of e.categories || []) {
			let e = t.split("/"), r = n.split("/"), a = mt(e, r), o = a >= 2 && a === e.length - 1 && a < r.length ? 0 : a >= 2 ? 1 : a === 1 ? 2 : 3;
			i = Math.min(i, o);
		}
		return i;
	}
	return [
		"automation",
		"search",
		"differentiation"
	].includes(t.mode) && t.searchTarget !== "letter" ? [...new Set(Object.values(U).filter((e) => e.some((e) => t.sounds.includes(e))).flat().filter((e) => !t.sounds.includes(e)))].some((t) => Y(e, t)) ? 0 : t.sounds.flatMap(ot).some((t) => Y(e, t)) ? 1 : 2 : 2;
}
// src/conveyor.ts
function gt(e, t) {
	return [
		"automation",
		"differentiation",
		"search"
	].includes(t.mode) ? t.searchTarget === "letter" ? !t.sounds.some((t) => !!e.letters?.[t]?.length) : !t.sounds.some((t) => Y(e, t)) : !0;
}
// src/workshop-material-worker.ts
var $ = globalThis, _t, vt = (e) => _t ??= ft(e).catch((e) => {
	throw _t = void 0, e;
}), yt = (e) => e?.split("/").pop();
function bt(e) {
	let t = e.exercise?.prompt, n = e.exercise?.response, r = t?.kind === "text" ? t.text : t?.kind === "image" ? t.label : e.label, i = t?.kind === "image" ? t.src : t ? void 0 : e.variants?.[0]?.src;
	return {
		id: e.id,
		word: r,
		syllables: We(r),
		image: yt(i),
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
			let e = await vt(t.url), n = t.presets[0];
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
					...W(r.mode),
					...e ? { positions: [e] } : {}
				}, i = r.mode === "differentiation" && r.sounds.length > 1 ? [t.sounds, ...r.sounds.slice(1).filter((e) => e !== t.sounds)] : [t.sounds];
				r = lt({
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
			let a = t.groupRules?.length ? [...new Map(t.groupRules.flatMap((n) => Z(e, n.filters || Q, {
				...n.learning,
				materialDifficulty: t.level,
				additional: [...n.learning.additional || [], ...i(t.additional)],
				exclusions: [...n.learning.exclusions || [], ...i(t.exclusions)]
			})).map((e) => [e.id, e])).values()] : Z(e, n.filters || Q, r), o = r.mode !== "math" && r.mode !== "exercise" && !r.contentKinds?.includes("letters"), s = a.filter((e) => {
				if (!o) return !0;
				let n = e.label.length, r = e.syllableCount ?? (e.label.match(/[аеёиоуыэюя]/gi) || []).length;
				return n >= t.min && n <= t.max && r >= t.syllMin && r <= t.syllMax;
			}), c = re(t.presentation === "pictures" && r.mode !== "math" && r.mode !== "exercise" ? s.filter((e) => e.variants?.length) : s).sort((e, t) => (e.selectionProfile?.band ?? 6) - (t.selectionProfile?.band ?? 6) || t.weight - e.weight);
			if (t.singleGroup && t.groupRules?.length === 1) {
				let n = t.groupRules[0], r = {
					...n.learning,
					materialDifficulty: t.level,
					additional: [...n.learning.additional || [], ...i(t.additional)],
					exclusions: [...n.learning.exclusions || [], ...i(t.exclusions)]
				}, a = n.filters || Q, o = new Set(Z(e, a, r, !1).map((e) => e.id)), s = new Set((r.exclusions || []).flatMap((t) => Z(e, t.filters, t.learning, !1).map((e) => e.id))), l = Z(e, a, {
					...Ge,
					materialDifficulty: t.level,
					contentKinds: r.contentKinds,
					additional: i(t.additional),
					exclusions: i(t.exclusions)
				}), u = new Set(c.map((e) => e.label.toLocaleLowerCase("ru"))), d = re(l.filter((e) => !o.has(e.id) && !s.has(e.id) && !u.has(e.label.toLocaleLowerCase("ru")) && gt(e, r) && pt(e, r) && (r.mode !== "lexical" || !!e.categories?.length) && (![
					"automation",
					"differentiation",
					"search"
				].includes(r.mode) || r.searchTarget === "letter" || !!e.phonemes) && (r.mode !== "structure" || e.type != null) && (t.presentation !== "pictures" || !!e.variants?.length) && e.label.length >= t.min && e.label.length <= t.max && (e.syllableCount ?? (e.label.match(/[аеёиоуыэюя]/gi) || []).length) >= t.syllMin && (e.syllableCount ?? (e.label.match(/[аеёиоуыэюя]/gi) || []).length) <= t.syllMax).map((e) => T(e, r)).filter((e) => !!e)).sort((e, t) => ht(e, r) - ht(t, r) || t.weight - e.weight);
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
					...bt(c[e]),
					matchesGroup: !0
				}), e < d.length && f.push({
					...bt(d[e]),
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
				rows: c.map(bt)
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
