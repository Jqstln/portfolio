import { defineConfig, presetWind3 } from "unocss";

// Tailwind-style classes. The colors and fonts come from the variables in base.css,
// so `text-acc` or `bg-panel` stay in step with the rest of the site.
// base.css only holds what can't be a class: the variables, the reset and the states the engine puts on <html>/<body>.
export default defineConfig({
	presets: [presetWind3()],
	// the pixel frame first, so any class like `pix-go` or [--f:...] wins over its defaults
	layers: { room: -20 },
	rules: [
		// the room's pixel frame: --f is the fill, --b the border; the corners stay notched like a sprite.
		// as its own rule, `px` also stops meaning padding-x (that would give it 1rem side padding)
		[
			"px",
			{
				"--f": "#1b1712",
				"--b": "#efe6d6",
				background: "var(--f)",
				"box-shadow": [
					"0 -3px 0 0 var(--f)",
					"0 3px 0 0 var(--f)",
					"-3px 0 0 0 var(--f)",
					"3px 0 0 0 var(--f)",
					"0 -6px 0 0 var(--b)",
					"0 6px 0 0 var(--b)",
					"-6px 0 0 0 var(--b)",
					"6px 0 0 0 var(--b)",
					"-3px -3px 0 0 var(--b)",
					"3px -3px 0 0 var(--b)",
					"-3px 3px 0 0 var(--b)",
					"3px 3px 0 0 var(--b)",
				].join(","),
			},
			{ layer: "room" },
		],
	],
	theme: {
		// animate-fi: the site fading in; animate-tbin: the text box popping up; animate-bob: its ▼
		animation: {
			keyframes: {
				fi: "{from{opacity:0}to{opacity:1}}",
				tbin: "{from{opacity:0;transform:translate(-50%,10px)}to{opacity:1;transform:translate(-50%,0)}}",
				bob: "{50%{transform:translateY(3px)}}",
			},
			durations: { fi: "0.5s", tbin: "0.18s", bob: "0.7s" },
			timingFns: { fi: "ease", tbin: "steps(3)", bob: "steps(2)" },
			counts: { bob: "infinite" },
			properties: { fi: { "animation-fill-mode": "both" }, tbin: { "animation-fill-mode": "both" } },
		},
		colors: {
			bg: "var(--bg)",
			panel: "var(--panel)",
			line: "var(--line)",
			ink: "var(--ink)",
			mut: "var(--mut)",
			chip: "var(--chip)",
			acc: "var(--acc)",
			ring: "var(--ring)",
			ok: "var(--ok)",
			bad: "var(--bad)",
		},
		fontFamily: {
			sans: "Geist, system-ui, sans-serif",
			mono: "var(--mono)",
			head: "var(--head)",
			px: "var(--px)",
		},
		// the site's own breakpoints: lt-xs = 400px and smaller, lt-sm = 520, lt-md = 560, lt-lg = 680
		breakpoints: {
			xs: "401px",
			sm: "521px",
			md: "561px",
			lg: "681px",
		},
	},
	variants: [
		// touch: only on touch screens, where fingers need bigger targets than a mouse
		// phone: a phone either way up (narrow, or held sideways); short: only held sideways
		(matcher) => {
			const media: Record<string, string> = {
				"touch:": "@media (pointer: coarse)",
				"phone:": "@media (max-width: 560px), (max-height: 480px)",
				"short:": "@media (max-height: 480px)",
			};
			const hit = Object.keys(media).find((p) => matcher.startsWith(p));
			return hit ? { matcher: matcher.slice(hit.length), parent: media[hit] } : matcher;
		},
	],
	shortcuts: {
		// the narrow column everything sits in
		col: "max-w-[760px] mx-auto px-6 lt-xs:px-4",
		// a section and its numbered mono label + big heading
		sec: "py-12 [outline:none]",
		lab: "m-0 font-mono text-[13px] leading-[normal] text-acc",
		"sec-title": "mt-2 mb-7 font-bold text-[36px] tracking-[-0.03em] leading-[1.1]",
		// small grey mono text
		meta: "m-0 font-mono text-[13px] leading-[normal] text-mut",
		// a thin card border
		edge: "border border-solid border-line",
		// contact form fields
		field: "flex flex-col gap-2 font-mono text-[13px] leading-[normal] text-mut",
		"field-in":
			"font-sans font-normal text-[16px] leading-[1.5] text-ink bg-[rgba(29,26,22,0.6)] edge rounded-[14px] px-3.5 py-3 resize-y [transition:border-color_0.2s] focus:[outline:none] focus:border-acc",
		// buttons
		"btn-base": "py-0 rounded-[14px] font-sans font-semibold text-[15px] leading-[normal] cursor-pointer disabled:opacity-60 disabled:cursor-default",
		btn: "btn-base min-h-12 px-[22px] [border:0] bg-acc text-bg",
		"btn-ghost": "btn-base min-h-11 px-3.5 bg-transparent edge text-ink hover:border-acc",
		// the little green "i'm here" dot (the room's name tag, "open to freelance" on the site)
		dot: "flex-none inline-block w-2 h-2 rounded-[50%] bg-ok",
		// hidden from sight but read by screen readers
		sr: "absolute w-px h-px overflow-hidden [clip:rect(0_0_0_0)] whitespace-nowrap",
		// the honeypot field: invisible to people, irresistible to bots
		hp: "!absolute left-[-9999px] w-px h-px overflow-hidden",
		// colors for the pixel frame (the px rule above): --f is the fill, --b the border
		"pix-go": "[--f:var(--acc)] [--b:#1b1712] text-[#1b1712]",
		"pix-alt": "[--f:#2e281f] [--b:#5a4f40] text-[#f3ecdf]",
		// a pixel button (with .px on it); the size and colors come from the component
		"pix-btn": "m-1.5 [border:0] font-px font-medium leading-none cursor-pointer",
		// the dark pills over the room (name + clock, skip, achievements + sound)
		hud: "absolute py-2 px-3 rounded-xl edge bg-[rgba(21,19,15,0.84)] font-mono font-medium text-[13px] leading-[1.3] text-ink [transition:opacity_0.3s] motion-reduce:[transition:none]",
		// a label in the room (the door, the "[e] look" prompt); put .px on the element too
		tag: "absolute pt-1 px-2 pb-[5px] [border:0] font-px font-medium text-[15px] leading-none whitespace-nowrap [transition:opacity_0.2s] motion-reduce:[transition:none]",
	},
});
