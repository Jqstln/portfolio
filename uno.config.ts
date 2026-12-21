import { defineConfig, presetWind3 } from "unocss";

// Tailwind-style classes. The colors and fonts come from the variables in main.css,
// so `text-acc` or `bg-panel` stay in step with the rest of the site.
// The room (pixel frames, text box, pc) is still plain css in main.css: too sprite-specific for classes.
export default defineConfig({
	presets: [presetWind3()],
	theme: {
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
		// the site's own breakpoints: lt-xs = 400px and smaller, lt-sm = 520, lt-md = 560
		breakpoints: {
			xs: "401px",
			sm: "521px",
			md: "561px",
		},
	},
	variants: [
		// touch: only on touch screens, where fingers need bigger targets than a mouse
		(matcher) =>
			matcher.startsWith("touch:")
				? { matcher: matcher.slice(6), parent: "@media (pointer: coarse)" }
				: matcher,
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
	},
});
