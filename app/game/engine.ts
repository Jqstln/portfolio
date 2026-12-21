// The room: a small top-down game drawn on a 320x192 canvas.
import { ACHIEVEMENTS, LINES, PROJECTS } from "./content";
import {
	BODY,
	CAT_PEEK,
	CAT_SLEEP,
	CAT_WALK,
	CP,
	HEART,
	LEGS,
	oval,
	PP,
	pixText,
	R,
	SIL,
	spr,
	ZZ,
} from "./pixels";
import { H, paintRoom, W } from "./room-art";
import {
	ach,
	addPet,
	allStars,
	beep,
	choosing,
	closeDialog,
	closeGuestbook,
	closeStickers,
	advance as dialogNext,
	loadGuestbook,
	OK,
	purr,
	room,
	say,
	showAchievements,
	tone,
	typeStep,
	ui,
} from "./store";

type Rect = { x: number; y: number; w: number; h: number };
type Pt = [number, number];
interface Thing {
	label: string;
	r?: Rect;
	stand?: Pt;
	cat?: boolean;
	/** only there some of the time (the fox, once it fell) */
	when?: () => boolean;
	act: () => void;
}
interface Part {
	k: "h" | "z" | "n";
	x: number;
	y: number;
	vx: number;
	vy: number;
	life: number;
	s?: string;
}
export interface RoomEls {
	root: HTMLElement;
	canvas: HTMLCanvasElement;
	prompt: HTMLButtonElement;
	doorLab: HTMLElement;
}

const SOLIDS: Rect[] = [
	{ x: 0, y: 0, w: W, h: 55 },
	{ x: 0, y: 0, w: 13, h: H },
	{ x: 307, y: 0, w: 13, h: H },
	{ x: 0, y: 180, w: W, h: 12 },
	{ x: 50, y: 50, w: 155, h: 13 },
	{ x: 112, y: 67, w: 16, h: 7 },
	{ x: 13, y: 62, w: 8, h: 36 },
	{ x: 13, y: 106, w: 94, h: 74 },
	{ x: 221, y: 168, w: 82, h: 14 },
	{ x: 207, y: 52, w: 12, h: 6 },
	{ x: 239, y: 115, w: 13, h: 5 },
];
const SPOT: Record<string, Pt> = {
	bed: [72, 140],
	chair: [120, 74],
	rug: [168, 128],
	desk: [117, 47],
	bowl: [233, 120],
};
const APPROACH: Record<string, Pt> = {
	bed: [114, 140],
	chair: [120, 82],
	rug: [168, 128],
	desk: [117, 66],
	bowl: [233, 120],
};
/** where lucky can sleep: the approach spot is a jump away from it */
const PERCH = ["bed", "chair", "desk"];
/** zoomies: open floor lucky races across */
const ZOOM: Pt[] = [
	[150, 70],
	[292, 92],
	[200, 166],
	[118, 160],
	[262, 112],
	[160, 100],
	[60, 86],
];
const OUTLINE = { k: "#a3abbf", g: "#a3abbf", w: "#a3abbf", e: "#a3abbf", n: "#a3abbf" };
const STICKER = ["#f0b46a", "#7fd1a8", "#8fb3ff", "#ff7f8e", "#d6dcff", "#f6d48e"];
const LEDS = [
	"236,240,255",
	"255,190,120",
	"176,120,255",
	"90,200,255",
	"255,92,128",
	null,
];
const NOSY = [
	"use pc",
	"pc tower",
	"shelf",
	"guestbook",
	"curtains",
	"bed",
	"wardrobe",
	"coat rack",
];
const KONAMI =
	"arrowup,arrowup,arrowdown,arrowdown,arrowleft,arrowright,arrowleft,arrowright,b,a";
const KEYMAP: Record<string, "u" | "d" | "l" | "r"> = {
	arrowup: "u",
	w: "u",
	arrowdown: "d",
	s: "d",
	arrowleft: "l",
	a: "l",
	arrowright: "r",
	d: "r",
};
const CODE: [number, number, string][] = [
	[0, 14, "#8fb0ff"],
	[3, 10, "#d6dcff"],
	[3, 17, "#f0b46a"],
	[6, 8, "#d6dcff"],
	[3, 12, "#8fb0ff"],
	[0, 4, "#5a6aa8"],
	[0, 18, "#8fb0ff"],
	[3, 9, "#f0b46a"],
	[6, 14, "#d6dcff"],
];

const overlaps = (x: number, y: number, hw: number, s: Rect) =>
	x - hw < s.x + s.w && x + hw > s.x && y - 3 < s.y + s.h && y + 1 > s.y;
const hit = (x: number, y: number) => SOLIDS.some((s) => overlaps(x, y, 4, s));
const catHit = (x: number, y: number) =>
	SOLIDS.some((s) => overlaps(x, y, 3, s));
const distRect = (px: number, py: number, r: Rect) =>
	Math.hypot(
		Math.max(r.x - px, 0, px - (r.x + r.w)),
		Math.max(r.y - py, 0, py - (r.y + r.h)),
	);
/* The address bar always stays plain (justinnn.dev/). Which view you are in lives in
   history.state, so back/forward still move between room and site, and in sessionStorage,
   so a refresh on the site stays on the site. Old links like /#work still open the site. */
const sectionHash = () => {
	const h = location.hash.slice(1);
	return h && h !== "room" ? h : "";
};
const startsOnSite = () => {
	if (sectionHash()) return true;
	try {
		return sessionStorage.getItem("view") === "site";
	} catch {
		return false;
	}
};
const remember = (v: "room" | "site") => {
	try {
		if (v === "site") sessionStorage.setItem("view", "site");
		else sessionStorage.removeItem("view");
	} catch {}
};
const plainUrl = () => location.pathname + location.search;
let hour = 0;
/** Justin's local time, shown in the room, on the pc and on the site. */
const clock = () => {
	let label: string;
	try {
		label = new Date().toLocaleTimeString("nl-NL", {
			hour: "2-digit",
			minute: "2-digit",
			timeZone: "Europe/Amsterdam",
		});
	} catch {
		const d = new Date();
		label = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
	}
	hour = Number(label.slice(0, 2));
	ui.clock = label;
	ui.clock12 = `${hour % 12 || 12}:${label.slice(3, 5)} ${hour < 12 ? "am" : "pm"}`;
	return label;
};

