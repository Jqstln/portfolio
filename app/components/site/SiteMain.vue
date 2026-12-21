<script setup lang="ts">
// The portfolio behind the door. Server-rendered, so it also works for search engines and without the game.
import { nextTick, onBeforeUnmount, onMounted, ref } from "vue";
import { EXPERIENCE, LINKS, type Project, PROJECTS, TOOLS } from "~/game/content";
import { allStars, loadTemp, room, ui } from "~/game/store";

const top = ref<HTMLElement | null>(null);
const fabOn = ref(false);
const mailShown = ref(false);
const mailLink = ref<HTMLAnchorElement | null>(null);
const copied = ref("copy");
let io: IntersectionObserver | null = null;

const NAV = [
	{ id: "work", label: "work" },
	{ id: "story", label: "story" },
	{ id: "hi", label: "say hi" },
];
const SOCIAL = [
	{ label: "github", href: LINKS.github },
	{ label: "linkedin", href: LINKS.linkedin },
	{ label: "x", href: LINKS.x },
];
const offline = (p: Project) => (p.ended === true ? "offline now" : `offline since ${p.ended}`);
const tags = (s: string[]) => (s.length > 3 ? [...s.slice(0, 3), `+${s.length - 3}`] : s);

onMounted(() => {
	io = new IntersectionObserver(([e]) => {
		fabOn.value = !e!.isIntersecting;
	});
	if (top.value) io.observe(top.value);
	grain();
	loadTemp();
});
onBeforeUnmount(() => io?.disconnect());

/** A little film grain over the whole page, drawn once. */
function grain() {
	const g = document.createElement("canvas");
	g.width = g.height = 140;
	const c = g.getContext("2d");
	if (!c) return;
	const im = c.createImageData(140, 140);
	for (let i = 0; i < im.data.length; i += 4) {
		const v = Math.random() * 255;
		im.data[i] = im.data[i + 1] = im.data[i + 2] = v;
		im.data[i + 3] = 255;
	}
	c.putImageData(im, 0, 0);
	document.documentElement.style.setProperty("--grain", `url(${g.toDataURL()})`);
}
/** In-page links scroll without putting #work in the address bar. */
function go(e: MouseEvent) {
	const id = (e.currentTarget as HTMLAnchorElement).hash.slice(1);
	const el = document.getElementById(id);
	if (!el) return;
	e.preventDefault();
	el.setAttribute("tabindex", "-1");
	el.scrollIntoView({ behavior: ui.rm ? "auto" : "smooth" });
	el.focus({ preventScroll: true });
}
async function showMail() {
	mailShown.value = true;
	await nextTick();
	mailLink.value?.focus();
}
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
</script>

