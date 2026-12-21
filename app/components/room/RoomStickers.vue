<script setup lang="ts">
// The sticker sheet: every star in the room, with a hint for the ones you have not found yet.
import { computed, onMounted, ref } from "vue";
import { ACHIEVEMENTS } from "~/game/content";
import { allStars, closeStickers, ui } from "~/game/store";

const closeEl = ref<HTMLButtonElement | null>(null);
const list = computed(() =>
	ACHIEVEMENTS.map(([k, name, hint]) => {
		const got = ui.got.includes(k);
		return { k, got, name: got ? name : "???", hint: got ? "got it" : hint };
	}),
);

onMounted(() => closeEl.value?.focus({ preventScroll: true }));
</script>

<template>
	<section
		class="px absolute left-1/2 top-1/2 z-6 flex flex-col w-[min(720px,calc(100%-32px))] max-h-[calc(100%-32px)] [transform:translate(-50%,-50%)] text-[#f3ecdf] font-px font-normal text-[16px] leading-[1.35]"
		role="dialog"
		aria-modal="true"
		aria-labelledby="stickers-title"
	>
		<div class="flex items-center justify-between gap-2 py-1.5 pr-1.5 pl-3.5 bg-acc text-[#1b1712] font-semibold">
			<h2 id="stickers-title" class="m-0 text-[17px] font-semibold">stickers · {{ ui.got.length }}/{{ ACHIEVEMENTS.length }}</h2>
			<button ref="closeEl" type="button" class="w-11 h-9 grid place-items-center py-0 [border:0] bg-[#1b1712] text-acc [font:inherit] cursor-pointer focus-visible:[outline:2px_solid_#1b1712] focus-visible:[outline-offset:2px]" aria-label="close the sticker sheet" @click="closeStickers">×</button>
		</div>
		<ul class="m-0 p-4 grid grid-cols-[repeat(4,minmax(0,1fr))] lt-md:grid-cols-[repeat(3,minmax(0,1fr))] lt-xs:grid-cols-[repeat(2,minmax(0,1fr))] gap-2.5 list-none overflow-auto">
			<li v-for="s in list" :key="s.k" class="flex flex-col items-center gap-1.5 py-3 px-1.5 text-center bg-[#241f18]">
				<span
					class="w-11 h-11 grid place-items-center text-[22px]"
					:class="s.got ? 'bg-acc text-[#1b1712] [box-shadow:0_0_0_2px_#3d362c]' : 'bg-[#14110d] text-[#6b5f4c] [box-shadow:0_0_0_2px_#3d362c]'"
					aria-hidden="true"
					>{{ s.got ? "★" : "?" }}</span
				>
				<span class="font-semibold" :class="s.got ? 'text-[#f3ecdf]' : 'text-[#9a907e]'"><span class="sr">{{ s.got ? "found: " : "not found yet: " }}</span>{{ s.name }}</span>
				<span class="text-[13px] leading-[1.3] text-[#a9a191]">{{ s.hint }}</span>
			</li>
		</ul>
		<p class="m-0 px-4 pb-4 text-[14px] text-[#c9c0b0]">
			{{ allStars() ? "all of them! lucky wears a crown now. you earned it, lucky did not." : "find them all and lucky gets a crown." }}
		</p>
	</section>
</template>
