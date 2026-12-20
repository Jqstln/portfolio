<script setup lang="ts">
// The pixel desktop on the curved monitor: project folders, a readme, mail, a terminal and the trash.
import { computed, nextTick, onMounted, ref, watch } from "vue";
import { LINKS, PROJECTS } from "~/game/content";
import { ach, room, ui } from "~/game/store";

const icons = [
	...PROJECTS.map((p, i) => ({ k: `p${i}`, icon: "folder", label: p.name, color: p.color })),
	{ k: "readme", icon: "doc", label: "readme.txt", color: "#e8e3d6" },
	{ k: "mail", icon: "mail", label: "mail", color: "#8fb0ff" },
	{ k: "term", icon: "term", label: "terminal", color: "#7cf0a8" },
	{ k: "trash", icon: "bin", label: "trash", color: "#9aa3c7" },
];
const host = (u: string) => u.replace(/^https:\/\/|\/$/g, "");
const proj = computed(() => (ui.win?.startsWith("p") ? PROJECTS[Number(ui.win.slice(1))] : undefined));
const title = computed(() => (proj.value ? proj.value.name.toLowerCase() : ui.win === "about" ? "about this pc" : ui.win === "term" ? "terminal" : ui.win === "readme" ? "readme.txt" : (ui.win ?? "")));

const desk = ref<HTMLElement | null>(null);
const closeBtn = ref<HTMLButtonElement | null>(null);
const termIn = ref<HTMLInputElement | null>(null);
const termEl = ref<HTMLElement | null>(null);
const copied = ref("copy");
const nope = ref(false);
const term = ref("");
const cmd = ref("");
let opener: HTMLElement | null = null;

onMounted(() => desk.value?.querySelector<HTMLButtonElement>(".ico")?.focus({ preventScroll: true }));

function open(k: string, e: Event) {
	opener = e.currentTarget as HTMLElement;
	ui.win = k;
}
watch(
	() => ui.win,
	async (k, old) => {
		if (k === "term") term.value = "type 'help' to see what i can do.\n";
		if (k === "trash") nope.value = false;
		await nextTick();
		if (k === "term") termIn.value?.focus({ preventScroll: true });
		else if (k) closeBtn.value?.focus({ preventScroll: true });
		else if (old) opener?.focus({ preventScroll: true });
	},
);
const toSite = (id: string) => room.closePc(() => room.enterSite(id, true), true);
function copy() {
	const done = (t: string) => {
		copied.value = t;
		window.setTimeout(() => {
			copied.value = "copy";
		}, 1600);
	};
	if (navigator.clipboard) navigator.clipboard.writeText(LINKS.email).then(() => done("copied"), () => done("select it"));
	else done("select it");
}

/* ---------- the terminal ---------- */
const TERM: Record<string, string> = {
	help: "commands: whoami, ls, cat <file>, projects, contact, lucky, sudo, clear, exit",
	whoami: "justin. self-taught developer & designer from the netherlands.",
	ls: "projects/  readme.txt  lucky.png  portfolio_v1.zip",
	projects: PROJECTS.map((p) => p.name.toLowerCase().padEnd(15) + (p.url ? host(p.url) : "personal project")).join("\n"),
	contact: `${LINKS.email}\ngithub.com/Jqstln`,
};
const is = (c: string, word: string) => c === word || c.startsWith(`${word} `);
async function out(s: string) {
	term.value = (term.value + s + "\n").slice(-6000);
	await nextTick();
	if (termEl.value) termEl.value.scrollTop = termEl.value.scrollHeight;
}
function run() {
	const raw = cmd.value;
	cmd.value = "";
	const c = raw.trim().toLowerCase();
	out(`$ ${raw}`);
	if (!c) return;
	ach("hack");
	if (c === "clear") term.value = "";
	else if (c === "exit") ui.win = null;
	else if (is(c, "sudo")) out("nice try. this incident will be reported to lucky.");
	else if (is(c, "rm")) out("no.");
	else if (is(c, "cat")) {
		const f = c.slice(3).trim();
		out(f === "lucky.png" ? "you can't cat a cat. lucky is asleep." : f === "readme.txt" ? "hey, i'm justin. i make things for the web." : f ? `cat: ${f}: no such file` : "cat: which file?");
	} else if (c === "lucky") out(ui.globalPets === null ? "mrrp." : `mrrp. (petted ${ui.globalPets.toLocaleString("en-US")} times by visitors so far)`);
	else out(TERM[c] ?? `command not found: ${c}. try 'help'.`);
}
</script>

