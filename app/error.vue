<script setup lang="ts">
import type { NuxtError } from "#app";

const props = defineProps<{ error: NuxtError }>();
const code = computed(() => props.error.statusCode ?? 500);
const lost = computed(() => code.value === 404);
useHead({ title: lost.value ? "this room doesn't exist" : "something broke", titleTemplate: "%s · Justin" });
const home = () => clearError({ redirect: "/" });
</script>

<template>
	<main class="col min-h-[100dvh] flex flex-col justify-center gap-0 py-16">
		<p class="lab">{{ code }}</p>
		<h1 class="mt-2 font-bold text-[clamp(36px,6vw,52px)] leading-[1.05] tracking-[-0.035em]">{{ lost ? "this room doesn't exist." : "something broke." }}</h1>
		<p class="mt-4 mb-0 text-[17px] leading-[1.65] text-mut">{{ lost ? "you walked through a door that leads nowhere. lucky is confused too." : "not your fault. give it a second and try again?" }}</p>
		<button class="btn mt-7 self-start inline-flex items-center" type="button" @click="home">back to my room</button>
	</main>
</template>
