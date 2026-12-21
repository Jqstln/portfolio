// Shared state between the canvas engine and the Vue overlays (text box, pc, guestbook, hud).
import { reactive } from "vue";
import { ACHIEVEMENTS, MOCK_GUESTBOOK } from "./content";

export interface Page {
	w: "" | "justin" | "lucky";
	t: string;
}
export interface Choice {
	l: string;
	f?: () => void;
}
export interface Entry {
	name: string;
	message: string;
	ago: string;
	pending?: boolean;
}
interface Dialog {
	id: number;
	pages: Page[];
	i: number;
	n: number;
	acc: number;
	text: string;
	done: boolean;
	choices: Choice[];
}

export const ui = reactive({
	view: "room" as "room" | "site",
	dialog: null as Dialog | null,
	/** the camera is zooming into (or sitting at) the monitor */
	zoom: false,
	/** the pixel desktop is showing */
	pc: false,
	/** which window is open on the desktop */
	win: null as string | null,
	gb: false,
	clock: "--:--",
	/** the same time as 8:20 am, for the site */
	clock12: "--:--",
	got: [] as string[],
	toast: "",
	toastOn: false,
	sound: false,
	globalPets: null as number | null,
	/** degrees celsius around rotterdam, for the hello line on the site */
	temp: null as number | null,
	/** it rains around rotterdam right now: the window in the room shows it */
	rain: false,
	/** the sticker sheet (all achievements) is open */
	stickers: false,
	/** lucky walked through the door with you and sits at the bottom of the site */
	luckyOut: false,
	guestbook: null as Entry[] | null,
	mine: null as Entry | null,
	rm: false,
	touch: false,
});

/** Filled in by the engine once it runs, so Vue components can drive the room. */
export const room = {
	enterSite: (_id?: string, _instant?: boolean) => {},
	showRoom: () => {},
	closePc: (_then?: () => void, _instant?: boolean) => {},
	focus: () => {},
};

/* ---------- the text box ---------- */
let dialogId = 0;
export function say(pages: (string | Page)[], choices: Choice[] = []) {
	ui.dialog = {
		id: ++dialogId,
		pages: pages.map((p) =>
			typeof p === "string" ? { w: "justin", t: p } : p,
		),
		i: 0,
		n: 0,
		acc: 0,
		text: "",
		done: false,
		choices,
	};
	if (ui.rm) finishPage();
}
export const OK: Choice = { l: "ok" };

function finishPage() {
	const d = ui.dialog;
	if (!d) return;
	d.text = d.pages[d.i]!.t;
	d.n = d.text.length;
	d.done = true;
}
export const lastPage = () =>
	!!ui.dialog && ui.dialog.i === ui.dialog.pages.length - 1;
export const choosing = () =>
	!!ui.dialog && ui.dialog.done && lastPage() && ui.dialog.choices.length > 0;

export function advance() {
	const d = ui.dialog;
	if (!d) return;
	if (!d.done) return finishPage();
	if (choosing()) return;
	if (!lastPage()) {
		d.i++;
		d.n = 0;
		d.acc = 0;
		d.text = "";
		d.done = false;
		if (ui.rm) finishPage();
	} else closeDialog();
}
export function choose(c: Choice) {
	closeDialog();
	c.f?.();
}
export function closeDialog() {
	ui.dialog = null;
	room.focus();
}
export function closeGuestbook() {
	ui.gb = false;
	room.focus();
}
export function typeStep(dt: number) {
	const d = ui.dialog;
	if (!d || d.done) return;
	const page = d.pages[d.i]!;
	const s = page.t;
	d.acc += dt * 50;
	let n = d.n;
	while (d.acc >= 1 && n < s.length) {
		d.acc -= 1;
		n++;
		const c = s[n - 1]!;
		if (".!?".includes(c) && s[n] !== "." && s[n] !== ")") d.acc -= 7;
		else if (c === ",") d.acc -= 3;
		blip(page.w, c);
	}
	if (n !== d.n) {
		d.n = n;
		d.text = s.slice(0, n);
	}
	if (n >= s.length) d.done = true;
}