<template>
	<div class="os" role="dialog" aria-modal="true" aria-label="Justin's computer">
		<div ref="desk" class="osd">
			<PixelCanvas class="mark" kind="luckyface" :w="16" :h="14" aria-hidden="true" />
			<button v-for="ic in icons" :key="ic.k" type="button" class="ico" @click="open(ic.k, $event)">
				<PixelCanvas :kind="ic.icon" :color="ic.color" :w="14" :h="14" aria-hidden="true" />
				<span>{{ ic.label }}</span>
			</button>
		</div>
		<div v-if="ui.win" class="win px">
			<div class="wt">
				<span>{{ title }}</span>
				<button ref="closeBtn" class="wx" type="button" aria-label="Close window" @click="ui.win = null">x</button>
			</div>
			<div class="wb">
				<template v-if="proj">
					<h3>{{ proj.name }}</h3>
					<p class="meta">{{ proj.url ? host(proj.url) : "personal project" }}</p>
					<p>{{ proj.desc }}</p>
					<div class="chips"><span v-for="s in proj.stack" :key="s">{{ s }}</span></div>
					<div class="acts">
						<a v-if="proj.url" class="go px" :href="proj.url" target="_blank" rel="noopener">visit site ↗</a>
						<button class="alt px" type="button" @click="toSite('work')">all my work →</button>
					</div>
				</template>
				<template v-else-if="ui.win === 'readme'">
					<h3>hey, i'm justin.</h3>
					<p>self-taught developer &amp; designer from the netherlands. i build web apps, discord bots and anything else that scratches an itch.</p>
					<p>i care about code that's actually readable, and interfaces that don't make people squint.</p>
					<div class="acts"><button class="go px" type="button" @click="toSite('story')">read my story →</button></div>
				</template>
				<template v-else-if="ui.win === 'mail'">
					<h3>the inbox is open.</h3>
					<p>got a project, a question, or just want to say hey? i read every message.</p>
					<div class="acts">
						<a class="go px" :href="`mailto:${LINKS.email}`">{{ LINKS.email }}</a>
						<button class="alt px" type="button" @click="copy">{{ copied }}</button>
						<button class="alt px" type="button" @click="toSite('hi')">write me a message →</button>
					</div>
					<div class="acts">
						<a class="alt px" :href="LINKS.github" target="_blank" rel="noopener">github ↗</a>
						<a class="alt px" :href="LINKS.linkedin" target="_blank" rel="noopener">linkedin ↗</a>
						<a class="alt px" :href="LINKS.x" target="_blank" rel="noopener">x ↗</a>
					</div>
				</template>
				<template v-else-if="ui.win === 'term'">
					<pre ref="termEl" class="term">{{ term }}</pre>
					<label class="tline">
						<span aria-hidden="true">$</span>
						<input ref="termIn" v-model="cmd" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Terminal command" @keydown.enter.prevent="run" />
					</label>
				</template>
				<template v-else-if="ui.win === 'trash'">
					<h3>portfolio_v1.zip</h3>
					<p class="meta">deleted · 2026</p>
					<p>the dark navy and cyan glow era. we don't talk about it.</p>
					<div class="acts"><button class="alt px" type="button" @click="nope = true">{{ nope ? "nope." : "restore" }}</button></div>
				</template>
				<template v-else-if="ui.win === 'about'">
					<h3>this pc</h3>
					<p class="meta">built by me, decorated by lucky</p>
					<p>· red fans (+10 fps, trust me)<br />· two monitors: one for code, one for "research"<br />· one cat. not included. ok, included.</p>
				</template>
			</div>
		</div>
		<div class="task">
			<button class="start" type="button" @click="open('about', $event)">
				<PixelCanvas kind="luckyface" :w="16" :h="14" aria-hidden="true" />start
			</button>
			<span class="sp" />
			<span>{{ ui.clock }}</span>
			<button class="leave" type="button" @click="room.closePc()">leave pc</button>
		</div>
	</div>
</template>
