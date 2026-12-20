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
	<div v-if="d && page" :key="d.id" class="tb px in" :class="{ done: d.done, choose: isChoosing }" @click="advance">
		<PixelCanvas v-if="page.w" :key="page.w" class="face" :kind="page.w" aria-hidden="true" />
		<div class="tbm">
			<span v-if="page.w" class="who px">{{ page.w }}</span>
			<p class="tbt" aria-hidden="true">{{ d.text }}</p>
			<div v-if="isChoosing" ref="choiceEl" class="ch">
				<button v-for="(c, i) in d.choices" :key="i" type="button" class="px" @click.stop="choose(c)">{{ c.l }}</button>
			</div>
		</div>
		<span class="nx" aria-hidden="true">▼</span>
	</div>
	<span class="sr" aria-live="polite">{{ srText }}</span>
</template>
