// Everything Justin says, in one place: the site and the room both read from here.

export interface Project {
	name: string;
	url?: string;
	desc: string;
	stack: string[];
	color: string;
	ended?: string | true;
}

export const PROJECTS: Project[] = [
	{
		name: "ChargeBuddies",
		url: "https://chargebuddies.nl/",
		desc: "rent portable chargers on the go. real-time station availability, stripe payments and an operator dashboard.",
		stack: ["Next.js", "React", "Stripe", "PostgreSQL", "Tailwind"],
		color: "#5fd38a",
	},
	{
		name: "Ferry tracker",
		desc: "a live tracker for a car ferry near rotterdam: where it is right now and every trip it makes, from ais signals my own collector stores.",
		stack: ["PHP", "AIS", "Leaflet", "MySQL"],
		color: "#5fb0d3",
	},
	{
		name: "Weather",
		desc: "the weather around rotterdam: knmi measurements, rain for the next two hours and a 48-hour forecast. it installs like an app.",
		stack: ["PHP", "KNMI", "Open-Meteo", "MySQL"],
		color: "#f5d76e",
	},
	{
		name: "ARC8",
		desc: "a discord game bot with mini-games, leaderboards and a stripe-powered premium tier.",
		stack: ["Node.js", "Discord.js", "MariaDB", "Stripe"],
		color: "#a98bff",
		ended: "2026",
	},
	{
		name: "OaseMC",
		url: "https://oasemc.nl/",
		desc: "the friendliest minecraft server in nl & be. custom plugins, a bungeecord proxy and an active community.",
		stack: ["Java", "Spigot", "MySQL", "BungeeCord"],
		color: "#8cc76a",
		ended: true,
	},
	{
		name: "SpectrumSpark",
		url: "https://spectrumspark.org/",
		desc: "a platform for neurodiverse minds: resources, tools and a welcoming community space.",
		stack: ["Vue.js", "Node.js", "Tailwind", "Figma"],
		color: "#f0b46a",
	},
];

export const EXPERIENCE = [
	{
		when: "2023 — 2026",
		title: "co-founder & developer · SpectrumSpark",
		desc: "i own the front-end: design system, accessibility audits and the component library.",
		now: true,
	},
	{
		when: "2024 — 2025",
		title: "co-founder · M1dnght Development",
		desc: "a tiny dev collective with a friend. discord bots, dashboards and tooling for clients.",
	},
	{
		when: "2020 — 2024",
		title: "developer · Devolvex, LLC",
		desc: "my first real gig, at 16. minecraft plugins in java, then bots, apis and sites. learned to never deploy on a friday.",
	},
];

export const TOOLS = [
	{ k: "build", v: "TypeScript · Vue 3 · Nuxt 4 · Node.js" },
	{ k: "data", v: "PostgreSQL · MariaDB · MySQL" },
	{ k: "design", v: "Figma · Tailwind CSS · accessibility" },
	{ k: "ship", v: "Docker · Stripe · Discord.js" },
];

export const LINKS = {
	email: "hello@justinnn.dev",
	github: "https://github.com/Jqstln",
	linkedin: "https://www.linkedin.com/in/justinharing/",
	x: "https://x.com/Jqstln",
};

export const LINES = {
	introKeys: "walk with wasd or the arrow keys, and press e to look at stuff.",
	introTouch: "tap the floor to walk around, and tap things to look at them.",
	tower: [
		"my pc. red fans, because red fans make it faster.",
		"(they do not make it faster.)",
	],
	shelf: [
		"plants i somehow keep alive, tiny dutch houses and a minecraft fox.",
		"minecraft is where it all started. i wrote my first plugin at 14 and never really stopped.",
	],
	bed: [
		"my bed. sage green duvet, officially lucky approved.",
		"i would sleep more if wikipedia did not exist.",
	],
	underBed: [
		"under the bed: a dalmatian plushie, some cables and a box of things i might need one day.",
		"also lucky's secret hideout, apparently.",
	],
	wardrobe: [
		"no clothes in here. just my loadout:",
		"typescript · vue · nuxt · next.js · node\ntailwind · postgres · java · figma",
	],
	coat: ["my cap and my bag.", "for the rare occasions i go outside."],
	board: ["my sticker board. every star you find in here ends up on it."],
	trash: [
		"the bin. a few crumpled-up projects in here.",
		"they are not online anymore, but they taught me a lot.",
	],
	mugDay: ["coffee. my third today.", "(it is my fifth.)"],
	mugNight: ["an energy drink. it is late, so this is fine.", "(this is not fine.)"],
	bowl: ["lucky's bowl. empty, as always, according to lucky."],
	bowlFull: ["lucky's bowl. still full, somehow."],
	shelfFox: ["the minecraft fox is on the floor again.", "i wonder who did that."],
};

/** [key, name, hint]: the hint shows on the sticker sheet until you have it */
export const ACHIEVEMENTS: [string, string, string][] = [
	["cat", "cat person", "pet lucky a few times"],
	["nosy", "nosy", "look at everything"],
	["led", "electrician", "every colour of the lights"],
	["sun", "let there be light", "something with the curtains"],
	["hack", "hacker", "the terminal knows things"],
	["owl", "night owl", "visit very late at night"],
	["call", "here, kitty", "call lucky by name"],
	["disco", "disco", "a very old cheat code"],
	["sign", "left your mark", "sign the guestbook"],
	["dig", "digging", "look in the bin"],
	["food", "dinner time", "fill lucky's bowl"],
	["ride", "along for the ride", "take lucky with you"],
];

// Shown only in development, when the PHP api is not running.
export const MOCK_GUESTBOOK = [
	{
		name: "noor",
		message: "lucky is clearly the real ceo here.",
		ago: "2 days ago",
	},
	{
		name: "sander",
		message: "found the terminal. sudo did not work. 10/10.",
		ago: "3 days ago",
	},
	{
		name: "mila",
		message: "your desk is cleaner than mine and i hate that.",
		ago: "last week",
	},
];
