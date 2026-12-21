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

// the classes the fields and buttons share
const label = "flex flex-col gap-1.5 text-[15px] text-[#c9c0ae]";
const input =
	"py-2 px-2.5 [border:0] rounded-none [box-shadow:0_0_0_3px_#3d362c] focus:[box-shadow:0_0_0_3px_var(--acc)] bg-[#0f0d0a] text-[#f3ecdf] font-px font-normal text-[18px] leading-[1.35] resize-none [outline:none] focus-visible:[outline:none]";
const button =
	"px pix-btn pt-[9px] px-3.5 pb-2.5 touch:pt-[13px] touch:pb-[14px] text-[17px] hover:[--f:#f3ecdf] hover:text-[#1b1712] disabled:opacity-60 disabled:cursor-default";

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
	<form
		class="px absolute left-1/2 top-1/2 z-6 flex flex-col gap-3 w-[min(520px,calc(100%-40px))] max-h-[calc(100%-40px)] overflow-auto pt-5 px-[22px] pb-4 [transform:translate(-50%,-50%)] text-[#f3ecdf] font-px font-normal text-[17px] leading-[1.4]"
		novalidate
		aria-label="Sign the guestbook"
		@submit.prevent="submit"
	>
		<p class="m-0 font-semibold text-[22px] text-acc">sign my guestbook</p>
		<label :class="label">name<input ref="nameEl" v-model="name" :class="input" name="name" maxlength="24" autocomplete="nickname" spellcheck="false" /></label>
		<label :class="label">message<textarea v-model="message" :class="input" name="message" maxlength="140" rows="3" /></label>
		<div class="flex justify-between gap-3 text-[14px] text-[#a9a191]">
			<span>{{ message.length }}/140</span><span :class="check.state.value === 'ok' && 'text-ok'">{{ tsLabel }}</span>
		</div>
		<label class="hp" :class="label" aria-hidden="true">website<input v-model="website" :class="input" name="website" tabindex="-1" autocomplete="off" /></label>
		<p class="m-0 min-h-[1.3em] text-[15px] text-bad [&:empty]:min-h-0 [&:empty]:-mt-3" role="alert">{{ error }}</p>
		<div class="flex justify-end gap-3.5">
			<button type="button" class="pix-alt" :class="button" @click="closeGuestbook">cancel</button>
			<button type="submit" class="pix-go" :class="button" :disabled="sending">{{ sending ? "sending…" : "sign" }}</button>
		</div>
		<p class="m-0 text-[13px] text-[#8f8676]">no links · 140 characters max · i check every message before it shows up</p>
	</form>
</template>
