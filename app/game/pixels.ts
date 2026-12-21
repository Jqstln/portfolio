// Tiny pixel-art toolkit: rectangles, ovals and sprites drawn from character maps.

export type Ctx = CanvasRenderingContext2D;
export type Pal = Record<string, string>;

export const R = (
	c: Ctx,
	x: number,
	y: number,
	w: number,
	h: number,
	col: string,
) => {
	c.fillStyle = col;
	c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};

export const oval = (
	c: Ctx,
	cx: number,
	cy: number,
	rx: number,
	ry: number,
	col: string,
) => {
	c.fillStyle = col;
	for (let dy = -ry; dy <= ry; dy++) {
		const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy / ry) ** 2)));
		c.fillRect(Math.round(cx - w), Math.round(cy + dy), w * 2, 1);
	}
};

export const spr = (
	c: Ctx,
	rows: string[],
	pal: Pal,
	x: number,
	y: number,
	flip = false,
) => {
	for (let r = 0; r < rows.length; r++) {
		const row = rows[r]!;
		for (let i = 0; i < row.length; i++) {
			const ch = row[flip ? row.length - 1 - i : i]!;
			if (ch !== ".") {
				c.fillStyle = pal[ch] || pal.x || "#f0f";
				c.fillRect(x + i, y + r, 1, 1);
			}
		}
	}
};

/** Seeded random, so the room looks the same on every visit. */
export function rng(seed = 11) {
	let s = seed;
	return () => {
		s = (s * 16807) % 2147483647;
		return s / 2147483647;
	};
}

/* ---------- justin ---------- */
export const PP: Pal = {
	h: "#2b1c14",
	s: "#f0c59c",
	e: "#1d1410",
	o: "#4fb8c8",
	O: "#3a8d9c",
	p: "#3b4160",
	b: "#1c1b22",
};
export const SIL: Pal = { x: "#1e140d" };
export const BODY: Record<"d" | "u" | "s", string[]> = {
	d: [
		"...hhhhhh...",
		"..hhhhhhhh..",
		"..hhhhhhhh..",
		"..hssssssh..",
		"..sesssses..",
		"..ssssssss..",
		"...ssssss...",
		"..OooooooO..",
		".oooooooooo.",
		".oooooooooo.",
		".oooooooooo.",
		".soooooooos.",
		"..pppppppp..",
	],
	u: [
		"...hhhhhh...",
		"..hhhhhhhh..",
		"..hhhhhhhh..",
		"..hhhhhhhh..",
		"..hhhhhhhh..",
		"..shhhhhhs..",
		"...ssssss...",
		"..OOOOOOOO..",
		".oooooooooo.",
		".oooooooooo.",
		".oooooooooo.",
		".soooooooos.",
		"..pppppppp..",
	],
	s: [
		"...hhhhhh...",
		"..hhhhhhhh..",
		"..hhhhhhhhh.",
		"..hhhsssss..",
		"..hhsssses..",
		"..hhssssss..",
		"...hsssss...",
		"...OooooO...",
		"...oooooo...",
		"...oooooo...",
		"...ooosoo...",
		"...oooooo...",
		"...pppppp...",
	],
};
export const LEGS: Record<"f" | "s", string[][]> = {
	f: [
		["..ppp..ppp..", "..ppp..ppp..", "..bbb..bbb.."],
		["..ppp..ppp..", "..bbb..ppp..", ".......bbb.."],
		["..ppp..ppp..", "..ppp..bbb..", "..bbb......."],
	],
	s: [
		["...pp..pp...", "...pp..pp...", "...bb..bbb.."],
		["...ppp.pp...", "..pp....pp..", "..bb....bbb."],
		["....pppp....", "....pppp....", "....bbbb...."],
	],
};

/* ---------- lucky, a tuxedo cat ---------- */
export const CP: Pal = {
	k: "#141419",
	g: "#2d2d38",
	w: "#eeeae2",
	e: "#cfd84a",
	n: "#e59aa3",
};
export const CAT_WALK = [
	[
		"........k..k",
		"k.......kkkk",
		"k.......kekk",
		".k.kkkkkkkwn",
		"..kkgkgkkww.",
		"..kkkkkkkw..",
		"..w.w..w.w..",
	],
	[
		"........k..k",
		"k.......kkkk",
		"k.......kekk",
		".k.kkkkkkkwn",
		"..kkgkgkkww.",
		"..kkkkkkkw..",
		"...w.w..w.w.",
	],
];
export const CAT_SLEEP = [
	"..k.k.........",
	".kkkkkkkgkk...",
	"kwkkkkkkkkkkk.",
	"wwkkkgkkkkkkkk",
	".wwkkkkkkkkkkk",
	"..wwwkkkkkkkk.",
	"....wwwkkkk...",
];
export const CAT_PEEK = [
	".k.....k.",
	".kk...kk.",
	"kkkkkkkkk",
	"kkekkkekk",
	"kkkkwkkkk",
	".kkwnwkk.",
];
export const CAT_FACE = [
	"...k........k...",
	"..kkk......kkk..",
	"..kkkk....kkkk..",
	"..kkkkkkkkkkkk..",
	".kkkkkkkkkkkkkk.",
	".kkeekkwwkkeekk.",
	".kkeekkwwkkeekk.",
	".kkkkkkwwkkkkkk.",
	".kkkkkwnnwkkkkk.",
	"..kkkwwwwwwkkk..",
	"...kkkwwwwkkk...",
	"....kkkwwkkk....",
];

export const HEART = [".x.x.", "xxxxx", ".xxx.", "..x.."];
export const ZZ = ["xxx", ".x.", "xxx"];

