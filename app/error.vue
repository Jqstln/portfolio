<script setup lang="ts">
import type { NuxtError } from "#app";

const props = defineProps<{ error: NuxtError }>();
const code = computed(() => props.error.statusCode ?? 500);
const lost = computed(() => code.value === 404);
useHead({ title: lost.value ? "this room doesn't exist" : "something broke", titleTemplate: "%s · Justin" });
const home = () => clearError({ redirect: "/" });
</script>

<template>
	<main class="col err">
		<p class="lab">{{ code }}</p>
		<h1>{{ lost ? "this room doesn't exist." : "something broke." }}</h1>
		<p class="mut">{{ lost ? "you walked through a door that leads nowhere. lucky is confused too." : "not your fault. give it a second and try again?" }}</p>
		<button class="btn" type="button" @click="home">back to my room</button>
	</main>
</template>
