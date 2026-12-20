<script setup lang="ts">
// Sign the guestbook. Every message waits for Justin's approval before anyone else sees it.
import { computed, onMounted, ref } from "vue";
import { ach, ApiError, api, cleanLine, closeGuestbook, hasLink, say, ui } from "~/game/store";

const name = ref("");
const message = ref("");
const website = ref("");
const error = ref("");
const sending = ref(false);
const nameEl = ref<HTMLInputElement | null>(null);
const check = useSpamCheck();

const tsLabel = computed(() => ({ idle: "", checking: "◌ spam check…", ok: "✓ spam check done", error: "✕ spam check failed" })[check.state.value]);

onMounted(() => {
	nameEl.value?.focus({ preventScroll: true });
	check.start();
});

function done(n: string, m: string) {
	ui.mine = { name: n, message: m, ago: "", pending: true };
	closeGuestbook();
	ach("sign");
	say([`thanks, ${n}!`, "your message is waiting for approval. i read every one before it shows up."]);
}
async function submit() {
	if (sending.value) return;
	const n = cleanLine(name.value);
	const m = cleanLine(message.value);
	const fail = (t: string) => {
		error.value = t;
	};
	if (website.value) return closeGuestbook();
	if (!n || n.length > 24) return fail("a name please, 24 characters max.");
	if (m.length < 3 || m.length > 140) return fail("a message please, 3 to 140 characters.");
	if (hasLink(`${n} ${m}`)) return fail("no links please. spam bots love those.");
	sending.value = true;
	error.value = "";
	try {
		await check.start(); // usually done already: it runs while you type
		if (check.state.value !== "ok") return fail("my spam check did not load. try reloading the page?");
		await api("guestbook.php", { name: n, message: m, website: website.value, ...(await check.fields()) });
		done(n, m);
	} catch (e) {
		// `nuxt dev` has no php: pretend it worked so the flow can be tested
		if (import.meta.dev && e instanceof ApiError && e.status === 0) {
			console.info("[dev] no php on localhost: the guestbook entry was not saved anywhere.");
			return done(n, m);
		}
		fail(e instanceof ApiError && e.status ? e.message : "the guestbook is not answering. try again later?");
		check.reset();
	} finally {
		sending.value = false;
	}
}
</script>

<template>
	<form class="gb px" novalidate aria-label="Sign the guestbook" @submit.prevent="submit">
		<p class="gbh">sign my guestbook</p>
		<label>name<input ref="nameEl" v-model="name" name="name" maxlength="24" autocomplete="nickname" spellcheck="false" /></label>
		<label>message<textarea v-model="message" name="message" maxlength="140" rows="3" /></label>
		<div class="gbf">
			<span>{{ message.length }}/140</span><span class="ts" :class="{ ok: check.state.value === 'ok' }">{{ tsLabel }}</span>
		</div>
		<label class="hp" aria-hidden="true">website<input v-model="website" name="website" tabindex="-1" autocomplete="off" /></label>
		<p class="gbe" role="alert">{{ error }}</p>
		<div class="gba">
			<button type="button" class="px alt" @click="closeGuestbook">cancel</button>
			<button type="submit" class="px go" :disabled="sending">{{ sending ? "sending…" : "sign" }}</button>
		</div>
		<p class="gbs">no links · 140 characters max · i check every message before it shows up</p>
	</form>
</template>
