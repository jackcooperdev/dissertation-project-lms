<script>
	import { auth } from '$lib/stores/auth';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';

	let session;

	onMount(() => {
		const unsub = auth.subscribe((val) => {
			if (!val) goto('/login');
			session = val;
		});
		return unsub;
	});
</script>

{#if session}
	<h1>Protected Page</h1>
	<p>Access token: {session.access_token}</p>
{/if}
