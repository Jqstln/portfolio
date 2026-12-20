<script setup lang="ts">
// The portfolio behind the door. Server-rendered, so it also works for search engines and without the game.
import { nextTick, onBeforeUnmount, onMounted, ref } from "vue";
import { EXPERIENCE, LINKS, PROJECTS, TOOLS } from "~/game/content";
import { loadTemp, room, ui } from "~/game/store";

const top = ref<HTMLElement | null>(null);
const fabOn = ref(false);
const mailShown = ref(false);
const mailLink = ref<HTMLAnchorElement | null>(null);
const copied = ref("copy");
let io: IntersectionObserver | null = null;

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
	<div id="site" class="site">
		<header ref="top" class="top col">
			<button class="back" type="button" @click="room.showRoom()">
				<PixelCanvas class="door" kind="door" :w="9" :h="13" aria-hidden="true" /><span>back to my room</span>
			</button>
			<nav aria-label="Sections"><a href="#work" @click="go">work</a><a href="#story" @click="go">story</a><a href="#hi" @click="go">say hi</a></nav>
		</header>
		<button class="fab" :class="{ on: fabOn }" type="button" aria-label="Back to my room" :inert="fabOn ? undefined : true" @click="room.showRoom()">
			<PixelCanvas class="door" kind="door" :w="9" :h="13" aria-hidden="true" />
		</button>

		<main class="col">
			<section id="hello" class="hero">
				<div class="me">
					<PixelCanvas id="ava" kind="avatar" :w="24" :h="24" role="img" aria-label="Pixel-art Justin in a teal hoodie" />
					<span class="bubble">that's me, probably at 1am</span>
				</div>
				<h1 id="hi1" tabindex="-1">hey, i'm justin<span class="acc">.</span><br />i make things for the web.</h1>
				<p class="lead">self-taught developer &amp; designer from the netherlands. i wrote my first minecraft plugin at 14 and somehow never stopped.</p>
				<p class="mut">these days i build web apps, discord bots and anything else that scratches an itch. i care about code that's actually readable, and interfaces that don't make people squint.</p>
				<div class="status">
					<span><i class="dot" />open to freelance &amp; full-time</span>
					<span>rotterdam, netherlands · {{ ui.clock }} local<template v-if="ui.temp !== null"> · {{ ui.temp }}°C</template></span>
				</div>
			</section>

			<section id="work" class="sec">
				<p class="lab">01 · work</p>
				<h2>stuff i've made.</h2>
				<div class="list">
					<component :is="p.url ? 'a' : 'div'" v-for="p in PROJECTS" :key="p.name" class="proj" :href="p.url" :target="p.url && '_blank'" :rel="p.url && 'noopener'">
						<span class="ic" aria-hidden="true">{{ p.name[0] }}</span>
						<span class="tx">
							<b>{{ p.name }}<template v-if="p.url"> ↗</template></b>
							<span class="d">{{ p.desc }}</span>
							<span class="tags"><span v-for="t in tags(p.stack)" :key="t">{{ t }}</span></span>
						</span>
					</component>
				</div>
			</section>

			<section id="story" class="sec">
				<p class="lab">02 · so far</p>
				<h2>how i got here.</h2>
				<div class="tl">
					<div v-for="e in EXPERIENCE" :key="e.title" class="ev" :class="{ now: e.now }">
						<p class="when">{{ e.when }}</p>
						<h3>{{ e.title }}</h3>
						<p class="d">{{ e.desc }}</p>
					</div>
				</div>
			</section>

			<section id="tools" class="sec">
				<p class="lab">03 · good at</p>
				<h2>my toolbox.</h2>
				<div class="boxes">
					<div v-for="t in TOOLS" :key="t.k" class="box">
						<p class="k">{{ t.k }}</p>
						<p class="v">{{ t.v }}</p>
					</div>
				</div>
			</section>

			<section id="off" class="sec">
				<p class="lab">04 · off the clock</p>
				<h2>when i'm not at my desk.</h2>
				<p class="text">probably gaming, bothering one of my cats, or three wikipedia tabs deep into something i'll forget by tomorrow.</p>
			</section>

			<section id="hi" class="sec">
				<p class="lab">05 · say hello</p>
				<h2>the inbox is open.</h2>
				<p class="text">got a project, a question, or just want to say hey? i read every message and reply personally.</p>
				<SiteContact />
				<div class="cta">
					<button v-if="!mailShown" class="btn ghost" type="button" @click="showMail">or show my email</button>
					<span v-else class="mailbox">
						<a ref="mailLink" :href="`mailto:${LINKS.email}`">{{ LINKS.email }}</a>
						<button class="btn ghost" type="button" @click="copy">{{ copied }}</button>
					</span>
					<span class="links">
						<a :href="LINKS.github" target="_blank" rel="noopener">github ↗</a>
						<a :href="LINKS.linkedin" target="_blank" rel="noopener">linkedin ↗</a>
						<a :href="LINKS.x" target="_blank" rel="noopener">x ↗</a>
					</span>
				</div>
			</section>

			<footer class="foot">
				<span>designed &amp; built by me, somewhere in the netherlands.</span>
				<a href="#hello" @click="go">back to top ↑</a>
			</footer>
		</main>
	</div>
</template>
