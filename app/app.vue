<script setup lang="ts">
useSeoMeta({
	title: "Justin · web developer & designer",
	description: "Self-taught web developer & designer from the Netherlands. Walk around my room, pet my cat Lucky, or go straight to my work.",
	ogTitle: "Justin · web developer & designer",
	ogDescription: "Walk around my pixel-art room, pet my cat Lucky, or go straight to my work.",
});
useHead({ titleTemplate: "%s" });
</script>

<template>
	<div>
		<ClientOnly>
			<RoomLayer />
		</ClientOnly>
		<SiteMain />
	</div>
</template>