export function createRoom(el: RoomEls) {
	const { root, canvas: cv, prompt, doorLab } = el;
	const ctx = cv.getContext("2d")!;
	const art = paintRoom();
	const lc = document.createElement("canvas");
	lc.width = W;
	lc.height = H;
	const l = lc.getContext("2d")!;
	const siteEl = () => document.getElementById("site");
	clock();
	const clockTimer = window.setInterval(clock, 15000);

	const p = { x: 200, y: 112, dir: "d" as "u" | "d" | "l" | "r", walk: 0 };
	const night0 = hour >= 21 || hour < 6;
	const cat = {
		x: night0 ? SPOT.desk![0] : 72,
		y: night0 ? SPOT.desk![1] : 140,
		mode: night0 ? "desk" : "bed",
		to: "",
		tx: 0,
		ty: 0,
		f: 1,
		walk: 0,
		zt: 0,
		idle: 0,
		pets: 0,
	};
	const keys = { u: false, d: false, l: false, r: false };
	const view = { w: W, h: H, s: 1, cx: 0, cy: 0 };
	let parts: Part[] = [];
	let target: Pt | null = null;
	let pending: Thing | null = null;
	let near: Thing | null = null;
	let stuck = 0;
	let closest = Number.POSITIVE_INFINITY;
	let met = false;
	let leaving = false;
	let leaveMode: "door" | "iris" = "door";
	let leaveT = 0;
	let returning = false;
	let retT = 0;
	let doorOpen = 0;
	let iris = 1;
	let irisAt: Pt = [277, 36];
	let jumpTo: string | null = null;
	let ledI = 0;
	let curtains = false;
	let disco = 0;
	let discoBeat = 0;
	let discoStep = 0;
	let pcOn = false;
	let t = 0;
	let shownLabel = "";
	let kbuf: string[] = [];
	let tbuf = "";
	/* the minecraft fox: 0 on the shelf, up to 1 while it falls, 1 on the desk */
	let fox = 0;
	let foxFalling = false;
	let knockIn = 35 + Math.random() * 40;
	let shelfT = 0;
	let zoomIn = 50 + Math.random() * 50;
	let zoomPath: Pt[] = [];
	let bowlFull = false;
	let eatT = 0;
	let afterEat: "rug" | "follow" = "rug";
	let luckyAsked = false;
	let luckyComes = false;
	const ledSeen = new Set([0]);
	const seen = new Set<string>();
	const clearKeys = () => {
		keys.u = keys.d = keys.l = keys.r = false;
	};
	const busy = () => !!ui.dialog || ui.pc || pcOn || ui.gb || ui.stickers;

	/* ---------- lucky ---------- */
	function catRect(): Rect {
		if (cat.mode === "chair") return { x: 110, y: 40, w: 20, h: 34 };
		if (lying()) return { x: cat.x - 8, y: cat.y - 7, w: 16, h: 10 };
		return { x: cat.x - 7, y: cat.y - 9, w: 14, h: 10 };
	}
	const lying = () =>
		cat.mode === "bed" || cat.mode === "rug" || cat.mode === "desk";
	const catHead = (): Pt =>
		cat.mode === "chair"
			? [120, 40]
			: lying()
				? [cat.x, cat.y - 7]
				: [cat.x, cat.y - 10];
	function catGo(s: string) {
		if (PERCH.includes(cat.mode)) [cat.x, cat.y] = APPROACH[cat.mode]!;
		cat.mode = "walk";
		cat.to = s;
		[cat.tx, cat.ty] = APPROACH[s]!;
		cat.idle = 0;
	}
	function petLucky() {
		cat.pets++;
		addPet();
		const [hx, hy] = catHead();
		// one counter at a time, or quick pets stack up into an unreadable pile
		parts = parts.filter((q) => q.k !== "n");
		if (ui.globalPets !== null)
			parts.push({
				k: "n",
				s: ui.globalPets.toLocaleString("en-US"),
				x: hx,
				y: hy - 15,
				vx: 0,
				vy: -9,
				life: 1.9,
			});
		for (let i = 0; i < 3; i++)
			parts.push({
				k: "h",
				x: hx - 3 + Math.random() * 6,
				y: hy - 4,
				vx: (Math.random() - 0.5) * 12,
				vy: -14 - Math.random() * 8,
				life: 1.3,
			});
		cat.idle = 0;
		purr();
		if (cat.pets >= 5) ach("cat");
		if (cat.pets === 1) {
			const fact =
				ui.globalPets === null
					? []
					: [
							`fun fact: lucky has been petted ${ui.globalPets.toLocaleString("en-US")} times by visitors so far.`,
						];
			say([{ w: "lucky", t: "mrrp?" }, ...fact]);
		} else if (cat.pets === 5) {
			say([
				{ w: "lucky", t: "prrrrrrrr." },
				"ok. lucky follows you around now.",
			]);
			cat.mode = "follow";
			cat.x = Math.min(300, p.x + 12);
			cat.y = p.y;
		}
	}
	function callLucky() {
		ach("call");
		if (cat.mode === "follow") return;
		SPOT.feet = [
			Math.min(300, Math.max(20, p.x + 12)),
			Math.max(60, Math.min(176, p.y)),
		];
		APPROACH.feet = SPOT.feet;
		catGo("feet");
		window.setTimeout(() => {
			if (!busy() && ui.view === "room") say([{ w: "lucky", t: "mrrp?" }]);
		}, 1400);
	}

	/* ---------- things to look at ---------- */
	const toSite = (id: string, l: string) => ({ l, f: () => enterSite(id) });
	const sky = () =>
		hour >= 21 || hour < 6 ? 0 : hour < 8 || hour >= 18 ? 1 : 2;
	function curtainsTalk() {
		const night = sky() === 0;
		const mood = curtains
			? night
				? "curtains open. it is dark out, but the stars are nice."
				: "curtains open. so this is what daylight looks like."
			: night
				? "curtains closed, monitors on. prime coding hours."
				: "curtains closed. the sun has enough fans already.";
		say(
			[
				`it is ${clock()} here in the netherlands.`,
				mood,
				...(ui.rain ? ["and it is raining in rotterdam right now. very dutch."] : []),
				"and that radiator? in winter it belongs to lucky.",
			],
			[
				{
					l: curtains ? "close the curtains" : "open the curtains",
					f: () => {
						curtains = !curtains;
						tone("swish");
						if (curtains) ach("sun");
					},
				},
				OK,
			],
		);
	}
	const openGuestbookForm = () => {
		ui.gb = true;
		clearKeys();
		target = null;
		pending = null;
	};
	const signedAlready = () =>
		say([
			"you already signed it. one message per hour, so spam bots get bored.",
		]);
	function readGuestbook() {
		const list = (ui.mine ? [ui.mine] : []).concat(ui.guestbook || []);
		say(
			list.map((e, i) => ({
				w: "" as const,
				t: `${i + 1}/${list.length}  ${e.name} · ${e.pending ? "waiting for approval · only you can see this" : e.ago}\n"${e.message}"`,
			})),
			ui.mine ? [OK] : [{ l: "sign it", f: openGuestbookForm }, OK],
		);
	}
	async function guestbookTalk() {
		if (ui.guestbook === null) await loadGuestbook();
		const sign = ui.mine
			? { l: "signed ✓", f: signedAlready }
			: { l: "sign it", f: openGuestbookForm };
		const first = ui.guestbook?.[0];
		if (!first)
			return say(
				[
					"my guestbook. it is still empty, so you could be the very first one in it.",
				],
				[sign, OK],
			);
		say(
			[
				"my guestbook. the letterboard always shows the newest message:",
				{ w: "", t: `"${first.message}"\n— ${first.name}, ${first.ago}` },
			],
			[{ l: "read them all", f: readGuestbook }, sign, OK],
		);
	}
	function usePc() {
		if (cat.mode === "desk") {
			say(
				[
					{ w: "lucky", t: "zzz..." },
					"lucky is asleep on my keyboard. guess the pc is closed for tonight.",
				],
				[
					{ l: "pet lucky", f: petLucky },
					{
						l: "move lucky gently",
						f: () => {
							catGo("bed");
							openPc();
						},
					},
					{ l: "let lucky sleep" },
				],
			);
			return;
		}
		if (cat.mode === "chair") {
			say(
				[{ w: "lucky", t: "..." }, "lucky is in my chair. again."],
				[
					{ l: "pet lucky", f: petLucky },
					{
						l: "ask nicely",
						f: () => {
							catGo("rug");
							openPc();
						},
					},
				],
			);
			return;
		}
		openPc();
	}
	const door: Thing = {
		label: "my portfolio",
		r: { x: 263, y: 20, w: 27, h: 30 },
		stand: [277, 58],
		act: () => enterSite(),
	};
	const things: Thing[] = [
		{ label: "pet lucky", cat: true, act: petLucky },
		door,
		{
			label: "minecraft fox",
			r: { x: 149, y: 36, w: 14, h: 12 },
			stand: [156, 66],
			when: () => fox >= 1,
			act: () =>
				say(LINES.shelfFox, [
					{
						l: "put it back",
						f: () => {
							fox = 0;
							tone("click");
						},
					},
					OK,
				]),
		},
		{
			label: "mug",
			r: { x: 70, y: 36, w: 9, h: 10 },
			stand: [75, 66],
			act: () => say(sky() === 0 ? LINES.mugNight : LINES.mugDay),
		},
		{
			label: "use pc",
			r: { x: 76, y: 17, w: 87, h: 33 },
			stand: [146, 66],
			act: usePc,
		},
		{
			label: "pc tower",
			r: { x: 53, y: 20, w: 17, h: 30 },
			stand: [62, 66],
			act: () => say(LINES.tower),
		},
		{
			label: "shelf",
			r: { x: 164, y: 8, w: 41, h: 42 },
			stand: [186, 66],
			act: () => say(LINES.shelf, [toSite("story", "read my story →"), OK]),
		},
		{
			label: "guestbook",
			r: { x: 24, y: 10, w: 22, h: 40 },
			stand: [34, 58],
			act: guestbookTalk,
		},
		{
			label: "curtains",
			r: { x: 4, y: 6, w: 17, h: 92 },
			stand: [28, 84],
			act: curtainsTalk,
		},
		{
			label: "bed",
			r: { x: 13, y: 106, w: 94, h: 74 },
			stand: [113, 142],
			act: () =>
				say(LINES.bed, [
					...(cat.mode === "bed" ? [{ l: "pet lucky", f: petLucky }] : []),
					{ l: "look under it", f: () => say(LINES.underBed) },
					toSite("off", "off the clock →"),
					OK,
				]),
		},
		{
			label: "wardrobe",
			r: { x: 221, y: 130, w: 82, h: 52 },
			stand: [262, 124],
			act: () =>
				say(LINES.wardrobe, [toSite("tools", "open my toolbox →"), OK]),
		},
		{
			label: "coat rack",
			r: { x: 293, y: 22, w: 14, h: 28 },
			stand: [298, 58],
			act: () => say(LINES.coat),
		},
		{
			label: "sticker board",
			r: { x: 210, y: 11, w: 31, h: 24 },
			stand: [228, 58],
			act: () =>
				say(LINES.board, [{ l: "look at the stickers", f: showAchievements }, OK]),
		},
		{
			label: "bin",
			r: { x: 206, y: 42, w: 13, h: 16 },
			stand: [212, 64],
			act: () => {
				ach("dig");
				const gone = PROJECTS.filter((x) => x.ended).map((x) => x.name);
				say(
					[
						LINES.trash[0]!,
						...(gone.length ? [`crumpled up in here: ${gone.join(", ")}.`] : []),
						...LINES.trash.slice(1),
					],
					[toSite("work", "see what is still online →"), OK],
				);
			},
		},
		{
			label: "lucky's bowl",
			r: { x: 237, y: 111, w: 16, h: 10 },
			stand: [245, 108],
			act: () =>
				bowlFull
					? say(LINES.bowlFull)
					: say(LINES.bowl, [{ l: "fill it", f: fillBowl }, OK]),
		},
		{
			label: "light switch",
			r: { x: 244, y: 28, w: 10, h: 22 },
			stand: [249, 58],
			act: () => {
				ledI = (ledI + 1) % LEDS.length;
				ledSeen.add(ledI);
				tone("click");
				if (ledSeen.size === LEDS.length) ach("led");
			},
		},
	];
	const rectOf = (o: Thing) => (o.cat ? catRect() : o.r!);
	const present = (o: Thing) => !o.when || o.when();
	function fillBowl() {
		bowlFull = true;
		eatT = 0;
		tone("click");
		ach("food");
		afterEat = cat.mode === "follow" ? "follow" : "rug";
		catGo("bowl");
	}
	function standOf(o: Thing): Pt {
		if (!o.cat) return o.stand!;
		if (cat.mode === "bed") return [113, 142];
		if (cat.mode === "chair") return [140, 76];
		if (cat.mode === "desk") return [146, 66];
		return [Math.min(300, cat.x + 13), Math.max(60, cat.y)];
	}
	function interact(o: Thing | null = near) {
		if (!o || leaving || returning || busy()) return;
		met = true;
		const r = rectOf(o);
		const dx = r.x + r.w / 2 - p.x;
		const dy = r.y + r.h / 2 - p.y;
		p.dir =
			Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "r" : "l") : dy > 0 ? "d" : "u";
		if (NOSY.includes(o.label)) {
			seen.add(o.label);
			if (seen.size === NOSY.length) ach("nosy");
		}
		o.act();
	}

	/* ---------- the computer: zoom into the curved monitor ---------- */
	function openPc() {
		if (pcOn) return;
		pcOn = true;
		ui.zoom = true;
		met = true;
		target = null;
		pending = null;
		clearKeys();
		p.dir = "u";
		const cw = root.clientWidth;
		const ch = root.clientHeight;
		const sx = cw / cv.width;
		const sy = ch / cv.height;
		const ox = (139 - view.cx) * sx;
		const oy = (28.5 - view.cy) * sy;
		const z = Math.max(cw / (46 * sx), ch / (17 * sy)) * 1.15;
		cv.style.transformOrigin = `${ox}px ${oy}px`;
		const show = () => {
			if (!pcOn) return;
			ui.pc = true;
			tone("boot");
		};
		if (ui.rm) return show();
		cv.classList.add("zoom");
		requestAnimationFrame(() => {
			cv.style.transform = `translate(${cw / 2 - ox}px,${ch / 2 - oy}px) scale(${z})`;
		});
		window.setTimeout(show, 780);
	}
	function closePc(then?: () => void, instant?: boolean) {
		if (!pcOn) return;
		ui.pc = false;
		ui.win = null;
		const fin = () => {
			cv.classList.remove("zoom");
			cv.style.transformOrigin = "";
			pcOn = false;
			ui.zoom = false;
			resize();
			if (then) then();
			else focusRoot();
		};
		if (instant || ui.rm) {
			cv.classList.remove("zoom");
			cv.style.transform = "";
			return fin();
		}
		window.setTimeout(() => {
			cv.style.transform = "";
			window.setTimeout(fin, 800);
		}, 220);
	}

	/* ---------- room <-> site ---------- */
	function enterSite(id?: string, instant?: boolean) {
		if (ui.view !== "room" || leaving) return;
		if (!id && !instant && cat.mode === "follow" && !luckyAsked && !ui.dialog) {
			luckyAsked = true;
			clearKeys();
			target = null;
			pending = null;
			say(
				[{ w: "lucky", t: "mrrp?" }, "lucky wants to come along."],
				[
					{
						l: "take lucky",
						f: () => {
							luckyComes = true;
							ach("ride");
							enterSite();
						},
					},
					{
						l: "not this time",
						f: () => {
							catGo("rug");
							enterSite();
						},
					},
				],
			);
			return;
		}
		if (ui.dialog) closeDialog();
		target = null;
		pending = null;
		clearKeys();
		met = true;
		jumpTo = id || null;
		if (instant || ui.rm) return showSite();
		leaving = true;
		leaveT = 0;
		if (id) {
			leaveMode = "iris";
			irisAt = [p.x, p.y - 8];
		} else {
			leaveMode = "door";
			irisAt = [277, 36];
			p.dir = "u";
			tone("door");
		}
	}
	function showSite(initial = false) {
		leaving = false;
		returning = false;
		doorOpen = 0;
		iris = 1;
		ui.luckyOut = luckyComes && cat.mode === "follow";
		ui.view = "site";
		document.body.classList.remove("in-room");
		const s = siteEl();
		if (s) s.inert = false;
		remember("site");
		const id = jumpTo || sectionHash();
		jumpTo = null;
		// a fresh visit replaces its own entry; walking through the door adds one, so "back" returns to the room
		if (initial || location.hash)
			history.replaceState(
				{ v: "site", pushed: history.state?.pushed },
				"",
				plainUrl(),
			);
		else if (history.state?.v !== "site") {
			history.replaceState({ v: "room" }, "", plainUrl());
			history.pushState({ v: "site", pushed: true }, "", plainUrl());
		}
		let focusEl = document.getElementById("hi1");
		const sec = id ? document.getElementById(id) : null;
		if (sec) {
			sec.scrollIntoView();
			sec.setAttribute("tabindex", "-1");
			focusEl = sec;
		} else if (!initial) window.scrollTo(0, 0);
		if (initial) return;
		if (s && !ui.rm) {
			s.classList.remove("fadein");
			void s.offsetWidth;
			s.classList.add("fadein");
		}
		focusEl?.focus({ preventScroll: true });
	}
	function showRoom(anim = true, fromHistory = false) {
		ui.view = "room";
		ui.luckyOut = false;
		remember("room");
		if (!fromHistory) {
			// undo our own "walked through the door" entry, so back/forward stay sensible
			if (history.state?.pushed) history.back();
			else history.replaceState({ v: "room" }, "", plainUrl());
		}
		document.body.classList.add("in-room");
		const s = siteEl();
		if (s) s.inert = true;
		clearKeys();
		target = null;
		pending = null;
		if (anim) {
			p.x = 277;
			p.dir = "d";
			irisAt = [277, 36];
			if (ui.rm) {
				p.y = 62;
				doorOpen = 0;
				iris = 1;
			} else {
				p.y = 52;
				returning = true;
				retT = 0;
				doorOpen = 1;
				iris = 0;
			}
			if (cat.mode === "follow") [cat.x, cat.y] = [262, 70];
		}
		resize();
		run();
		focusRoot();
	}
	const focusRoot = () => {
		if (ui.view === "room") root.focus({ preventScroll: true });
	};
	let keep: unknown = null;
	const onPop = (e: PopStateEvent) => {
		if (location.hash) return; // a typed #section: onHash deals with it
		const v = e.state?.v;
		if (!v) return; // not one of ours
		keep = e.state; // Nuxt's router is about to overwrite it, see afterNav
		if (v === "site") {
			if (ui.view === "room") enterSite(undefined, true);
		} else if (ui.view === "site") showRoom(true, true);
	};
	/** Nuxt's own router rewrites the history entry after back/forward and puts any #hash
	    back in the address bar. Called after it is done: restore our state, keep the url plain. */
	function afterNav() {
		if (keep) history.replaceState(keep, "", plainUrl());
		else if (location.hash)
			history.replaceState({ v: ui.view }, "", plainUrl());
		keep = null;
	}
	const onHash = () => {
		const id = sectionHash();
		if (!id) {
			if (location.hash) history.replaceState(history.state, "", plainUrl());
			return;
		}
		if (ui.view === "room") enterSite(id, true);
		else {
			document.getElementById(id)?.scrollIntoView();
			history.replaceState({ v: "site" }, "", plainUrl());
		}
	};

	/* ---------- input ---------- */
	function secret(k: string) {
		kbuf.push(k);
		if (kbuf.length > 10) kbuf.shift();
		if (kbuf.join() === KONAMI) {
			kbuf = [];
			disco = 12;
			ach("disco");
		}
		if (k.length === 1) {
			tbuf = (tbuf + k).slice(-5);
			if (tbuf === "lucky") {
				tbuf = "";
				callLucky();
			}
		}
	}
	function onKeyDown(e: KeyboardEvent) {
		if (ui.view !== "room" || leaving || returning) return;
		const k = e.key.toLowerCase();
		const el = e.target as HTMLElement | null;
		if (ui.gb) {
			if (k === "escape") {
				e.preventDefault();
				closeGuestbook();
			}
			return;
		}
		if (ui.stickers) {
			if (k === "escape") {
				e.preventDefault();
				closeStickers();
			}
			return;
		}
		if (!el?.closest?.("input,textarea")) secret(k);
		if (pcOn) {
			if (k === "escape") {
				e.preventDefault();
				if (ui.win) ui.win = null;
				else closePc();
			}
			return;
		}
		if (ui.dialog) {
			if (k === "escape") {
				e.preventDefault();
				return closeDialog();
			}
			if (choosing()) {
				const bs = Array.from(
					root.querySelectorAll<HTMLButtonElement>(".tb .ch button"),
				);
				const i = bs.indexOf(document.activeElement as HTMLButtonElement);
				if (["arrowleft", "arrowup", "a", "w"].includes(k)) {
					e.preventDefault();
					bs[(i - 1 + bs.length) % bs.length]?.focus();
				} else if (["arrowright", "arrowdown", "d", "s"].includes(k)) {
					e.preventDefault();
					bs[(i + 1) % bs.length]?.focus();
				} else if (k === "e" && !e.repeat) {
					e.preventDefault();
					(bs[i] || bs[0])?.click();
				}
				return;
			}
			if (k === "e" || k === "enter" || k === " ") {
				e.preventDefault();
				if (!e.repeat) dialogNext();
			}
			return;
		}
		const onControl = !!el?.closest?.("button,a");
		const dir = KEYMAP[k];
		if (dir) {
			e.preventDefault();
			keys[dir] = true;
			met = true;
		} else if (
			!e.repeat &&
			(k === "e" || ((k === "enter" || k === " ") && !onControl))
		) {
			e.preventDefault();
			interact();
		}
	}
	const onKeyUp = (e: KeyboardEvent) => {
		const dir = KEYMAP[e.key.toLowerCase()];
		if (dir) keys[dir] = false;
	};
	function onPointer(e: PointerEvent) {
		if (leaving || returning || pcOn || ui.gb || ui.stickers) return;
		if (ui.dialog) return dialogNext();
		met = true;
		const r = cv.getBoundingClientRect();
		const gx = ((e.clientX - r.left) / r.width) * cv.width + view.cx;
		const gy = ((e.clientY - r.top) / r.height) * cv.height + view.cy;
		const o = things.find((o) => {
			if (!present(o)) return false;
			const q = rectOf(o);
			return gx >= q.x && gx <= q.x + q.w && gy >= q.y && gy <= q.y + q.h;
		});
		if (o) {
			if (distRect(p.x, p.y - 2, rectOf(o)) <= 15) {
				target = null;
				interact(o);
			} else walkTo([...standOf(o)], o);
		} else
			walkTo(
				[Math.min(302, Math.max(18, gx)), Math.min(178, Math.max(58, gy))],
				null,
			);
	}
	const onPrompt = () => interact();

	/* ---------- size + camera ---------- */
	function resize() {
		const cw = root.clientWidth || innerWidth;
		const ch = root.clientHeight || innerHeight;
		view.s = cw >= ch ? Math.min(cw / W, ch / H) : Math.min(cw / 150, ch / H);
		view.w = cw / view.s;
		view.h = ch / view.s;
		cv.width = Math.ceil(view.w);
		cv.height = Math.ceil(view.h);
		ctx.imageSmoothingEnabled = false;
	}
	const ro = new ResizeObserver(() => {
		if (!pcOn) resize();
	});
	ro.observe(root);
	function camera() {
		if (pcOn) return;
		view.cx = Math.round(
			view.w >= W
				? (W - view.w) / 2
				: Math.min(W - view.w, Math.max(0, p.x - view.w / 2)),
		);
		view.cy = Math.round(
			view.h >= H
				? (H - view.h) * (view.h > H * 1.15 ? 0.3 : 0.5)
				: Math.min(H - view.h, Math.max(0, p.y - 8 - view.h / 2)),
		);
	}

	/* ---------- update ---------- */
	function step(dt: number) {
		let dx = (keys.r ? 1 : 0) - (keys.l ? 1 : 0);
		let dy = (keys.d ? 1 : 0) - (keys.u ? 1 : 0);
		let len = Math.hypot(dx, dy);
		let sp = 62 * dt;
		if (len) {
			target = null;
			pending = null;
			dx /= len;
			dy /= len;
		} else if (target) {
			const ex = target[0] - p.x;
			const ey = target[1] - p.y;
			const d = Math.hypot(ex, ey);
			if (d < 1) {
				target = null;
				if (pending) {
					const o = pending;
					pending = null;
					interact(o);
				}
			} else {
				dx = ex / d;
				dy = ey / d;
				sp = Math.min(sp, d);
				len = 1;
			}
		}
		if (!len) {
			p.walk = 0;
			return;
		}
		const ox = p.x;
		const oy = p.y;
		if (!hit(p.x + dx * sp, p.y)) p.x += dx * sp;
		if (!hit(p.x, p.y + dy * sp)) p.y += dy * sp;
		if (target) {
			// walking somewhere and bumped into something: slide along it, around its nearest corner
			if (p.x === ox && Math.abs(dx) > 0.05) {
				const b = SOLIDS.find((q) =>
					overlaps(ox + Math.sign(dx) * sp, oy, 4, q),
				);
				if (b)
					p.y = around(
						oy,
						b.y - 1,
						b.y + b.h + 3,
						target[1],
						sp,
						(y) => !hit(p.x, y),
					);
			} else if (p.y === oy && Math.abs(dy) > 0.05) {
				const b = SOLIDS.find((q) =>
					overlaps(ox, oy + Math.sign(dy) * sp, 4, q),
				);
				if (b)
					p.x = around(
						ox,
						b.x - 4,
						b.x + b.w + 4,
						target[0],
						sp,
						(x) => !hit(x, p.y),
					);
			}
		}
		const mx = p.x - ox;
		const my = p.y - oy;
		const moved = mx !== 0 || my !== 0;
		const fx = moved ? mx : dx;
		const fy = moved ? my : dy;
		p.dir =
			Math.abs(fx) > Math.abs(fy) ? (fx > 0 ? "r" : "l") : fy > 0 ? "d" : "u";
		p.walk += dt;
		if (keys.u && p.y < 59 && p.x > 268 && p.x < 287) return enterSite();
		if (target) {
			// no closer for a while (stuck, or going back and forth): stop, and use the thing if it is in reach
			const d = Math.hypot(target[0] - p.x, target[1] - p.y);
			if (d < closest - 0.5) {
				closest = d;
				stuck = 0;
			} else stuck += dt;
			if (stuck > 0.4) {
				const o = pending;
				target = null;
				pending = null;
				if (o && distRect(p.x, p.y - 2, rectOf(o)) <= 22) interact(o);
			}
		}
	}
	/** Moves `v` one step towards whichever way around an obstacle (`lo` or `hi`) is shorter and free. */
	function around(
		v: number,
		lo: number,
		hi: number,
		goal: number,
		sp: number,
		free: (v: number) => boolean,
	) {
		const cost = (w: number) => Math.abs(w - v) + Math.abs(w - goal);
		for (const w of cost(lo) <= cost(hi) ? [lo, hi] : [hi, lo]) {
			const next = v + Math.sign(w - v) * Math.min(sp, Math.abs(w - v));
			if (next !== v && free(next)) return next;
		}
		return v;
	}
	function walkTo(pt: Pt, o: Thing | null) {
		target = pt;
		pending = o;
		closest = Number.POSITIVE_INFINITY;
		stuck = 0;
	}
	function cutscene(dt: number) {
		if (leaving) {
			leaveT += dt;
			if (leaveMode === "iris") {
				iris = Math.max(0, 1 - leaveT / 0.55);
				if (leaveT > 0.7) showSite();
				return;
			}
			doorOpen = Math.min(1, leaveT / 0.15);
			if (leaveT > 0.12) {
				p.x += (277 - p.x) * Math.min(1, dt * 10);
				p.y -= 30 * dt;
				p.walk += dt;
			}
			iris = leaveT < 0.45 ? 1 : Math.max(0, 1 - (leaveT - 0.45) / 0.5);
			if (leaveT > 1) showSite();
		} else if (returning) {
			retT += dt;
			iris = Math.min(1, retT / 0.55);
			if (retT < 0.45) {
				p.y += 24 * dt;
				p.walk += dt;
			} else p.walk = 0;
			doorOpen = retT < 0.45 ? 1 : Math.max(0, 1 - (retT - 0.45) / 0.15);
			if (retT > 0.65) {
				returning = false;
				doorOpen = 0;
				iris = 1;
			}
		}
	}
	function updateCat(dt: number) {
		if (cat.mode === "follow") {
			const bx = p.dir === "r" ? -14 : p.dir === "l" ? 14 : 9;
			const by = p.dir === "u" ? 10 : p.dir === "d" ? -6 : 2;
			const dx = p.x + bx - cat.x;
			const dy = Math.max(60, p.y + by) - cat.y;
			const d = Math.hypot(dx, dy);
			if (d > 6) {
				const sp = Math.min(d, (d > 40 ? 80 : 50) * dt);
				if (!catHit(cat.x + (dx / d) * sp, cat.y)) cat.x += (dx / d) * sp;
				if (!catHit(cat.x, cat.y + (dy / d) * sp)) cat.y += (dy / d) * sp;
				if (Math.abs(dx) > 0.5) cat.f = dx > 0 ? 1 : -1;
				cat.walk += dt;
			} else cat.walk = 0;
			return;
		}
		if (cat.mode === "zoom") {
			const goal = zoomPath[0];
			if (!goal) {
				cat.mode = "rug";
				[cat.x, cat.y] = SPOT.rug!;
				cat.walk = 0;
				cat.idle = 0;
				return;
			}
			const dx = goal[0] - cat.x;
			const dy = goal[1] - cat.y;
			const d = Math.hypot(dx, dy);
			if (d < 2) zoomPath.shift();
			else {
				const sp = Math.min(d, 150 * dt);
				cat.x += (dx / d) * sp;
				cat.y += (dy / d) * sp;
				if (Math.abs(dx) > 0.5) cat.f = dx > 0 ? 1 : -1;
				cat.walk += dt * 2;
			}
			return;
		}
		if (cat.mode === "shelf") {
			shelfT += dt;
			if (shelfT > 0.6 && fox === 0 && !foxFalling) {
				foxFalling = true;
				tone("click");
			}
			if (shelfT > 2) {
				cat.mode = "chair";
				[cat.x, cat.y] = SPOT.chair!;
				cat.idle = 0;
			}
			return;
		}
		if (cat.mode === "bowl") {
			eatT += dt;
			cat.f = 1;
			cat.walk = bowlFull ? 0.07 + (Math.floor(eatT * 3) % 2) * 0.07 : 0;
			if (eatT > 5) {
				bowlFull = false;
				eatT = 0;
				cat.walk = 0;
				if (afterEat === "follow") cat.mode = "follow";
				else catGo("rug");
			}
			return;
		}
		if (cat.mode === "walk") {
			const dx = cat.tx - cat.x;
			const dy = cat.ty - cat.y;
			const d = Math.hypot(dx, dy);
			if (d < 1.5) {
				[cat.x, cat.y] = SPOT[cat.to]!;
				cat.mode = cat.to;
				cat.walk = 0;
				return;
			}
			const sp = Math.min(d, 38 * dt);
			cat.x += (dx / d) * sp;
			cat.y += (dy / d) * sp;
			if (Math.abs(dx) > 0.5) cat.f = dx > 0 ? 1 : -1;
			cat.walk += dt;
			return;
		}
		if (!ui.rm && lying()) {
			cat.zt += dt;
			if (cat.zt > 1.5) {
				cat.zt = 0;
				parts.push({
					k: "z",
					x: cat.x - 2,
					y: cat.y - 12,
					vx: 4,
					vy: -7,
					life: 2.2,
				});
			}
		}
		cat.idle += dt;
		catEvents(dt);
		if (!PERCH.concat("rug").includes(cat.mode)) return;
		if (
			cat.mode !== "desk" &&
			cat.idle > 26 &&
			!busy() &&
			Math.hypot(p.x - cat.x, p.y - cat.y) > 60
		) {
			const options = ["bed", "chair", "rug"].filter((s) => s !== cat.mode);
			catGo(options[Math.floor(Math.random() * options.length)]!);
		}
	}
	/** now and then lucky does something by itself */
	function catEvents(dt: number) {
		if (busy() || ui.view !== "room" || leaving || returning) return;
		if (cat.mode === "chair" && fox === 0 && !foxFalling) {
			knockIn -= dt;
			if (knockIn <= 0) {
				knockIn = 60 + Math.random() * 60;
				cat.mode = "shelf";
				// right of the curved monitor, so lucky is not hidden behind it
				[cat.x, cat.y] = [167, 24];
				cat.f = -1;
				cat.walk = 0;
				shelfT = 0;
			}
		}
		if (!ui.rm && (cat.mode === "bed" || cat.mode === "rug")) {
			zoomIn -= dt;
			if (zoomIn <= 0) {
				zoomIn = 150 + Math.random() * 150;
				if (cat.mode === "bed") [cat.x, cat.y] = APPROACH.bed!;
				zoomPath = [...ZOOM]
					.sort(() => Math.random() - 0.5)
					.slice(0, 4)
					.concat([SPOT.rug!]);
				cat.mode = "zoom";
				say([
					{ w: "lucky", t: "!!!" },
					"lucky has the zoomies. nobody knows why. not even lucky.",
				]);
			}
		}
	}
	function tickFox(dt: number) {
		if (!foxFalling) return;
		fox = ui.rm ? 1 : Math.min(1, fox + dt / 0.4);
		if (fox < 1) return;
		foxFalling = false;
		if (!busy() && ui.view === "room")
			say([{ w: "lucky", t: "*tik*" }, "there goes the minecraft fox. again."]);
	}
	function tickFx(dt: number) {
		for (const q of parts) {
			q.x += q.vx * dt;
			q.y += q.vy * dt;
			q.life -= dt;
		}
		parts = parts.filter((q) => q.life > 0);
		if (disco > 0) {
			disco -= dt;
			discoBeat += dt;
			if (discoBeat > 0.22) {
				discoBeat = 0;
				beepDisco();
			}
		}
	}
	const beepDisco = () =>
		beep(
			[523, 659, 784, 1047, 784, 659][discoStep++ % 6]!,
			0.12,
			"square",
			0.018,
		);

	/* ---------- draw ---------- */
	function rainbow(x: number) {
		const h = ((((x * 120) % 360) + 360) % 360) / 60;
		const q = 1 - Math.abs((h % 2) - 1);
		const m = [
			[1, q, 0],
			[q, 1, 0],
			[0, 1, q],
			[0, q, 1],
			[q, 0, 1],
			[1, 0, q],
		][Math.floor(h) % 6]!;
		return m.map((v) => Math.round(70 + v * 185)).join(",");
	}
	function hole(x: number, y: number, r: number, a: number) {
		const g = l.createRadialGradient(x, y, 0, x, y, r);
		g.addColorStop(0, `rgba(0,0,0,${a})`);
		g.addColorStop(1, "rgba(0,0,0,0)");
		l.fillStyle = g;
		l.fillRect(x - r, y - r, r * 2, r * 2);
	}
	function tint(x: number, y: number, r: number, rgb: string, a: number) {
		const g = ctx.createRadialGradient(x, y, 0, x, y, r);
		g.addColorStop(0, `rgba(${rgb},${a})`);
		g.addColorStop(1, `rgba(${rgb},0)`);
		ctx.fillStyle = g;
		ctx.fillRect(x - r, y - r, r * 2, r * 2);
	}
	const ring = (x: number, y: number, col: string) => {
		R(ctx, x - 1, y - 2, 3, 1, col);
		R(ctx, x - 1, y + 2, 3, 1, col);
		R(ctx, x - 2, y - 1, 1, 3, col);
		R(ctx, x + 2, y - 1, 1, 3, col);
	};
	function drawPlayer(sil: boolean) {
		if (!sil) oval(ctx, p.x, p.y, 5, 2, "rgba(0,0,0,.35)");
		const side = p.dir === "l" || p.dir === "r";
		const fr = p.walk ? 1 + (Math.floor(p.walk * 8) % 2) : 0;
		spr(
			ctx,
			BODY[side ? "s" : (p.dir as "u" | "d")].concat(
				LEGS[side ? "s" : "f"][fr]!,
			),
			sil ? SIL : PP,
			Math.round(p.x) - 6,
			Math.round(p.y) - 16,
			p.dir === "l",
		);
	}
	/** lucky's crown, once every star is found */
	function crown(x: number, y: number) {
		if (!allStars()) return;
		R(ctx, x, y + 1, 5, 2, "#f2c94c");
		R(ctx, x, y, 1, 1, "#f2c94c");
		R(ctx, x + 2, y - 1, 1, 2, "#f2c94c");
		R(ctx, x + 4, y, 1, 1, "#f2c94c");
		R(ctx, x + 2, y + 1, 1, 1, "#e05a5a");
	}
	function drawCat() {
		const x = Math.round(cat.x);
		const y = Math.round(cat.y);
		if (lying()) {
			oval(ctx, x, y, 7, 1, "rgba(0,0,0,.3)");
			// a black cat on a black keyboard: a faint outline keeps lucky visible
			if (cat.mode === "desk")
				for (const [ox, oy] of [
					[-1, 0],
					[1, 0],
					[0, -1],
				] as const)
					spr(ctx, CAT_SLEEP, OUTLINE, x - 7 + ox, y - 6 + oy);
			spr(ctx, CAT_SLEEP, CP, x - 7, y - 6);
			return crown(x - 6, y - 9);
		}
		if (cat.mode !== "shelf") oval(ctx, x, y, 5, 1, "rgba(0,0,0,.35)");
		spr(
			ctx,
			CAT_WALK[cat.walk ? Math.floor(cat.walk * 8) % 2 : 0]!,
			CP,
			x - 6,
			y - 7,
			cat.f < 0,
		);
		crown(cat.f < 0 ? x - 7 : x + 2, y - 10);
	}
	function drawFox() {
		// falls with gravity from the shelf onto the desk
		const dy = Math.round(24 * fox * fox);
		R(ctx, 151, 18 + dy, 7, 6, "#e07a35");
		R(ctx, 156, 15 + dy, 5, 5, "#e07a35");
		R(ctx, 156, 18 + dy, 2, 2, "#f2ede4");
		R(ctx, 159, 16 + dy, 1, 1, "#141419");
		R(ctx, 156, 14 + dy, 1, 1, "#c4612a");
		R(ctx, 160, 14 + dy, 1, 1, "#c4612a");
		R(ctx, 152, 22 + dy, 5, 2, "#f2ede4");
	}
	function drawDesk() {
		/* the mug: coffee by day, an energy drink at night */
		if (sky() === 0) {
			R(ctx, 73, 39, 3, 6, "#2a8c5a");
			R(ctx, 73, 39, 3, 1, "#c9d1d6");
			R(ctx, 74, 41, 1, 2, "#9ee6b8");
		} else {
			R(ctx, 72, 40, 4, 5, "#e8e2d6");
			R(ctx, 76, 41, 1, 2, "#e8e2d6");
			R(ctx, 72, 40, 4, 1, "#5a3a22");
			if (!ui.rm) {
				ctx.globalAlpha = 0.45;
				for (const i of [0, 1])
					R(ctx, 72 + i * 2, Math.round(38 - ((t * 5 + i * 2.5) % 5)), 1, 1, "#ffffff");
				ctx.globalAlpha = 1;
			}
		}
		/* a sticker on the board for every star */
		for (const [i, [k]] of ACHIEVEMENTS.entries()) {
			if (!ui.got.includes(k)) continue;
			const x = 213 + (i % 4) * 7;
			const y = 14 + Math.floor(i / 4) * 6;
			R(ctx, x, y, 5, 4, STICKER[i % STICKER.length]!);
			R(ctx, x, y + 3, 5, 1, "rgba(0,0,0,.18)");
		}
		drawFox();
	}
	function drawBin() {
		oval(ctx, 212, 58, 6, 1, "rgba(0,0,0,.3)");
		R(ctx, 207, 46, 11, 1, "#6e7290");
		R(ctx, 208, 47, 9, 11, "#5b5f7a");
		R(ctx, 208, 47, 1, 11, "#6e7290");
		R(ctx, 216, 47, 1, 11, "#44475c");
		for (let y = 49; y < 57; y += 3) R(ctx, 210, y, 5, 1, "#4c4f66");
		R(ctx, 209, 44, 3, 2, "#efe6d6");
		R(ctx, 212, 43, 3, 3, "#d9cfbd");
		R(ctx, 214, 45, 2, 1, "#efe6d6");
	}
	function drawBowl() {
		oval(ctx, 245, 120, 6, 1, "rgba(0,0,0,.3)");
		R(ctx, 240, 116, 11, 4, "#c0533a");
		R(ctx, 241, 116, 9, 1, "#6b3a1e");
		R(ctx, 240, 119, 11, 1, "#8a3a26");
		if (bowlFull) {
			R(ctx, 241, 115, 2, 1, "#b07a3a");
			R(ctx, 244, 115, 3, 1, "#9a6a30");
			R(ctx, 248, 115, 2, 1, "#b07a3a");
			R(ctx, 242, 116, 7, 1, "#a06a30");
		}
	}
	function drawWindow() {
		const s = sky();
		const g = ctx.createLinearGradient(0, 26, 0, 104);
		const wet = ui.rain && s > 0;
		g.addColorStop(0, wet ? "#7d8796" : ["#0a0f2c", "#f0a070", "#78bff0"][s]!);
		g.addColorStop(1, wet ? "#aab3bf" : ["#1c2858", "#6a5aa0", "#c4e6ff"][s]!);
		ctx.fillStyle = g;
		ctx.fillRect(5, 26, 8, 78);
		if (ui.rain) {
			ctx.globalAlpha = 0.75;
			for (let i = 0; i < 14; i++)
				R(
					ctx,
					5 + ((i * 5) % 8),
					26 + Math.floor((i * 23 + (ui.rm ? 0 : t * 70)) % 76),
					1,
					2,
					"#c8d8ff",
				);
			ctx.globalAlpha = 1;
		}
		if (s === 0) {
			for (const [x, y] of [
				[6, 32],
				[10, 44],
				[7, 58],
				[11, 76],
				[8, 92],
			] as const)
				R(ctx, x, y, 1, 1, "#ffffff");
			R(ctx, 9, 36, 2, 2, "#f3ead0");
		} else if (s === 2 && !ui.rain) {
			R(ctx, 6, 50, 5, 2, "#ffffff");
			R(ctx, 7, 49, 3, 1, "#ffffff");
			R(ctx, 8, 84, 4, 1, "#ffffff");
		}
		for (const y of [25, 64, 104]) R(ctx, 4, y, 9, 1, "#e6e4dd");
		for (let y = 16; y < 25; y++)
			R(ctx, 4, y, 9, 1, y % 2 ? "#2c3a34" : "#1f2b26");
		for (let y = 105; y < 114; y++)
			R(ctx, 4, y, 9, 1, y % 2 ? "#2c3a34" : "#1f2b26");
	}
	function draw() {
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.globalCompositeOperation = "source-over";
		R(ctx, 0, 0, cv.width, cv.height, "#07080c");
		ctx.setTransform(1, 0, 0, 1, -view.cx, -view.cy);
		ctx.drawImage(art.room, 0, 0);
		for (let i = 0; i < 12; i++) {
			const h = ui.rm ? 225 : 220 + Math.sin(t * 2 + i * 0.5) * 40;
			R(ctx, 105 + i * 2, 43, 1, 1, `hsl(${h},90%,66%)`);
			R(ctx, 106 + i * 2, 44, 1, 1, `hsl(${h + 20},90%,60%)`);
		}
		R(ctx, 137, 44, 1, 1, "#5a7dff");
		drawDesk();
		const actors: { y: number; f: () => void }[] = [
			{
				y: 74,
				f: () => {
					if (cat.mode === "chair") {
						spr(ctx, CAT_PEEK, CP, 116, 40);
						crown(118, 37);
					}
					ctx.drawImage(art.chair, 110, 46);
				},
			},
			{ y: 58, f: drawBin },
			{ y: 120, f: drawBowl },
			{ y: 182, f: () => ctx.drawImage(art.wardrobe, 221, 130) },
			{ y: p.y, f: () => drawPlayer(false) },
		];
		if (cat.mode !== "chair") actors.push({ y: cat.y, f: drawCat });
		for (const a of actors.sort((a, b) => a.y - b.y)) a.f();

		/* light */
		const led = disco > 0 ? rainbow(t) : LEDS[ledI];
		const fl = ui.rm
			? 1
			: 0.95 + Math.sin(t * 7) * 0.03 - (Math.sin(t * 23.7) > 0.985 ? 0.1 : 0);
		const s = sky();
		l.globalCompositeOperation = "source-over";
		l.clearRect(0, 0, W, H);
		l.fillStyle = "rgba(8,10,24,0.64)";
		l.fillRect(0, 0, W, H);
		l.globalCompositeOperation = "destination-out";
		hole(160, 118, 175, 0.2);
		if (curtains)
			hole(12, 66, s === 2 ? 110 : 70, s === 2 ? 0.7 : s === 1 ? 0.45 : 0.3);
		if (led) {
			for (let x = 18; x <= 302; x += 28) hole(x, 9, 34, 0.5);
			for (let y = 26; y <= 174; y += 28) {
				hole(6, y, 24, 0.3);
				hole(314, y, 24, 0.3);
			}
		}
		hole(126, 30, 74, 0.85 * fl);
		hole(138, 64, 46, 0.3 * fl);
		hole(61, 32, 26, 0.5);
		hole(277, 49, 16, 0.3);
		hole(277, 38, 20 + 40 * doorOpen, 0.3 + 0.5 * doorOpen);
		hole(p.x, p.y - 8, 26, 0.28);
		ctx.drawImage(lc, 0, 0);
		ctx.globalCompositeOperation = "screen";
		if (led) for (let x = 20; x <= 300; x += 40) tint(x, 10, 42, led, 0.13);
		if (curtains)
			tint(
				16,
				66,
				s === 2 ? 110 : 70,
				s === 2 ? "255,244,214" : s === 1 ? "255,170,120" : "130,160,255",
				s === 2 ? 0.28 : 0.16,
			);
		tint(126, 32, 84, "70,110,255", 0.26 * fl);
		tint(61, 32, 30, "255,60,100", 0.25);
		tint(277, 46, 22 + 40 * doorOpen, "246,212,142", 0.15 + 0.3 * doorOpen);
		ctx.globalCompositeOperation = "source-over";

		/* things that glow on their own */
		if (led) {
			const c = `rgb(${led})`;
			ctx.globalAlpha = 0.28;
			R(ctx, 13, 7, 294, 1, c);
			R(ctx, 259, 8, 1, 37, c);
			ctx.globalAlpha = 0.12;
			R(ctx, 13, 8, 294, 2, c);
			ctx.globalAlpha = 0.4;
			R(ctx, 4, 6, 1, 174, c);
			R(ctx, 315, 6, 1, 174, c);
			ctx.globalAlpha = 1;
			R(ctx, 13, 6, 294, 1, c);
			R(ctx, 258, 7, 1, 38, c);
			ctx.globalAlpha = 0.75;
			for (let x = 14; x < 307; x += 3) R(ctx, x, 6, 1, 1, "#ffffff");
			for (let y = 8; y < 45; y += 3) R(ctx, 258, y, 1, 1, "#ffffff");
			ctx.globalAlpha = 1;
		}
		if (curtains) drawWindow();
		if (!ui.mine && (ui.rm || Math.floor(t * 1.5) % 2))
			R(ctx, 41, 12, 2, 2, "#f0b46a");
		/* left monitor: a game */
		R(ctx, 77, 21, 34, 16, "#5aa7e8");
		R(ctx, 77, 31, 34, 6, "#4fae55");
		oval(ctx, 85, 31, 7, 2, "#62c066");
		R(ctx, 100, 25, 7, 6, "#8a7aa0");
		R(ctx, 101, 23, 5, 2, "#a493b8");
		R(ctx, 92, 28, 2, 3, "#f0d27a");
		R(ctx, 92, 27, 2, 1, "#e86b5a");
		R(ctx, 78, 22, 6, 1, "#ffffff");
		R(ctx, 104, 22, 6, 4, "rgba(10,20,40,.5)");
		/* right monitor: code */
		R(ctx, 116, 21, 46, 16, "#14205a");
		R(ctx, 116, 21, 6, 16, "#0f1846");
		R(ctx, 151, 21, 11, 16, "#18266a");
		const off = ui.rm ? 0 : Math.floor(t / 0.7);
		let lastEnd = 0;
		for (let i = 0; i < 7; i++) {
			const q = CODE[(i + off) % CODE.length]!;
			const w = Math.min(q[1], 26 - q[0]);
			R(ctx, 124 + q[0], 22 + i * 2, w, 1, q[2]);
			lastEnd = 124 + q[0] + w;
		}
		if (ui.rm || Math.floor(t * 2) % 2)
			R(ctx, Math.min(149, lastEnd + 1), 34, 1, 1, "#ffffff");
		for (let i = 0; i < 6; i++)
			R(ctx, 153, 23 + i * 2, 4 + ((i * 3) % 5), 1, "#8fa6e8");
		for (let i = 0; i < 4; i++) R(ctx, 117, 23 + i * 3, 3, 1, "#4a5aa0");
		/* pc fans */
		for (const y of [26, 33, 40])
			ring(61, y, disco > 0 ? `rgb(${rainbow(t * 2 + y / 10)})` : "#ff4a6a");
		R(ctx, 54, 22, 1, 21, "#8a5cff");
		/* the light under the door: the site is out there */
		ctx.globalAlpha = 0.85;
		R(ctx, 266, 49, 22, 1, "#f6d48e");
		ctx.globalAlpha = 1;
		if (doorOpen > 0) {
			ctx.globalAlpha = doorOpen;
			R(ctx, 265, 22, 23, 28, "#f6d48e");
			R(ctx, 270, 22, 13, 28, "#fbe6b8");
			ctx.globalAlpha = 1;
			if (p.y < 62) drawPlayer(true);
		}
		for (const q of parts) {
			ctx.globalAlpha = Math.min(1, q.life);
			if (q.k === "n" && q.s) {
				const w = q.s.length * 4 + 5;
				const x = Math.round(q.x - w / 2);
				const y = Math.round(q.y);
				R(ctx, x - 2, y - 2, w + 3, 9, "rgba(24,12,16,.75)");
				spr(ctx, HEART, { x: "#ff7f8e" }, x, y);
				pixText(ctx, q.s, x + 6, y, "#fff1f3");
			} else
				spr(
					ctx,
					q.k === "z" ? ZZ : HEART,
					{ x: q.k === "z" ? "#d9d2f0" : "#ff7f8e" },
					Math.round(q.x),
					Math.round(q.y),
				);
		}
		ctx.globalAlpha = 1;
		if (iris < 1) {
			ctx.setTransform(1, 0, 0, 1, 0, 0);
			ctx.fillStyle = "#07080c";
			ctx.beginPath();
			ctx.rect(0, 0, cv.width, cv.height);
			ctx.arc(
				irisAt[0] - view.cx,
				irisAt[1] - view.cy,
				Math.max(0.01, Math.hypot(cv.width, cv.height) * iris),
				0,
				Math.PI * 2,
			);
			ctx.fill("evenodd");
		}
	}

	/* ---------- prompt + door label ---------- */
	const pct = (x: number, y: number) =>
		[
			((x - view.cx) / cv.width) * 100,
			((y - view.cy) / cv.height) * 100,
		] as const;
	function labels() {
		near = null;
		if (!busy() && !target && !leaving && !returning) {
			let best = 15;
			for (const o of things) {
				if (!present(o)) continue;
				const d = distRect(p.x, p.y - 2, rectOf(o));
				if (d < best) {
					best = d;
					near = o;
				}
			}
		}
		const lab = near ? near.label : "";
		if (lab !== shownLabel) {
			shownLabel = lab;
			prompt.hidden = !lab;
			prompt.textContent = "";
			if (lab) {
				if (!ui.touch) {
					const k = document.createElement("kbd");
					k.textContent = near === door ? "↑" : "e";
					prompt.append(k);
				}
				prompt.append(lab);
			}
		}
		if (lab) {
			const [x, y] = pct(p.x, p.y - 23);
			prompt.style.left = `${x}%`;
			prompt.style.top = `${y}%`;
		}
		const [dx, dy] = pct(277, 54);
		const showDoor =
			near !== door && !busy() && !leaving && !returning && dx > 4 && dx < 96;
		if (doorLab.hidden === showDoor) doorLab.hidden = !showDoor;
		if (showDoor) {
			doorLab.style.left = `${dx}%`;
			doorLab.style.top = `${dy}%`;
		}
	}

	/* ---------- loop ---------- */
	let last = 0;
	let looping = false;
	let raf = 0;
	function frame(ts: number) {
		if (ui.view !== "room") {
			looping = false;
			last = 0;
			return;
		}
		const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0;
		last = ts;
		t += dt;
		if (leaving || returning) cutscene(dt);
		else if (!busy()) step(dt);
		if (ui.dialog) typeStep(dt);
		updateCat(dt);
		tickFox(dt);
		tickFx(dt);
		camera();
		draw();
		labels();
		raf = requestAnimationFrame(frame);
	}
	function run() {
		if (looping) return;
		looping = true;
		raf = requestAnimationFrame(frame);
	}

	/* ---------- start ---------- */
	room.enterSite = (id, instant) => enterSite(id, instant);
	room.showRoom = () => showRoom(true);
	room.closePc = closePc;
	room.focus = focusRoot;
	document.addEventListener("keydown", onKeyDown);
	document.addEventListener("keyup", onKeyUp);
	window.addEventListener("blur", clearKeys);
	window.addEventListener("hashchange", onHash);
	window.addEventListener("popstate", onPop);
	cv.addEventListener("pointerdown", onPointer);
	prompt.addEventListener("click", onPrompt);
	resize();
	if (hour < 5) window.setTimeout(() => ach("owl"), 3500);
	if (!startsOnSite()) {
		history.replaceState({ v: "room" }, "", plainUrl());
		ui.view = "room";
		document.body.classList.add("in-room");
		const s = siteEl();
		if (s) s.inert = true;
		run();
		focusRoot();
		window.setTimeout(() => {
			if (!met && ui.view === "room" && !busy())
				say([
					"oh hey, you found my room.",
					ui.touch ? LINES.introTouch : LINES.introKeys,
					"my actual portfolio is through that door. no rush though.",
				]);
		}, 700);
	} else showSite(true);

	return {
		afterNav,
		destroy() {
			cancelAnimationFrame(raf);
			window.clearInterval(clockTimer);
			ro.disconnect();
			document.removeEventListener("keydown", onKeyDown);
			document.removeEventListener("keyup", onKeyUp);
			window.removeEventListener("blur", clearKeys);
			window.removeEventListener("hashchange", onHash);
			window.removeEventListener("popstate", onPop);
			cv.removeEventListener("pointerdown", onPointer);
			prompt.removeEventListener("click", onPrompt);
		},
	};
}
