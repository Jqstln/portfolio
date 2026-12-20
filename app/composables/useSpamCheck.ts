// The spam check for the forms, without a third party: no captcha, no cookies.
// Once someone starts using a form, the browser fetches a signed time token and a small
// proof-of-work puzzle from /api/token.php and solves it (about a second, in the background).
// The php side checks both, plus a honeypot and rate limits.
import { onBeforeUnmount, ref } from "vue";
import { ApiError, api } from "~/game/store";

interface Puzzle {
	salt: string;
	challenge: string;
	max: number;
	sig: string;
}
export type Proof = Puzzle & { n: number };

/** Finds n where sha256(salt + n) is the challenge. Hashes in batches, so the page stays responsive. */
async function solve(p: Puzzle, alive: () => boolean): Promise<number> {
	const target = new Uint8Array(32);
	for (let i = 0; i < 32; i++)
		target[i] = Number.parseInt(p.challenge.slice(i * 2, i * 2 + 2), 16);
	const enc = new TextEncoder();
	const BATCH = 2000;
	for (let start = 0; start <= p.max; start += BATCH) {
		if (!alive()) throw new Error("stopped");
		const end = Math.min(start + BATCH, p.max + 1);
		const jobs: Promise<ArrayBuffer>[] = [];
		for (let n = start; n < end; n++)
			jobs.push(crypto.subtle.digest("SHA-256", enc.encode(p.salt + n)));
		const hashes = await Promise.all(jobs);
		for (let i = 0; i < hashes.length; i++) {
			const h = new Uint8Array(hashes[i]!);
			let same = true;
			for (let b = 0; b < 32 && same; b++) same = h[b] === target[b];
			if (same) return start + i;
		}
	}
	throw new Error("no solution");
}

export function useSpamCheck() {
	const state = ref<"idle" | "checking" | "ok" | "error">("idle");
	let token = "";
	let tokenAt = 0;
	let proof: Proof | null = null;
	let run = 0;
	let job: Promise<void> = Promise.resolve();

	/** Starts the check, or returns the one already running; safe to call often (it runs once until reset). */
	function start(): Promise<void> {
		if (state.value !== "checking" && state.value !== "ok") job = solveNew();
		return job;
	}
	async function solveNew() {
		const id = ++run;
		const alive = () => id === run;
		state.value = "checking";
		try {
			const r = await api<{ token: string; pow: Puzzle }>("token.php");
			const n = await solve(r.pow, alive);
			if (!alive()) return;
			token = r.token;
			tokenAt = performance.now(); // the server wants the token to be 3 s old when it comes back
			proof = { ...r.pow, n };
			state.value = "ok";
		} catch (e) {
			if (!alive()) return;
			// `nuxt dev` has no php: let the form go through to its own dev fallback
			if (import.meta.dev && e instanceof ApiError && e.status === 0) {
				state.value = "ok";
				return;
			}
			state.value = "error";
		}
	}
	/** What the api needs next to the form fields. Waits until the time token is old enough. */
	async function fields() {
		const wait = tokenAt ? tokenAt + 3200 - performance.now() : 0;
		if (wait > 0) await new Promise((r) => setTimeout(r, wait));
		return { token, pow: proof };
	}
	/** A puzzle works once: get a fresh one after every send. */
	function reset() {
		run++;
		token = "";
		tokenAt = 0;
		proof = null;
		state.value = "idle";
		start();
	}
	onBeforeUnmount(() => {
		run++;
	});
	return { state, start, fields, reset };
}
