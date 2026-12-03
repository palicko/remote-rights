<script lang="ts">
	import EmptyState from '#lib/components/EmptyState.svelte';
	import { enhance } from '$app/forms';
	import Avatar from '#lib/components/Avatar.svelte';

	let { data, form } = $props();
	let confirming = $state<string | null>(null);
	let copied = $state(false);
	const inviteUrl = $derived(form && 'inviteUrl' in form ? form.inviteUrl : null);

	async function copy() {
		await navigator.clipboard.writeText(inviteUrl!);
		copied = true;
		setTimeout(() => (copied = false), 2000);
	}

	const share = () =>
		navigator
			.share({
				title: 'Remote Rights',
				text: 'Join me for movie nights on Remote Rights',
				url: inviteUrl!
			})
			.catch(() => {});
</script>

<svelte:head><title>Friends · Remote Rights</title></svelte:head>

<div class="px-4 py-6 sm:px-8">
	<h1 class="heading text-2xl">Friends</h1>

	<section class="mt-5 panel p-5">
		<h2 class="font-semibold text-brass-200">Invite a friend</h2>
		<p class="mt-1 text-sm text-paper-dim">
			Remote Rights is invite-only. A link works once and expires after {data.inviteDays} days.
		</p>
		{#if inviteUrl}
			<div class="mt-4 flex flex-col gap-2 sm:flex-row">
				<input
					readonly
					value={inviteUrl}
					class="input font-mono text-xs"
					aria-label="Invite link"
					onfocus={(e) => e.currentTarget.select()}
				/>
				<div class="flex gap-2">
					<button type="button" class="btn-ghost flex-1" onclick={copy}>
						{copied ? 'Copied' : 'Copy'}
					</button>
					{#if typeof navigator !== 'undefined' && 'share' in navigator}
						<button type="button" class="btn-hex flex-1" onclick={share}>Share</button>
					{/if}
				</div>
			</div>
		{:else}
			<form method="POST" action="?/invite" use:enhance class="mt-4">
				<button class="btn">Create invite link</button>
			</form>
		{/if}
	</section>

	{#if form?.message}<p class="mt-4 text-sm text-ember-300" role="alert">{form.message}</p>{/if}

	{#if data.friends.length === 0}
		<EmptyState
			art="empty-friends"
			text="No friends yet. Send an invite link to start planning movie nights."
		/>
	{:else}
		<ul class="mt-6 space-y-3">
			{#each data.friends as friend (friend.id)}
				<li class="panel p-4">
					<div class="flex items-center gap-3">
						<a href="/friends/{friend.id}" class="flex min-w-0 flex-1 items-center gap-3">
							<Avatar avatar={friend.avatar} name={friend.name} size="size-12" />
							<span class="min-w-0">
								<span class="block truncate font-semibold">{friend.name}</span>
								<span class="text-xs text-hex-300">See their watchlist</span>
							</span>
						</a>
						<a href="/nights/new?friend={friend.id}" class="btn shrink-0 px-3 py-2 text-xs">
							Plan a night
						</a>
					</div>
					{#if confirming === friend.id}
						<form
							method="POST"
							action="?/unlink"
							use:enhance
							class="mt-3 rounded-lg bg-ink-950/60 p-3 ring-1 ring-ember-500/50"
						>
							<input type="hidden" name="friendId" value={friend.id} />
							<p class="text-sm">
								Unlink {friend.name}? Your upcoming movie nights with them get cancelled. Watched
								history stays.
							</p>
							<div class="mt-3 flex gap-2">
								<button class="btn flex-1">Unlink</button>
								<button type="button" class="btn-ghost flex-1" onclick={() => (confirming = null)}>
									Keep
								</button>
							</div>
						</form>
					{:else}
						<button
							type="button"
							class="mt-2 text-xs text-paper-dim underline hover:text-ember-300"
							onclick={() => (confirming = friend.id)}
						>
							Unlink
						</button>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}
</div>
