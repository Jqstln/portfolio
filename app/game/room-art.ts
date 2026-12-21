// Justin's real room, drawn once into offscreen canvases (320x192 pixels).
import { type Ctx, oval, R, rng } from "./pixels";

export const W = 320;
export const H = 192;
const DARK = "#0b0c10";

function canvas(w: number, h: number, draw: (c: Ctx) => void) {
	const cv = document.createElement("canvas");
	cv.width = w;
	cv.height = h;
	draw(cv.getContext("2d")!);
	return cv;
}

export function paintRoom() {
	const rnd = rng(11);
	const room = canvas(W, H, (b) => {
		/* floor: light oak laminate */
		const tones = ["#9c8c74", "#978770", "#a1917a", "#93836b"];
		for (let r = 0; r < 19; r++) {
			const y = 50 + r * 7;
			if (y >= 182) break;
			const off = (r * 41) % 72;
			for (let x = 13 - 72 + off; x < 307; x += 72) {
				const x0 = Math.max(13, x);
				const x1 = Math.min(307, x + 72);
				if (x1 <= x0) continue;
				R(b, x0, y, x1 - x0, 6, tones[Math.floor(rnd() * 4)]!);
				R(b, x0, y + 6, x1 - x0, 1, "#7d6f5b");
				R(b, x1 - 1, y, 1, 6, "#84765f");
				if (rnd() < 0.6)
					R(
						b,
						x0 + 6 + Math.floor(rnd() * 50),
						y + 2 + Math.floor(rnd() * 3),
						4 + Math.floor(rnd() * 8),
						1,
						"#8d7e67",
					);
			}
		}
		/* the desk wall, light grey */
		const wg = b.createLinearGradient(0, 6, 0, 50);
		wg.addColorStop(0, "#b7b9b3");
		wg.addColorStop(1, "#a4a7a1");
		b.fillStyle = wg;
		b.fillRect(13, 6, 294, 44);
		R(b, 13, 47, 294, 3, "#dedcd5");
		R(b, 13, 50, 294, 2, "rgba(0,0,0,.22)");
		/* frame */
		R(b, 0, 0, W, 6, DARK);
		R(b, 0, 182, W, 10, DARK);
		R(b, 0, 0, 4, H, DARK);
		R(b, 316, 0, 4, H, DARK);
		R(b, 308, 6, 8, 176, "#8e918b");
		R(b, 307, 6, 1, 176, "#6f726d");
		R(b, 4, 180, 312, 2, "#4a4c48");
		/* green curtains on the window wall, plus the bit hanging into the corner */
		for (let y = 6; y < 180; y++)
			R(
				b,
				4,
				y,
				9,
				1,
				y % 6 < 3 ? "#35463f" : y % 6 === 5 ? "#1f2b26" : "#2c3a34",
			);
		for (let x = 13; x < 21; x++)
			R(
				b,
				x,
				6,
				1,
				44,
				x % 3 === 0 ? "#22302a" : x % 3 === 1 ? "#35463f" : "#2c3a34",
			);
		R(b, 13, 50, 8, 2, "#1f2b26");
		/* radiator */
		R(b, 13, 64, 7, 32, "#dcdcd6");
		R(b, 13, 64, 7, 1, "#f1f1ec");
		for (let y = 66; y < 96; y += 2) R(b, 14, y, 5, 1, "#b8b8b2");
		R(b, 20, 65, 1, 31, "rgba(0,0,0,.25)");
		/* letterboard (the guestbook) */
		R(b, 26, 12, 17, 21, "#b48e62");
		R(b, 27, 13, 15, 19, "#18181b");
		for (const [x0, y, len] of [
			[29, 15, 9],
			[29, 19, 5],
			[29, 23, 11],
			[29, 27, 7],
		] as const) {
			for (let x = x0; x < x0 + len; x++)
				if (rnd() < 0.8) R(b, x, y, 1, 2, "#d9d6cf");
		}
		/* floating shelf and its stuff */
		R(b, 56, 24, 146, 1, "#f5f3ee");
		R(b, 56, 25, 146, 2, "#dcdad3");
		R(b, 56, 27, 146, 2, "rgba(0,0,0,.2)");
		R(b, 62, 14, 1, 10, "#1c1c20");
		R(b, 59, 14, 6, 1, "#1c1c20");
		R(b, 60, 23, 5, 1, "#1c1c20");
		R(b, 67, 17, 6, 7, "#202024");
		R(b, 67, 17, 6, 1, "#34343a");
		for (const [x, h] of [
			[76, 8],
			[81, 10],
			[86, 9],
		] as const) {
			const top = 24 - h;
			R(b, x, top, 5, h, "#ecebe6");
			R(b, x + 1, top - 1, 3, 1, "#ecebe6");
			R(b, x + 2, top - 2, 1, 1, "#ecebe6");
			R(b, x + 1, top + 2, 1, 1, "#5a6a7a");
			R(b, x + 3, top + 2, 1, 1, "#5a6a7a");
			R(b, x + 2, top + 5, 1, 2, "#6b5a48");
		}
		R(b, 97, 19, 7, 5, "#2a2a2e");
		for (const [i, [x, y]] of (
			[
				[98, 12],
				[100, 10],
				[102, 13],
				[99, 14],
			] as const
		).entries())
			R(b, x, y, 1, 19 - y, i % 2 ? "#6b9a5c" : "#4f7a4a");
		R(b, 112, 16, 9, 5, "#d8d4cc");
		R(b, 113, 21, 1, 3, "#9a7a55");
		R(b, 119, 21, 1, 3, "#9a7a55");
		oval(b, 116, 13, 4, 2, "#5d8c52");
		R(b, 114, 11, 1, 2, "#6fa05f");
		R(b, 118, 10, 1, 3, "#6fa05f");
		R(b, 133, 18, 9, 6, "#1f1f23");
		oval(b, 137, 14, 7, 4, "#4a7d45");
		oval(b, 135, 12, 4, 3, "#6aa05a");
		oval(b, 140, 15, 3, 2, "#3d6a3a");
		R(b, 143, 16, 2, 6, "#4a7d45");
		/* (the minecraft fox is drawn by the engine: lucky knocks it off sometimes) */
		/* trailing plant + crate */
		R(b, 165, 18, 8, 6, "#2a2a2e");
		oval(b, 169, 16, 5, 2, "#5f8f6a");
		for (const [x, len] of [
			[164, 16],
			[167, 21],
			[170, 13],
			[173, 18],
		] as const) {
			for (let y = 25; y < 25 + len; y += 2)
				R(b, x + ((y >> 2) % 2), y, 2, 1, y % 4 ? "#7aa882" : "#5f8f6a");
		}
		R(b, 178, 15, 21, 9, "#6d6f73");
		R(b, 178, 15, 21, 1, "#85878b");
		for (let x = 180; x < 198; x += 3) R(b, x, 17, 2, 5, "#55575b");

		/* the desk */
		R(b, 50, 38, 155, 10, "#5b3d2b");
		for (let i = 0; i < 9; i++)
			R(
				b,
				52 + Math.floor(rnd() * 140),
				39 + Math.floor(rnd() * 8),
				6 + Math.floor(rnd() * 14),
				1,
				rnd() < 0.5 ? "#4f3424" : "#674634",
			);
		R(b, 50, 48, 155, 1, "#7a5640");
		R(b, 50, 49, 155, 2, "#3e2a1e");
		R(b, 51, 51, 153, 11, "rgba(0,0,0,.28)");
		for (const x of [52, 126, 200]) R(b, x, 51, 3, 11, "#151517");
		R(b, 84, 41, 86, 6, "#101013");
		R(b, 104, 42, 26, 4, "#1b1b22");
		R(b, 136, 43, 3, 3, "#1b1b22");
		/* pc tower */
		R(b, 53, 20, 17, 25, "#0e0e11");
		R(b, 53, 20, 17, 1, "#2a2a30");
		R(b, 69, 21, 1, 24, "#1d1d22");
		/* monitors: flat (left) and curved (right) */
		R(b, 76, 20, 36, 18, "#0d0d10");
		R(b, 92, 38, 4, 5, "#18181c");
		R(b, 87, 43, 14, 1, "#18181c");
		R(b, 117, 19, 44, 1, "#0d0d10");
		R(b, 115, 20, 48, 18, "#0d0d10");
		R(b, 137, 38, 4, 5, "#18181c");
		R(b, 132, 43, 14, 1, "#18181c");
		R(b, 136, 17, 6, 2, "#1a1a1e");
		R(b, 138, 17, 1, 1, "#3a3a44");
		/* magazine files + white wooden reindeer */
		R(b, 173, 31, 6, 13, "#cfcac0");
		R(b, 180, 31, 6, 13, "#c4bfb4");
		R(b, 174, 34, 4, 3, "#8f8a80");
		R(b, 181, 34, 4, 3, "#8f8a80");
		R(b, 190, 36, 9, 4, "#efeae0");
		R(b, 190, 40, 1, 5, "#efeae0");
		R(b, 197, 40, 1, 5, "#efeae0");
		R(b, 189, 31, 3, 6, "#efeae0");
		R(b, 188, 26, 1, 5, "#efeae0");
		R(b, 191, 27, 1, 4, "#efeae0");
		R(b, 187, 28, 1, 1, "#efeae0");
		R(b, 192, 27, 1, 1, "#efeae0");

		/* cork board: the engine sticks a sticker on it for every star */
		R(b, 210, 11, 31, 24, "#6b4a2a");
		R(b, 211, 12, 29, 22, "#b48a5a");
		for (let i = 0; i < 40; i++)
			R(
				b,
				211 + Math.floor(rnd() * 29),
				12 + Math.floor(rnd() * 22),
				1,
				1,
				rnd() < 0.5 ? "#a37a4c" : "#c29a68",
			);
		R(b, 210, 35, 31, 1, "rgba(0,0,0,.2)");

		/* light switch, door, coat rack */
		R(b, 246, 31, 5, 6, "#e9e7e2");
		R(b, 248, 33, 1, 2, "#bdbab3");
		R(b, 263, 20, 27, 30, "#ebe9e3");
		R(b, 265, 22, 23, 28, "#d9d6ce");
		R(b, 267, 24, 19, 10, "#d2cfc6");
		R(b, 267, 36, 19, 12, "#d2cfc6");
		R(b, 284, 37, 2, 1, "#a7a9ad");
		R(b, 294, 24, 13, 2, "#2a221c");
		R(b, 296, 26, 1, 1, "#2a221c");
		R(b, 304, 26, 1, 1, "#2a221c");
		R(b, 294, 27, 6, 4, "#b5a88d");
		R(b, 293, 30, 3, 1, "#a39679");
		R(b, 304, 27, 1, 8, "#151517");
		R(b, 300, 34, 7, 7, "#17171a");
		R(b, 301, 35, 4, 1, "#2a2a30");

		/* rug */
		R(b, 104, 86, 128, 66, "#2e2f33");
		R(b, 105, 87, 126, 64, "#3c3d41");
		for (let i = 0; i < 420; i++)
			R(
				b,
				105 + Math.floor(rnd() * 126),
				87 + Math.floor(rnd() * 64),
				1,
				1,
				rnd() < 0.5 ? "#47484c" : "#333438",
			);

		/* bed: headboard against the window wall, sage green duvet */
		R(b, 21, 172, 86, 8, "rgba(0,0,0,.3)");
		R(b, 13, 106, 7, 74, "#2b2420");
		R(b, 13, 106, 7, 1, "#4a3f37");
		R(b, 19, 107, 1, 72, "#3d342e");
		R(b, 20, 114, 86, 58, "#2b2420");
		R(b, 21, 116, 84, 54, "#6c6d70");
		for (const [x, y] of [
			[22, 119],
			[22, 144],
		] as const) {
			R(b, x, y, 15, 22, "#47484d");
			R(b, x + 1, y + 1, 13, 3, "#56575c");
			R(b, x, y + 21, 15, 1, "#3a3b3f");
		}
		R(b, 48, 116, 57, 54, "#9db497");
		R(b, 48, 116, 4, 54, "#b4c9ae");
		R(b, 52, 116, 1, 54, "#8aa284");
		for (let i = 0; i < 7; i++) {
			const x = 58 + i * 7 + Math.floor(rnd() * 3);
			R(
				b,
				x,
				118 + Math.floor(rnd() * 8),
				1,
				14 + Math.floor(rnd() * 20),
				"#8aa284",
			);
			R(
				b,
				x + 1,
				120 + Math.floor(rnd() * 10),
				1,
				8 + Math.floor(rnd() * 10),
				"#b0c5aa",
			);
		}
		R(b, 20, 170, 86, 8, "#2b2420");
		R(b, 20, 170, 86, 1, "#4a3f37");
		R(b, 22, 178, 3, 2, "#1a1512");
		R(b, 101, 178, 3, 2, "#1a1512");
	});

	/* tall things get their own sprite, so Justin can walk behind them */
	const wardrobe = canvas(82, 52, (c) => {
		R(c, 0, 0, 82, 15, "#c4b093");
		R(c, 0, 0, 82, 1, "#d8c6a9");
		for (let i = 0; i < 8; i++)
			R(
				c,
				2 + Math.floor(rnd() * 66),
				2 + Math.floor(rnd() * 11),
				8 + Math.floor(rnd() * 6),
				1,
				"#b6a285",
			);
		for (const x of [27, 54]) {
			R(c, x, 0, 1, 15, "#a08d72");
			R(c, x - 3, 6, 1, 5, "#ececec");
			R(c, x + 2, 6, 1, 5, "#ececec");
		}
		R(c, 0, 15, 82, 2, "#141518");
		R(c, 0, 17, 82, 35, "#2d3033");
		R(c, 1, 17, 1, 35, "#3a3d41");
		for (const x of [27, 54]) {
			R(c, x, 17, 1, 35, "#1f2124");
			R(c, x + 1, 17, 1, 35, "#363a3e");
		}
		R(c, 0, 0, 1, 52, "#1a1b1e");
		R(c, 81, 0, 1, 52, "#1a1b1e");
	});
	const chair = canvas(20, 28, (c) => {
		R(c, 3, 0, 14, 4, "#141417");
		R(c, 2, 4, 16, 14, "#141417");
		R(c, 1, 6, 1, 10, "#141417");
		R(c, 18, 6, 1, 10, "#141417");
		R(c, 4, 1, 12, 1, "#3fd46b");
		R(c, 3, 2, 1, 15, "#3fd46b");
		R(c, 16, 2, 1, 15, "#3fd46b");
		R(c, 6, 9, 8, 1, "#26262c");
		R(c, 4, 18, 12, 4, "#1c1c20");
		R(c, 9, 22, 2, 3, "#101012");
		R(c, 2, 25, 16, 1, "#101012");
		for (const x of [1, 9, 17]) R(c, x, 26, 2, 2, "#0a0a0c");
	});
	return { room, wardrobe, chair };
}