/* ---------- 3x5 digits for the pet counter ---------- */
const DIG: Record<string, string[]> = {
	"0": ["xxx", "x.x", "x.x", "x.x", "xxx"],
	"1": [".x.", "xx.", ".x.", ".x.", "xxx"],
	"2": ["xxx", "..x", "xxx", "x..", "xxx"],
	"3": ["xxx", "..x", ".xx", "..x", "xxx"],
	"4": ["x.x", "x.x", "xxx", "..x", "..x"],
	"5": ["xxx", "x..", "xxx", "..x", "xxx"],
	"6": ["xxx", "x..", "xxx", "x.x", "xxx"],
	"7": ["xxx", "..x", ".x.", ".x.", ".x."],
	"8": ["xxx", "x.x", "xxx", "x.x", "xxx"],
	"9": ["xxx", "x.x", "xxx", "..x", "xxx"],
	",": ["...", "...", "...", ".x.", "x.."],
};
export function pixText(c: Ctx, s: string, x: number, y: number, col: string) {
	let cx = x;
	for (const ch of s) {
		const g = DIG[ch];
		if (g) spr(c, g, { x: col }, cx, y);
		cx += ch === "," ? 3 : 4;
	}
}

/* ---------- desktop icons ---------- */
export const ICON: Record<string, string[]> = {
	folder: [
		"xxxxx.......",
		"xyyyyx......",
		"xyyyyyxxxxxx",
		"xzzzzzzzzzzx",
		"xyyyyyyyyyyx",
		"xyyyyyyyyyyx",
		"xyyyyyyyyyyx",
		"xyyyyyyyyyyx",
		"xyyyyyyyyyyx",
		"xxxxxxxxxxxx",
	],
	doc: [
		".xxxxxxx....",
		".xyyyyyxx...",
		".xyyyyyyxx..",
		".xyzzzzyyx..",
		".xyyyyyyyx..",
		".xyzzzzzyx..",
		".xyyyyyyyx..",
		".xyzzzyyyx..",
		".xyyyyyyyx..",
		".xxxxxxxxx..",
	],
	mail: [
		"............",
		"xxxxxxxxxxxx",
		"xzyyyyyyyyzx",
		"xyzyyyyyyzyx",
		"xyyzyyyyzyyx",
		"xyyyzzzzyyyx",
		"xyyyyyyyyyyx",
		"xyyyyyyyyyyx",
		"xxxxxxxxxxxx",
	],
	bin: [
		"....xxxx....",
		".xxxxxxxxxx.",
		".zzzzzzzzzz.",
		"..xyyyyyyx..",
		"..xyzyzyzx..",
		"..xyzyzyzx..",
		"..xyzyzyzx..",
		"..xyzyzyzx..",
		"..xyyyyyyx..",
		"...xxxxxx...",
	],
	term: [
		"yyyyyyyyyyyy",
		"yxxxxxxxxxxy",
		"yxyxxxxxxxxy",
		"yxxyxxxxxxxy",
		"yxyxxyyyxxxy",
		"yxxxxxxxxxxy",
		"yxxxxxxxxxxy",
		"yyyyyyyyyyyy",
	],
};

export function shade(hex: string, f: number) {
	const n = Number.parseInt(hex.slice(1), 16);
	const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) =>
		Math.round(Math.min(255, v * f)),
	);
	return `rgb(${c.join(",")})`;
}

/** Draws into a small canvas: used by Vue components for icons and portraits. */
export function paint(
	cv: HTMLCanvasElement | null,
	kind: string,
	color = "#f0b46a",
) {
	const c = cv?.getContext("2d");
	if (!c || !cv) return;
	c.clearRect(0, 0, cv.width, cv.height);
	if (kind === "justin") {
		R(c, 0, 0, 16, 16, "#2a2620");
		spr(c, BODY.d.slice(0, 10), PP, 2, 4);
	} else if (kind === "lucky") {
		R(c, 0, 0, 16, 16, "#3a3f4a");
		spr(c, CAT_FACE, CP, 0, 3);
	} else if (kind === "luckywalk" || kind === "luckyking") {
		R(c, 0, 0, 14, 10, "#3a3f4a");
		spr(c, CAT_WALK[0]!, CP, 1, 3);
		if (kind === "luckyking") {
			R(c, 9, 1, 5, 2, "#f2c94c");
			R(c, 9, 0, 1, 1, "#f2c94c");
			R(c, 11, 0, 1, 1, "#f2c94c");
			R(c, 13, 0, 1, 1, "#f2c94c");
			R(c, 11, 1, 1, 1, "#e05a5a");
		}
	} else if (kind === "luckyface") {
		spr(c, CAT_FACE, CP, 0, 1);
	} else if (kind === "avatar") {
		R(c, 0, 0, 24, 24, "#2a2620");
		oval(c, 12, 9, 9, 8, "#3a3026");
		spr(c, BODY.d.concat(LEGS.f[0]!), PP, 6, 5);
	} else if (kind === "door") {
		R(c, 0, 0, 9, 13, "#d9d2c3");
		R(c, 1, 1, 7, 12, "#1b2350");
		R(c, 2, 3, 2, 2, "#4f6bff");
		R(c, 1, 11, 4, 2, "#2c3a7a");
		R(c, 5, 1, 3, 12, "#bdb5a5");
		R(c, 5, 1, 1, 12, "#a39b8b");
		R(c, 6, 7, 1, 1, "#6b6457");
	} else if (ICON[kind]) {
		spr(
			c,
			ICON[kind]!,
			{ x: "#0a0f2a", y: color, z: shade(color, 0.72) },
			1,
			2,
		);
	}
}
