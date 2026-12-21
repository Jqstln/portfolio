<script setup lang="ts">
// The pixel desktop on the curved monitor: project folders, a readme, mail, a terminal and the trash.
import { computed, nextTick, onMounted, ref, watch } from "vue";
import { LINKS, type Project, PROJECTS } from "~/game/content";
import { ach, room, ui } from "~/game/store";

const icons = [
	// projects that are offline get a grey folder
	...PROJECTS.map((p, i) => ({ k: `p${i}`, icon: "folder", label: p.name, color: p.ended ? "#5b5f7a" : p.color })),
	{ k: "readme", icon: "doc", label: "readme.txt", color: "#e8e3d6" },
	{ k: "mail", icon: "mail", label: "mail", color: "#8fb0ff" },
	{ k: "term", icon: "term", label: "terminal", color: "#7cf0a8" },
	{ k: "trash", icon: "bin", label: "trash", color: "#9aa3c7" },
];
const host = (u: string) => u.replace(/^https:\/\/|\/$/g, "");
/** what's under a project's name: its site, "offline since 2024", or "personal project" */
const where = (p: Project) => (p.ended ? (p.ended === true ? "offline now" : `offline since ${p.ended}`) : p.url ? host(p.url) : "personal project");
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

// the parts every window shares
const h = "m-0 font-px font-semibold text-[26px] short:text-[22px] leading-[1.1]";
const meta = "mt-1.5 mb-0 text-[15px] text-[#a9a191]";
const para = "mt-3 mb-0";
const acts = "flex flex-wrap gap-y-2.5 gap-x-[18px] mt-[18px] short:mt-2.5";
const act = "px pix-btn pt-[9px] px-3 pb-2.5 touch:py-3.5 text-[16px] hover:[--f:#f3ecdf] hover:text-[#1b1712]";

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
	projects: PROJECTS.map((p) => p.name.toLowerCase().padEnd(15) + where(p)).join("\n"),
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
	<div
		class="absolute inset-0 z-6 flex flex-col bg-[#121a44] [background-image:linear-gradient(rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.035)_1px,transparent_1px)] [background-size:24px_24px] text-[#e8ebff] font-px font-normal text-[16px] leading-[1.45]"
		role="dialog" aria-modal="true" aria-label="Justin's computer">
		<div
			ref="desk"
			class="relative flex-1 overflow-auto grid grid-cols-[repeat(auto-fill,118px)] auto-rows-min [align-content:start] gap-3 p-7 lt-md:grid-cols-[repeat(auto-fill,112px)] lt-md:gap-1.5 lt-md:p-4 short:py-3.5 short:px-5"
		>
			<PixelCanvas class="absolute right-6 bottom-3 w-[clamp(120px,18vw,220px)] h-auto opacity-[0.09] [image-rendering:pixelated] pointer-events-none" kind="luckyface" :w="16" :h="14" aria-hidden="true" />
			<!-- .ico: the desktop focuses the first icon when it opens -->
			<button
				v-for="ic in icons"
				:key="ic.k"
				type="button"
				class="ico group flex flex-col items-center gap-2 py-2.5 px-1 [border:0] [background:none] text-inherit font-px font-normal text-[15px] lt-md:text-[12px] leading-[1.45] text-center cursor-pointer focus-visible:[outline:none]"
				@click="open(ic.k, $event)"
			>
				<PixelCanvas class="w-[52px] h-[52px] lt-md:w-11 lt-md:h-11 [image-rendering:pixelated]" :kind="ic.icon" :color="ic.color" :w="14" :h="14" aria-hidden="true" />
				<span class="max-w-full py-px px-1 lt-md:px-0.5 [overflow-wrap:anywhere] group-hover:bg-acc group-hover:text-[#1b1712] group-focus-visible:bg-acc group-focus-visible:text-[#1b1712]">{{ ic.label }}</span>
			</button>
		</div>
		<div
			v-if="ui.win"
			class="px absolute left-1/2 top-[calc(50%-24px)] z-2 flex flex-col w-[min(580px,calc(100%-40px))] max-h-[calc(100%-128px)] [transform:translate(-50%,-50%)] text-[#f3ecdf] lt-md:max-h-[calc(100%-96px)] short:top-[calc(50%-26px)] short:max-h-[calc(100%-72px)]"
		>
			<div class="flex items-center justify-between gap-2 py-1.5 pr-1.5 pl-3 bg-acc text-[#1b1712] font-semibold">
				<span>{{ title }}</span>
				<button ref="closeBtn" class="w-9 h-8 touch:w-11 touch:h-10 [border:0] bg-[#1b1712] text-acc font-px font-semibold text-[17px] leading-[normal] cursor-pointer" type="button" aria-label="Close window" @click="ui.win = null">x</button>
			</div>
			<div class="overflow-auto pt-[18px] px-5 pb-5 short:pt-3 short:px-4 short:pb-3.5">
				<template v-if="proj">
					<h3 :class="h">{{ proj.name }}</h3>
					<p :class="meta" class="flex items-center gap-2"><i v-if="proj.ended" class="w-2 h-2 bg-[#6b665d]" aria-hidden="true" />{{ where(proj) }}</p>
					<p :class="para">{{ proj.desc }}</p>
					<div class="flex flex-wrap gap-2 mt-3.5"><span v-for="s in proj.stack" :key="s" class="py-0.5 px-2 bg-[#2e281f] text-[#e2d8c6] text-[14px]">{{ s }}</span></div>
					<div :class="acts">
						<a v-if="proj.url" :class="[act, 'pix-go']" :href="proj.url" target="_blank" rel="noopener">visit site ↗</a>
						<button :class="[act, 'pix-alt']" type="button" @click="toSite('work')">all my work →</button>
					</div>
				</template>
				<template v-else-if="ui.win === 'readme'">
					<h3 :class="h">hey, i'm justin.</h3>
					<p :class="para">self-taught developer &amp; designer from the netherlands. i build web apps, discord bots and anything else that scratches an itch.</p>
					<p :class="para">i care about code that's actually readable, and interfaces that don't make people squint.</p>
					<div :class="acts"><button :class="[act, 'pix-go']" type="button" @click="toSite('story')">read my story →</button></div>
				</template>
				<template v-else-if="ui.win === 'mail'">
					<h3 :class="h">the inbox is open.</h3>
					<p :class="para">got a project, a question, or just want to say hey? i read every message.</p>
					<div :class="acts">
						<a :class="[act, 'pix-go']" :href="`mailto:${LINKS.email}`">{{ LINKS.email }}</a>
						<button :class="[act, 'pix-alt']" type="button" @click="copy">{{ copied }}</button>
						<button :class="[act, 'pix-alt']" type="button" @click="toSite('hi')">write me a message →</button>
					</div>
					<div :class="acts">
						<a :class="[act, 'pix-alt']" :href="LINKS.github" target="_blank" rel="noopener">github ↗</a>
						<a :class="[act, 'pix-alt']" :href="LINKS.linkedin" target="_blank" rel="noopener">linkedin ↗</a>
						<a :class="[act, 'pix-alt']" :href="LINKS.x" target="_blank" rel="noopener">x ↗</a>
					</div>
				</template>
				<template v-else-if="ui.win === 'term'">
					<pre ref="termEl" class="m-0 h-[min(260px,40vh)] overflow-auto py-2.5 px-3 bg-[#0a0d1f] text-[#9ff0c0] font-px font-normal text-[15px] leading-[1.45] whitespace-pre-wrap">{{ term }}</pre>
					<label class="flex gap-2 items-center mt-2.5 py-2 px-3 bg-[#0a0d1f] text-[#9ff0c0] cursor-text">
						<span aria-hidden="true">$</span>
						<input
							ref="termIn"
							v-model="cmd"
							class="flex-1 [border:0] [background:none] [outline:none] focus-visible:[outline:none] text-[#e8ffef] font-px font-normal text-[15px] touch:text-[16px] leading-[normal]" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Terminal command" @keydown.enter.prevent="run" />
					</label>
				</template>
				<template v-else-if="ui.win === 'trash'">
					<h3 :class="h">portfolio_v1.zip</h3>
					<p :class="meta">deleted · 2026</p>
					<p :class="para">the dark navy and cyan glow era. we don't talk about it.</p>
					<div :class="acts"><button :class="[act, 'pix-alt']" type="button" @click="nope = true">{{ nope ? "nope." : "restore" }}</button></div>
				</template>
				<template v-else-if="ui.win === 'about'">
					<h3 :class="h">this pc</h3>
					<p :class="meta">built by me, decorated by lucky</p>
					<p :class="para">· red fans (+10 fps, trust me)<br />· two monitors: one for code, one for "research"<br />· one cat. not included. ok, included.</p>
				</template>
			</div>
		</div>
		<div class="flex items-center gap-3 min-h-[50px] py-1.5 px-2.5 bg-[#0a0f2a] [border-top:3px_solid_#27317a] text-[15px]">
			<button class="flex items-center gap-2 min-h-[38px] touch:min-h-11 py-0 pr-3 pl-2 [border:0] bg-acc text-[#1b1712] font-px font-semibold text-[15px] leading-none cursor-pointer" type="button" @click="open('about', $event)">
				<PixelCanvas class="w-6 h-[21px] [image-rendering:pixelated]" kind="luckyface" :w="16" :h="14" aria-hidden="true" />start
			</button>
			<span class="flex-1" />
			<span>{{ ui.clock }}</span>
			<button class="min-h-[38px] touch:min-h-11 py-0 px-3 [border:0] bg-[#27317a] text-[#e8ebff] font-px font-medium text-[15px] leading-none cursor-pointer hover:bg-acc hover:text-[#1b1712]" type="button" @click="room.closePc()">leave pc</button>
		</div>
	</div>
</template>
