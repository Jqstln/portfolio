<script setup lang="ts">
// The game layer on top of the site. Client-only: the canvas engine needs a browser.
import { onBeforeUnmount, onMounted, ref } from "vue";
import { ACHIEVEMENTS } from "~/game/content";
import { createRoom } from "~/game/engine";
import { loadPets, room, showAchievements, toggleSound, ui } from "~/game/store";

const rootEl = ref<HTMLElement | null>(null);
const cv = ref<HTMLCanvasElement | null>(null);
const promptEl = ref<HTMLButtonElement | null>(null);
const doorEl = ref<HTMLElement | null>(null);
let game: ReturnType<typeof createRoom> | null = null;
let mq: MediaQueryList | null = null;
let offNav: (() => void) | undefined;
const router = useRouter();
const onMotion = (e: MediaQueryListEvent) => {
	ui.rm = e.matches;
};

onMounted(() => {
	mq = matchMedia("(prefers-reduced-motion: reduce)");
	ui.rm = mq.matches;
	mq.addEventListener?.("change", onMotion);
	ui.touch = matchMedia("(pointer: coarse)").matches;
	game = createRoom({ root: rootEl.value!, canvas: cv.value!, prompt: promptEl.value!, doorLab: doorEl.value! });
	offNav = router.afterEach(() => game?.afterNav());
	document.documentElement.classList.remove("room-boot");
	loadPets();
});
onBeforeUnmount(() => {
	mq?.removeEventListener?.("change", onMotion);
	offNav?.();
	game?.destroy();
});
</script>

<template>
	<div
		id="room"
		ref="rootEl"
		tabindex="-1"
		role="application"
		aria-label="Justin's room, a small game. Arrow keys or WASD to walk, E to look at things, walk through the door to open the portfolio."
		:hidden="ui.view !== 'room'"
		:class="{ busy: !!ui.dialog || ui.gb, signing: ui.gb, pc: ui.zoom }"
	>
		<canvas id="cv" ref="cv" aria-hidden="true" />
		<div class="hud hl"><span class="dot" />justin's room<span class="hlc"> · {{ ui.clock }}</span></div>
		<button class="hud hr" type="button" @click="room.enterSite(undefined, true)">skip to my site →</button>
		<div class="hud hb">
			<button type="button" @click="showAchievements">★ {{ ui.got.length }}/{{ ACHIEVEMENTS.length }}</button>
			<button type="button" :aria-pressed="ui.sound" @click="toggleSound">sound: {{ ui.sound ? "on" : "off" }}</button>
		</div>
		<div class="ach px" :class="{ on: ui.toastOn }" aria-live="polite">
			<i aria-hidden="true">★</i><span><b>achievement</b>{{ ui.toast }}</span>
		</div>
		<span ref="doorEl" class="tag dl px" hidden>my portfolio ↑</span>
		<button ref="promptEl" class="tag pr px" type="button" tabindex="-1" hidden />
		<RoomTextbox />
		<RoomGuestbook v-if="ui.gb" />
		<Transition name="os">
			<RoomPc v-if="ui.pc" />
		</Transition>
	</div>
</template>