/* ---------- sound (off until the visitor turns it on) ---------- */
let ac: AudioContext | null = null;
let blipN = 0;
function audio() {
	if (!ac) {
		const A =
			window.AudioContext ||
			(window as unknown as { webkitAudioContext?: typeof AudioContext })
				.webkitAudioContext;
		if (!A) return null;
		ac = new A();
	}
	if (ac.state === "suspended") ac.resume();
	return ac;
}
export function beep(
	f: number,
	d: number,
	type: OscillatorType = "square",
	vol = 0.03,
	f2 = 0,
	at = 0,
) {
	if (!ui.sound) return;
	const a = audio();
	if (!a) return;
	const t0 = a.currentTime + at;
	const o = a.createOscillator();
	const g = a.createGain();
	o.type = type;
	o.frequency.setValueAtTime(f, t0);
	if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + d);
	g.gain.setValueAtTime(vol, t0);
	g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
	o.connect(g);
	g.connect(a.destination);
	o.start(t0);
	o.stop(t0 + d + 0.02);
}
function blip(who: string, ch: string) {
	if (!ui.sound || !/[a-z0-9]/i.test(ch) || blipN++ % 2) return;
	beep(
		who === "lucky"
			? 880 + Math.random() * 140
			: who
				? 290 + Math.random() * 40
				: 520,
		0.04,
		"square",
		0.016,
	);
}
export function purr() {
	if (ui.sound)
		for (let i = 0; i < 10; i++)
			beep(46 + Math.random() * 8, 0.09, "sawtooth", 0.05, 38, i * 0.085);
}
export function tone(k: "door" | "boot" | "ach" | "click" | "swish") {
	if (k === "door") {
		beep(523, 0.18, "triangle", 0.05);
		beep(784, 0.3, "triangle", 0.05, 0, 0.1);
	} else if (k === "boot") {
		for (const [i, f] of [392, 523, 659, 784].entries())
			beep(f, 0.16, "triangle", 0.04, 0, i * 0.07);
	} else if (k === "ach") {
		beep(988, 0.1, "square", 0.025);
		beep(1319, 0.24, "square", 0.025, 0, 0.09);
	} else if (k === "click") beep(1700, 0.025, "square", 0.04);
	else beep(900, 0.28, "triangle", 0.025, 260);
}
export function toggleSound() {
	ui.sound = !ui.sound;
	if (ui.sound) tone("click");
	room.focus();
}

/* ---------- achievements ---------- */
const queue: string[] = [];
let toastTimer = 0;
export function ach(k: string) {
	if (ui.got.includes(k)) return;
	ui.got.push(k);
	const a = ACHIEVEMENTS.find((x) => x[0] === k);
	if (a) queue.push(a[1]);
	if (!toastTimer) nextToast();
}
function nextToast() {
	const n = queue.shift();
	if (!n) {
		toastTimer = 0;
		return;
	}
	ui.toast = n;
	ui.toastOn = true;
	tone("ach");
	toastTimer = window.setTimeout(() => {
		ui.toastOn = false;
		toastTimer = window.setTimeout(nextToast, 450);
	}, 2600);
}
/** every star found: lucky wears a crown from then on */
export const allStars = () => ui.got.length >= ACHIEVEMENTS.length;
export function showAchievements() {
	ui.stickers = true;
}
export function closeStickers() {
	ui.stickers = false;
	room.focus();
}

/* ---------- user text: no control characters, no invisible bidi tricks ---------- */
const bad = (c: number) =>
	(c < 32 && c !== 10) ||
	(c >= 0x7f && c <= 0x9f) ||
	(c >= 0x200b && c <= 0x200f) ||
	(c >= 0x202a && c <= 0x202e) ||
	(c >= 0x2066 && c <= 0x2069) ||
	c === 0xfeff;
