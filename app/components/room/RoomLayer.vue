<script setup lang="ts">
// The game layer on top of the site. Client-only: the canvas engine needs a browser.
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { ACHIEVEMENTS } from "~/game/content";
import { createRoom } from "~/game/engine";
import { loadPets, loadTemp, room, showAchievements, toggleSound, ui } from "~/game/store";

const rootEl = ref<HTMLElement | null>(null);
const cv = ref<HTMLCanvasElement | null>(null);
const promptEl = ref<HTMLButtonElement | null>(null);
const doorEl = ref<HTMLElement | null>(null);
let game: ReturnType<typeof createRoom> | null = null;
let mq: MediaQueryList | null = null;
let offNav: (() => void) | undefined;
const router = useRouter();

// hidden but still there, so it fades: the hud steps aside for the pc, and on a phone held sideways for the guestbook form too
const off = "opacity-0 pointer-events-none";
const hudOff = computed(() => (ui.zoom ? off : ui.gb ? "short:opacity-0 short:pointer-events-none" : ""));
const hudBtn = "min-h-9 touch:min-h-11 py-0 px-2.5 [border:0] rounded-lg [background:none] text-ink [font:inherit] cursor-pointer hover:text-acc";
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
	loadTemp();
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
		class="fixed inset-0 z-30 overflow-hidden bg-[#07080c] [outline:none] [-webkit-tap-highlight-color:transparent]"
		:hidden="ui.view !== 'room'"
	>
		<!-- the engine adds .zoom while the camera flies into the monitor -->
		<canvas
			id="cv"
			ref="cv"
			class="block w-full h-full origin-top-left [image-rendering:pixelated] cursor-pointer touch-manipulation [&.zoom]:[transition:transform_0.8s_cubic-bezier(0.65,0,0.25,1)] motion-reduce:[&.zoom]:[transition:none]"
			aria-hidden="true"
		/>
		<div class="hud top-3.5 left-3.5 flex items-center gap-2 pointer-events-none" :class="hudOff">
			<span class="dot" />justin's room<span class="max-[420px]:hidden"> · {{ ui.clock }}</span>
		</div>
		<button class="hud top-3.5 right-3.5 min-h-11 cursor-pointer hover:border-acc hover:text-acc" :class="hudOff" type="button" @click="room.enterSite(undefined, true)">skip to my site →</button>
		<div class="hud bottom-3.5 right-3.5 flex gap-1.5 p-1" :class="[hudOff, (ui.dialog || ui.gb || ui.stickers) && off]">
			<button :class="hudBtn" type="button" @click="showAchievements">★ {{ ui.got.length }}/{{ ACHIEVEMENTS.length }}</button>
			<button :class="hudBtn" type="button" :aria-pressed="ui.sound" @click="toggleSound">sound: {{ ui.sound ? "on" : "off" }}</button>
		</div>
		<div
			class="px absolute left-1/2 top-[18px] z-7 flex gap-3 items-center pt-2.5 px-4 pb-[11px] font-px font-normal text-[16px] leading-[1.25] text-[#f3ecdf] whitespace-nowrap pointer-events-none [transition:transform_0.35s_cubic-bezier(0.3,1.4,0.5,1)] motion-reduce:[transition:none]"
			:class="ui.toastOn ? '[transform:translate(-50%,0)]' : '[transform:translate(-50%,-160%)]'"
			aria-live="polite"
		>
			<i class="not-italic text-[24px] text-acc" aria-hidden="true">★</i><span><b class="block font-semibold text-acc">achievement</b>{{ ui.toast }}</span>
		</div>
		<!-- the engine places these two, shows and hides them, and fills the prompt (with a <kbd> for the key) -->
		<span ref="doorEl" class="tag px [--f:#1b1712] [--b:#5a4630] text-acc pointer-events-none [transform:translate(-50%,0)]" :class="ui.zoom && off" hidden>my portfolio ↑</span>
		<button
			ref="promptEl"
			class="tag px pix-go cursor-pointer [transform:translate(-50%,-100%)] [&_kbd]:inline-block [&_kbd]:mr-1.5 [&_kbd]:py-0 [&_kbd]:px-1 [&_kbd]:[font:inherit] [&_kbd]:bg-[#1b1712] [&_kbd]:text-acc"
			:class="ui.zoom && off"
			type="button"
			tabindex="-1"
			hidden
		/>
		<RoomTextbox />
		<RoomGuestbook v-if="ui.gb" />
		<RoomStickers v-if="ui.stickers" />
		<Transition enter-active-class="[transition:opacity_0.22s] motion-reduce:[transition:none]" leave-active-class="[transition:opacity_0.22s] motion-reduce:[transition:none]" enter-from-class="opacity-0" leave-to-class="opacity-0">
			<RoomPc v-if="ui.pc" />
		</Transition>
	</div>
</template>