<template>
	<div id="site" class="relative [.room-boot_&]:invisible [&.fadein]:animate-fi motion-reduce:[&.fadein]:animate-none">
		<!-- the engine adds .fadein when you walk through the door; .room-boot hides the site until the room has loaded -->
		<header ref="top" class="col flex justify-between items-center gap-4 pt-5">
			<button class="flex items-center gap-3 min-h-11 p-0 bg-transparent [border:0] text-mut font-mono text-[13px] leading-[normal] cursor-pointer hover:text-acc" type="button" @click="room.showRoom()">
				<PixelCanvas class="w-[18px] h-[26px] flex-none [image-rendering:pixelated]" kind="door" :w="9" :h="13" aria-hidden="true" /><span>back to my room</span>
			</button>
			<nav aria-label="Sections" class="flex gap-5 font-mono text-[13px] leading-[normal] text-mut lt-sm:hidden">
				<a v-for="l in NAV" :key="l.id" :href="`#${l.id}`" class="py-3 hover:text-acc touch:px-2 touch:-mx-2" @click="go">{{ l.label }}</a>
			</nav>
		</header>
		<button
			class="fixed right-5 bottom-5 z-5 w-14 h-14 grid place-items-center rounded-[18px] bg-panel edge cursor-pointer hover:border-acc [transition:opacity_0.25s,transform_0.25s,border-color_0.2s] motion-reduce:[transition:none]"
			:class="fabOn ? 'opacity-100 [transform:none]' : 'opacity-0 [transform:translateY(8px)]'"
			type="button"
			aria-label="Back to my room"
			:inert="fabOn ? undefined : true"
			@click="room.showRoom()"
		>
			<PixelCanvas class="w-[18px] h-[26px] flex-none [image-rendering:pixelated]" kind="door" :w="9" :h="13" aria-hidden="true" />
		</button>

		<main class="col">
			<section id="hello" class="pt-16 pb-20">
				<div class="flex items-end gap-4">
					<PixelCanvas
						id="ava"
						class="w-28 h-28 flex-none rounded-[50%] shadow-[0_0_0_4px_var(--ring)] [image-rendering:pixelated]"
						kind="avatar"
						:w="24"
						:h="24"
						role="img"
						aria-label="Pixel-art Justin in a teal hoodie"
					/>
					<span class="mb-[18px] px-3.5 py-2.5 rounded-[16px_16px_16px_4px] bg-panel edge text-[14px] text-mut">that's me, probably at 1am</span>
				</div>
				<h1 id="hi1" tabindex="-1" class="mt-8 font-bold text-[clamp(40px,6vw,60px)] leading-[1.02] tracking-[-0.035em] [outline:none]">
					hey, i'm justin<span class="text-acc">.</span><br />i make things for the web.
				</h1>
				<p class="mt-6 mb-0 text-[21px] leading-[1.45] font-medium">self-taught developer &amp; designer from the netherlands. i wrote my first minecraft plugin at 16 and somehow never stopped.</p>
				<p class="mt-4 mb-0 text-[17px] leading-[1.65] text-mut">these days i build web apps, discord bots and anything else that scratches an itch. i care about code that's actually readable, and interfaces that don't make people squint.</p>
				<div class="mt-7 flex flex-wrap gap-x-5 gap-y-2 font-mono text-[13px] leading-[normal] text-mut">
					<span class="flex items-center gap-2"><i class="dot" />open to freelance &amp; full-time</span>
					<span class="flex items-center gap-2">rotterdam, netherlands · {{ ui.clock12 }} local<template v-if="ui.temp !== null"> · {{ ui.temp }}°C</template></span>
				</div>
			</section>

			<section id="work" class="sec">
				<p class="lab">01 · work</p>
				<h2 class="sec-title">stuff i've made.</h2>
				<div class="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-3 lt-lg:grid-cols-[minmax(0,1fr)]">
					<component
						:is="p.url ? 'a' : 'div'"
						v-for="p in PROJECTS"
						:key="p.name"
						class="flex flex-col gap-2.5 p-[18px] edge rounded-[18px] bg-[rgba(29,26,22,0.6)] [transition:border-color_0.3s,transform_0.3s_cubic-bezier(0.16,1,0.3,1),background-color_0.3s] motion-reduce:[transition:none]"
						:class="p.url && 'hover:border-acc hover:bg-panel hover:[transform:translateY(-2px)] motion-reduce:hover:[transform:none]'"
						:href="p.url"
						:target="p.url && '_blank'"
						:rel="p.url && 'noopener'"
					>
						<span class="flex items-center gap-3">
							<span
								class="flex-[0_0_36px] h-9 rounded-[10px] grid place-items-center bg-ring font-head font-bold text-[16px] leading-[normal]"
								:class="p.ended ? 'text-mut' : 'text-acc'"
								aria-hidden="true"
								>{{ p.name[0] }}</span
							>
							<span class="flex-[1_1_auto] flex flex-col gap-0.5">
								<b class="font-head font-semibold text-[19px] leading-[1.25]">{{ p.name }}<template v-if="p.url"> ↗</template></b>
								<span v-if="p.ended" class="flex items-center gap-1.5 font-mono text-[12px] leading-[normal] text-mut">
									<i class="w-1.5 h-1.5 rounded-[50%] bg-[#6b665d]" aria-hidden="true" />{{ offline(p) }}
								</span>
							</span>
						</span>
						<span class="text-[15px] leading-[1.55] text-mut">{{ p.desc }}</span>
						<span class="flex flex-wrap gap-1.5 mt-auto font-mono text-[13px] leading-[normal] text-chip">
							<span v-for="t in tags(p.stack)" :key="t" class="px-2 py-0.5 edge rounded-md">{{ t }}</span>
						</span>
					</component>
				</div>
			</section>

			<section id="story" class="sec">
				<p class="lab">02 · so far</p>
				<h2 class="sec-title">how i got here.</h2>
				<div class="relative pl-8 flex flex-col gap-7 before:content-[''] before:absolute before:left-[5px] before:top-2 before:bottom-2 before:w-px before:bg-line">
					<div
						v-for="e in EXPERIENCE"
						:key="e.title"
						class="relative before:content-[''] before:absolute before:-left-8 before:top-1.5 before:w-[11px] before:h-[11px] before:rounded-[50%] before:border before:border-solid"
						:class="e.now ? 'before:bg-acc before:border-acc before:shadow-[0_0_0_4px_var(--ring)]' : 'before:bg-bg before:border-mut'"
					>
						<p class="meta">{{ e.when }}</p>
						<h3 class="mt-1 font-semibold text-[20px] leading-[1.25]">{{ e.title }}</h3>
						<p class="mt-1.5 mb-0 text-[15px] leading-[1.6] text-mut">{{ e.desc }}</p>
					</div>
				</div>
			</section>

			<section id="tools" class="sec">
				<p class="lab">03 · good at</p>
				<h2 class="sec-title">my toolbox.</h2>
				<div class="grid grid-cols-[repeat(auto-fit,minmax(min(100%,300px),1fr))] gap-3">
					<div v-for="t in TOOLS" :key="t.k" class="p-[18px] edge rounded-[18px]">
						<p class="meta">{{ t.k }}</p>
						<p class="mt-2 mb-0 text-[16px]">{{ t.v }}</p>
					</div>
				</div>
			</section>

			<section id="off" class="sec">
				<p class="lab">04 · off the clock</p>
				<h2 class="sec-title">when i'm not at my desk.</h2>
				<p class="m-0 text-[17px] leading-[1.65] text-mut">probably gaming, bothering one of my cats, or three wikipedia tabs deep into something i'll forget by tomorrow.</p>
			</section>

			<section id="hi" class="sec">
				<p class="lab">05 · say hello</p>
				<h2 class="sec-title">the inbox is open.</h2>
				<p class="m-0 text-[17px] leading-[1.65] text-mut">got a project, a question, or just want to say hey? i read every message and reply personally.</p>
				<SiteContact />
				<div class="mt-5 flex flex-wrap gap-x-3 gap-y-1 items-center">
					<button v-if="!mailShown" class="btn-ghost" type="button" @click="showMail">or show my email</button>
					<span v-else class="flex flex-wrap items-center gap-x-3.5 gap-y-2.5">
						<a ref="mailLink" class="font-head font-semibold text-[22px] leading-[normal] text-acc" :href="`mailto:${LINKS.email}`">{{ LINKS.email }}</a>
						<button class="btn-ghost" type="button" @click="copy">{{ copied }}</button>
					</span>
					<span class="flex flex-wrap gap-x-[18px] gap-y-0">
						<a
							v-for="l in SOCIAL"
							:key="l.label"
							class="py-3 text-[15px] text-mut hover:text-acc touch:px-2 touch:-mx-2"
							:href="l.href"
							target="_blank"
							rel="noopener"
							>{{ l.label }} ↗</a
						>
					</span>
				</div>
			</section>

			<footer class="mt-6 pt-6 pb-10 lt-md:pb-24 [border-top:1px_solid_var(--line)] flex flex-wrap justify-between gap-3 font-mono text-[13px] leading-[normal] text-mut">
				<span>designed &amp; built by me, somewhere in the netherlands.</span>
				<span class="flex flex-wrap items-center gap-x-5 gap-y-2">
					<span v-if="ui.luckyOut" class="flex items-center gap-2"
						><PixelCanvas class="w-[28px] h-[20px] [image-rendering:pixelated]" :kind="allStars() ? 'luckyking' : 'luckywalk'" :w="14" :h="10" aria-hidden="true" />lucky came too</span
					>
					<a href="#hello" class="py-1 hover:text-acc touch:py-3" @click="go">back to top ↑</a>
				</span>
			</footer>
		</main>
	</div>
</template>
