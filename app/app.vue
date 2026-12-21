<script setup lang="ts">
useSeoMeta({
	title: "Justin · web developer & designer",
	description: "Self-taught web developer & designer from the Netherlands. Walk around my room, pet my cat Lucky, or go straight to my work.",
	ogTitle: "Justin · web developer & designer",
	ogDescription: "Walk around my pixel-art room, pet my cat Lucky, or go straight to my work.",
	ogImage: {
		url: "https://justinnn.dev/img/og.png",
		width: 1200,
		height: 630,
		type: "image/png",
		alt: "My pixel-art room: a desk with two monitors, a bed with Lucky the cat on it, and a text box that says hi.",
	},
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
