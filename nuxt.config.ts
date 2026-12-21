// https://nuxt.com/docs/api/configuration/nuxt-config
import { definePerson } from "nuxt-schema-org/schema";

// Runs before the first paint: when the visitor lands in the room (not on the site after a
// refresh, or via an old /#section link), keep the site hidden until the game is ready,
// so it does not flash by. Gives up after 4s.
const ROOM_BOOT = `(function(){var h=location.hash.slice(1),v;try{v=sessionStorage.getItem("view")}catch(e){}if((h&&h!=="room")||v==="site")return;var d=document.documentElement;d.classList.add("room-boot");setTimeout(function(){d.classList.remove("room-boot")},4000)})()`;

export default defineNuxtConfig({
	compatibilityDate: "2025-07-15",
	devtools: { enabled: true },
	ssr: true,
	modules: ["@nuxt/fonts", "@nuxtjs/seo", "@unocss/nuxt"],
	css: ["~/assets/css/main.css"],
	ogImage: { zeroRuntime: true },
	// og: tags are enough; X reads those too (twitter:card is deprecated in unhead)
	seo: { automaticTwitterTags: false },
	nitro: {
		prerender: {
			autoSubfolderIndex: false,
			crawlLinks: true,
			routes: ["/", "/sitemap.xml", "/robots.txt"],
		},
	},
	vite: {
		optimizeDeps: {
			include: ["@vue/devtools-core", "@vue/devtools-kit"],
		},
	},
	fonts: {
		defaults: { weights: [400], styles: ["normal"], subsets: ["latin"] },
		// global: the css reaches these through custom properties, which the scanner can't follow
		families: [
			{
				name: "Bricolage Grotesque",
				weights: ["500 800"],
				global: true,
				providerOptions: {
					google: { experimental: { variableAxis: { opsz: [["12", "96"]] } } },
				},
			},
			{ name: "Geist", weights: [400, 500, 600], global: true },
			{ name: "Geist Mono", weights: [400, 500], global: true },
			{ name: "Pixelify Sans", weights: [400, 500, 600], global: true },
		],
	},
	site: {
		url: "https://justinnn.dev",
		name: "Justinnn",
		description:
			"Self-taught web developer & designer from the Netherlands. Walk around my room, pet my cat Lucky, or go straight to my work.",
		defaultLocale: "en",
		trailingSlash: false,
		indexable: true,
	},
	schemaOrg: {
		identity: definePerson({
			name: "Justin",
			url: "https://justinnn.dev",
			image: "https://justinnn.dev/img/profile.png",
			jobTitle: "Web Developer & Designer",
			description: "Self-taught web developer from the Netherlands.",
			sameAs: [
				"https://github.com/Jqstln",
				"https://www.linkedin.com/in/justinharing/",
			],
		}),
	},
	sitemap: {
		autoLastmod: true,
		defaults: {
			changefreq: "weekly",
			priority: 0.7,
		},
	},
	linkChecker: {
		enabled: true,
	},
	robots: {
		blockNonSeoBots: true,
		blockAiBots: true,
	},
	app: {
		head: {
			htmlAttrs: { lang: "en" },
			link: [
				{
					rel: "icon",
					type: "image/png",
					sizes: "96x96",
					href: "/favicon-96x96.png",
				},
				{ rel: "shortcut icon", href: "/favicon.ico" },
				{
					rel: "apple-touch-icon",
					sizes: "180x180",
					href: "/apple-touch-icon.png",
				},
				{ rel: "manifest", href: "/site.webmanifest" },
			],
			script: [
				{
					key: "room-boot",
					innerHTML: ROOM_BOOT,
					tagPosition: "head",
					tagPriority: "critical",
				},
			],
			meta: [
				{ name: "apple-mobile-web-app-title", content: "Justinnn" },
				{ name: "theme-color", content: "#15130f" },
			],
		},
	},
});
