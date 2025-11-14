// src/routes/callback/+page.svelte
<script>
    import {page} from '$app/stores';
    import {onMount} from 'svelte';
    import {goto} from '$app/navigation';
    import {auth} from '$lib/stores/auth';

    onMount(async () => {
        const code = $page.url.searchParams.get('code');
        const verifier = sessionStorage.getItem('pkce_verifier');
        if (!code || !verifier) return goto('/login');

        const res = await fetch('/auth/api/oauth/authorize/exchange', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
                grant_type: 'authorization_code',
                code,
                redirect_uri: 'http://localhost:5173/callback',
                client_id: 'myapp',
                code_verifier: verifier
            })
        });

        if (res.ok) {
            const tokens = await res.json();
            auth.set({
                access_token: tokens.access_token,
                refresh_token: tokens.refresh_token,
                expires_in: tokens.expires_in
            });

            sessionStorage.removeItem('pkce_verifier'); // clean up
            goto('/protected');
        } else {
            goto('/login');
        }
    });
</script>

<p>Completing login...</p>