/** Keeps line breaks (at most one empty line in a row). */
export const cleanText = (s: string) =>
	Array.from(s.replace(/\r\n?/g, "\n"), (ch) =>
		bad(ch.codePointAt(0)!) ? " " : ch,
	)
		.join("")
		.replace(/[^\S\n]+/g, " ")
		.replace(/ ?\n ?/g, "\n")
		.replace(/\n{3,}/g, "\n\n")
		.trim();
/** One line, single spaces. */
export const cleanLine = (s: string) => cleanText(s).replace(/\s+/g, " ");
/** Same rule as the php side: links are what spam bots come for. */
export const hasLink = (s: string) =>
	/(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|nl|net|org|io|dev|be|de|uk|eu|xyz|ru|cn|ly|me|app|co|gg|info|biz|site|top|shop|online|link|click)\b)/i.test(
		s,
	);

/* ---------- the php api ---------- */
export class ApiError extends Error {
	status: number;
	constructor(message: string, status: number) {
		super(message);
		this.status = status;
	}
}
export async function api<T>(path: string, body?: unknown): Promise<T> {
	const res = await fetch(
		`/api/${path}`,
		body === undefined
			? { headers: { Accept: "application/json" } }
			: {
					method: "POST",
					headers: {
						"Content-Type": "application/json",
						Accept: "application/json",
					},
					body: JSON.stringify(body),
				},
	);
	if (!(res.headers.get("content-type") || "").includes("application/json"))
		throw new ApiError("offline", 0);
	const data = await res.json();
	if (!res.ok)
		throw new ApiError(data?.error || "something went wrong.", res.status);
	return data as T;
}
/* the temperature for the hello line: once per visit, the php side keeps it for 10 minutes */
let tempAsked = false;
export async function loadTemp() {
	if (tempAsked) return;
	tempAsked = true;
	try {
		const w = await api<{ temp: number | null; rain?: boolean }>("weather.php");
		ui.temp = w.temp;
		ui.rain = !!w.rain;
	} catch {
		ui.temp = import.meta.dev ? 8 : null;
		ui.rain = import.meta.dev;
	}
}
/* lucky's global pet counter: batched, so one visitor makes a few requests at most */
let pending = 0;
let flushTimer = 0;
export async function loadPets() {
	try {
		ui.globalPets = (await api<{ total: number }>("pets.php")).total;
	} catch {
		ui.globalPets = import.meta.dev ? 1284 : null;
	}
}
export function addPet() {
	if (ui.globalPets === null) return;
	ui.globalPets++;
	pending++;
	if (!flushTimer) flushTimer = window.setTimeout(flushPets, 2500);
}
async function flushPets() {
	flushTimer = 0;
	const n = Math.min(pending, 10);
	pending = 0;
	if (!n) return;
	try {
		const r = await api<{ total: number }>("pets.php", { n });
		if (ui.globalPets !== null)
			ui.globalPets = Math.max(ui.globalPets, r.total);
	} catch {
		/* the counter is a nice-to-have; never bother the visitor about it */
	}
}

/* the guestbook: only approved entries come back from the api */
export function ago(iso: string) {
	const s = (Date.now() - new Date(iso).getTime()) / 1000;
	if (!Number.isFinite(s)) return "";
	if (s < 3600) return "just now";
	if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
	const d = Math.floor(s / 86400);
	if (d === 1) return "yesterday";
	if (d < 7) return `${d} days ago`;
	if (d < 14) return "last week";
	if (d < 60) return `${Math.floor(d / 7)} weeks ago`;
	return `${Math.floor(d / 30)} months ago`;
}
export async function loadGuestbook() {
	try {
		const r = await api<{
			entries: { name: string; message: string; created_at: string }[];
		}>("guestbook.php");
		ui.guestbook = r.entries.map((e) => ({
			name: e.name,
			message: e.message,
			ago: ago(e.created_at),
		}));
	} catch {
		ui.guestbook = import.meta.dev ? MOCK_GUESTBOOK.map((e) => ({ ...e })) : [];
	}
}
