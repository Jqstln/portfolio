<script setup lang="ts">
// The RPG text box: typewriter text, a name tag, a portrait and choices.
import { computed, nextTick, ref, watch } from "vue";
import { advance, choose, choosing, ui } from "~/game/store";

const d = computed(() => ui.dialog);
const page = computed(() => (d.value ? d.value.pages[d.value.i]! : null));
const isChoosing = computed(() => !!d.value && choosing());
const srText = computed(() => (page.value ? (page.value.w ? `${page.value.w}: ` : "") + page.value.t : ""));
const choiceEl = ref<HTMLElement | null>(null);

watch(isChoosing, async (on) => {
	if (!on) return;
	await nextTick();
	choiceEl.value?.querySelector<HTMLButtonElement>("button")?.focus({ preventScroll: true });
});
</script>

<template>
	<!-- .tb and .ch are hooks: the engine looks up ".tb .ch button" for the arrow keys -->
	<div
		v-if="d && page"
		:key="d.id"
		class="tb px absolute left-1/2 bottom-7 z-5 flex gap-[18px] items-start w-[min(700px,calc(100%-44px))] pt-[18px] px-5 pb-4 [transform:translateX(-50%)] text-[#f3ecdf] font-px font-normal text-[20px] leading-[1.45] cursor-pointer select-none animate-tbin motion-reduce:animate-none phone:bottom-5 phone:gap-3 phone:w-[calc(100%-32px)] phone:pt-4 phone:px-3.5 phone:pb-3.5 phone:text-[17px]"
		@click="advance"
	>
		<PixelCanvas v-if="page.w" :key="page.w" class="flex-none w-16 h-16 phone:w-11 phone:h-11 [image-rendering:pixelated] bg-[#2a2620] [box-shadow:0_0_0_3px_#3d362c]" :kind="page.w" aria-hidden="true" />
		<div class="flex-1">
			<span v-if="page.w" class="px pix-go absolute -top-6 left-[18px] pt-1 px-2.5 pb-[5px] font-semibold text-[15px] leading-none tracking-[0.04em]">{{ page.w }}</span>
			<p class="m-0 min-h-[58px] phone:min-h-[50px] whitespace-pre-line" aria-hidden="true">{{ d.text }}</p>
			<div v-if="isChoosing" ref="choiceEl" class="ch flex flex-wrap gap-y-3 gap-x-4 mt-2 mb-1">
				<button
					v-for="(c, i) in d.choices"
					:key="i"
					type="button"
					class="px pix-btn pix-alt pt-2 px-3 pb-[9px] touch:pt-[13px] touch:pb-[14px] text-[17px] hover:pix-go focus-visible:pix-go focus-visible:[outline:none]"
					@click.stop="choose(c)"
				>{{ c.l }}</button>
			</div>
		</div>
		<span class="absolute right-4 bottom-2 text-[14px] text-acc animate-bob motion-reduce:animate-none" :class="d.done && !isChoosing ? 'opacity-100' : 'opacity-0'" aria-hidden="true">▼</span>
	</div>
	<span class="sr" aria-live="polite">{{ srText }}</span>
</template>
