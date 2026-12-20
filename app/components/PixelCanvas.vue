<script setup lang="ts">
// A tiny canvas with one of the pixel drawings from game/pixels.ts (icons, portraits, the door).
import { onMounted, ref, watch } from "vue";
import { paint } from "~/game/pixels";

const props = withDefaults(defineProps<{ kind: string; color?: string; w?: number; h?: number }>(), { color: undefined, w: 16, h: 16 });
const cv = ref<HTMLCanvasElement | null>(null);
const draw = () => paint(cv.value, props.kind, props.color);
onMounted(draw);
watch(() => [props.kind, props.color], draw);
</script>

<template>
	<canvas ref="cv" :width="w" :height="h" />
</template>
