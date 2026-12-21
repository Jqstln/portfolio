<script setup lang="ts">
// Contact form -> /api/contact.php -> an email to Justin. Spam checks: proof of work, honeypot,
// a time token and rate limits (see useSpamCheck and the php side). No third parties.
import { computed, ref } from "vue";
import { ApiError, api, cleanLine, cleanText, hasLink } from "~/game/store";

const name = ref("");
const email = ref("");
const message = ref("");
const website = ref("");
const sending = ref(false);
const note = ref("");
const tone = ref<"" | "ok" | "bad">("");
const check = useSpamCheck();

const hint = computed(() => note.value || (check.state.value === "error" ? "my spam check did not load. email me directly instead?" : "i usually reply within a day or two."));

/** Starts the spam check once someone actually uses the form. */
function arm() {
	check.start();
}
function say(t: string, kind: "" | "ok" | "bad" = "bad") {
	note.value = t;
	tone.value = kind;
}
async function send() {
	if (sending.value) return;
	arm();
	const n = cleanLine(name.value);
	const e = email.value.trim();
	const m = cleanText(message.value);
	if (!n || n.length > 80) return say("what's your name? (80 characters max)");
	if (e.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)) return say("that email doesn't look right.");
	if (m.length < 10) return say("a little more than that, please. 10 characters at least.");
	if (m.length > 4000) return say("that's a lot. 4000 characters max, please.");
	if (hasLink(n)) return say("no links in your name, please.");
	sending.value = true;
	say("sending…", "");
	try {
		await check.start(); // usually done already: it runs while you type
		if (check.state.value !== "ok") return say("my spam check did not load. email me directly instead?");
		await api("contact.php", { name: n, email: e, message: m, website: website.value, ...(await check.fields()) });
		sent();
	} catch (err) {
		// `nuxt dev` has no php, so nothing can be emailed: say so, and clear the form so the flow can be tested
		if (import.meta.dev && err instanceof ApiError && err.status === 0) {
			sent();
			say("dev: looks sent, but localhost has no php, so no email went out.", "ok");
		} else {
			say(err instanceof ApiError && err.status ? err.message : "couldn't send that. try again, or email me directly?");
			check.reset();
		}
	} finally {
		sending.value = false;
	}
}
function sent() {
	name.value = "";
	email.value = "";
	message.value = "";
	check.reset();
	say("sent! thanks, i'll get back to you soon.", "ok");
}
</script>

<template>
	<form class="mt-6 flex flex-col gap-3.5" novalidate aria-label="Send me a message" @submit.prevent="send" @focusin="arm">
		<div class="grid grid-cols-[1fr_1fr] gap-3.5 lt-md:grid-cols-[1fr]">
			<label class="field"><span>name</span><input v-model="name" class="field-in" name="name" autocomplete="name" maxlength="80" /></label>
			<label class="field"><span>email</span><input v-model="email" class="field-in" type="email" name="email" autocomplete="email" maxlength="254" /></label>
		</div>
		<label class="field"><span>message</span><textarea v-model="message" class="field-in" name="message" rows="5" maxlength="4000" /></label>
		<label class="hp" aria-hidden="true">website<input v-model="website" name="website" tabindex="-1" autocomplete="off" /></label>
		<div class="flex flex-wrap items-center gap-x-4 gap-y-2">
			<button class="btn" type="submit" :disabled="sending">{{ sending ? "sending…" : "send message" }}</button>
			<p class="meta" :class="tone === 'ok' ? 'text-ok' : tone === 'bad' ? 'text-bad' : ''" role="status">{{ hint }}</p>
		</div>
	</form>
</template>
