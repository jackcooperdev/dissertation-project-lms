<script lang="ts">
    import {page} from '$app/stores';
    import {goto} from '$app/navigation';

    let fullName: string = '';
    let username: string = '';
    let password: string = '';
    let confirmPassword: string = '';
    let error: string = '';
    let loading: boolean = false;

    $: client_id = $page.url.searchParams.get('client_id') ?? '';
    $: redirect_uri = $page.url.searchParams.get('redirect_uri') ?? '';
    $: state = $page.url.searchParams.get('state') ?? '';

    async function handleSignup() {
        error = '';
        if (password !== confirmPassword) {
            error = 'Passwords do not match';
            return;
        }

        loading = true;
        try {
            const res = await fetch('/auth/api/oauth/register', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({fullName, username, password, client_id, redirect_uri, state})
            });

            if (!res.ok) {
                const body = await res.json().catch(() => null);
                error = body?.message || 'Registration failed';
                return;
            }

            const data = await res.json();
            goto(data.redirect_uri || "/callback");
        } catch (e) {
            error = 'Registration failed';
        } finally {
            loading = false;
        }
    }

    function oauthSignIn(provider: string) {
        const params = new URLSearchParams({
            client_id: client_id || '',
            redirect_uri: redirect_uri || '',
            state: state || ''
        });
        window.location.href = `/auth/api/oauth/${provider}?${params.toString()}`;
    }

    function clearError() {
        error = '';
    }
</script>

<div class="min-h-screen flex items-center justify-center bg-gradient-to-br from-base-200 via-base-300 to-base-200 p-6">
    <div class="w-full max-w-md">
        <div class="text-center mb-8">
            <div class="inline-flex items-center justify-center w-14 h-14 rounded-full bg-primary/10 mb-4">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" class="text-primary">
                    <path d="M4 12h16M12 4v16" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
            </div>
            <h1 class="text-3xl font-semibold tracking-tight">Create your account</h1>
            <p class="text-sm text-base-content/60 mt-1">Get started with your LMS account</p>
        </div>

        <div class="card bg-base-100 shadow-lg border border-base-300 rounded-2xl p-8 space-y-6">

            {#if error}
                <div class="alert alert-error shadow-sm rounded-lg flex items-start justify-between">
                    <div class="flex items-start gap-3">
                        <svg class="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none"><path d="M12 9v4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 17h.01" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
                        <div class="text-sm">{error}</div>
                    </div>
                    <button class="btn btn-ghost btn-sm" on:click={clearError} aria-label="Dismiss error">✕</button>
                </div>
            {/if}

            <form on:submit|preventDefault={handleSignup} class="flex flex-col gap-4">
                <div>
                    <label for="fullname" class="label p-0 mb-1">
                        <span class="label-text font-medium">Full name</span>
                    </label>
                    <input
                        id="fullname"
                        type="text"
                        class="input input-bordered input-lg rounded-xl px-4 w-full focus:outline-none focus:ring-2 focus:ring-primary transition"
                        bind:value={fullName}
                        required
                        autocomplete="name"
                        aria-label="Full name"
                    />
                </div>

                <div>
                    <label for="email" class="label p-0 mb-1">
                        <span class="label-text font-medium">Email</span>
                    </label>
                    <div class="relative">
                        <span class="absolute left-3 top-1/2 -translate-y-1/2 text-base-content/50">
                            <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none"><path d="M16 11c1.657 0 3-1.343 3-3S17.657 5 16 5s-3 1.343-3 3 1.343 3 3 3zM6 19v-1a4 4 0 014-4h4a4 4 0 014 4v1" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
                        </span>
                        <input
                            id="email"
                            type="email"
                            class="input input-bordered input-lg rounded-xl pl-12 pr-4 w-full focus:outline-none focus:ring-2 focus:ring-primary transition"
                            bind:value={username}
                            required
                            autocomplete="email"
                            aria-label="Email"
                        />
                    </div>
                </div>

                <div>
                    <label for="password" class="label p-0 mb-1">
                        <span class="label-text font-medium">Password</span>
                    </label>
                    <div class="relative">
                        <span class="absolute left-3 top-1/2 -translate-y-1/2 text-base-content/50">
                            <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none"><rect x="3" y="11" width="18" height="11" rx="2" stroke="currentColor" stroke-width="1.5"/><path d="M7 11V7a5 5 0 0110 0v4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
                        </span>
                        <input
                            id="password"
                            type="password"
                            class="input input-bordered input-lg rounded-xl pl-12 pr-4 w-full focus:outline-none focus:ring-2 focus:ring-primary transition"
                            bind:value={password}
                            required
                            autocomplete="new-password"
                            aria-label="Password"
                        />
                    </div>
                </div>

                <div>
                    <label for="confirmPassword" class="label p-0 mb-1">
                        <span class="label-text font-medium">Confirm password</span>
                    </label>
                    <input
                        id="confirmPassword"
                        type="password"
                        class="input input-bordered input-lg rounded-xl px-4 w-full focus:outline-none focus:ring-2 focus:ring-primary transition"
                        bind:value={confirmPassword}
                        required
                        autocomplete="new-password"
                        aria-label="Confirm password"
                    />
                </div>

                <div class="flex items-center justify-between -mt-1">
                    <a class="link link-hover text-primary text-sm">Forgot password?</a>
                    <a href="/login" class="text-sm text-base-content/60">Already have an account? <span class="text-primary">Sign in</span></a>
                </div>

                <button
                    class="btn btn-primary btn-lg w-full rounded-xl mt-2 flex items-center justify-center gap-3"
                    type="submit"
                    disabled={loading}
                    aria-busy={loading}
                >
                    {#if loading}
                        <span class="loading loading-spinner loading-sm"></span>
                        Creating account...
                    {:else}
                    {/if}
                    Create account
                </button>
            </form>

          <!--  <div class="divider text-base-content/60">or continue with</div>

            <div class="grid grid-cols-1 gap-3">
                <button class="btn btn-outline rounded-xl py-3 text-base flex items-center justify-center gap-3" on:click={() => oauthSignIn('google')} aria-label="Sign up with Google">
                    <svg class="w-5 h-5" viewBox="0 0 24 24"><path fill="#EA4335" d="M21.6 12.2c0-.7-.1-1.4-.3-2H12v3.8h5.6c-.2 1.2-.9 2.2-1.9 2.9l3 2.3c1.8-1.7 2.8-4.1 2.8-6.9z"/><path fill="#34A853" d="M12 22c2.4 0 4.4-.8 5.9-2.1l-3-2.3c-.8.6-1.9.9-2.9.9-2.3 0-4.2-1.6-4.9-3.8l-3.1 2.4C6.8 20.9 9.2 22 12 22z"/><path fill="#4A90E2" d="M6.9 13.8A6.9 6.9 0 016.6 12c0-.6.1-1.2.2-1.8L3.7 7.8A9.9 9.9 0 002 12c0 1.6.4 3.1 1 4.4l3.9-2.6z"/><path fill="#FBBC05" d="M12 6.2c1.3 0 2.5.4 3.4 1.2l2.6-2.6C16.4 3.3 14.4 2.2 12 2.2 9.2 2.2 6.8 3.3 4.6 5.4l3.1 2.4C7.8 7.8 9.7 6.2 12 6.2z"/></svg>
                    <span>Continue with Google</span>
                </button>

                <button class="btn btn-outline rounded-xl py-3 text-base flex items-center justify-center gap-3" on:click={() => oauthSignIn('microsoft')} aria-label="Sign up with Microsoft">
                    <svg class="w-5 h-5" viewBox="0 0 24 24"><rect width="10" height="10" x="3" y="3" fill="#f35325"/><rect width="10" height="10" x="11" y="3" fill="#81bc06"/><rect width="10" height="10" x="3" y="11" fill="#05a6f0"/><rect width="10" height="10" x="11" y="11" fill="#ffba08"/></svg>
                    <span>Continue with Microsoft</span>
                </button>
            </div>-->
        </div>

        <p class="text-center text-xs text-base-content/50 mt-4">By continuing you agree to the <a class="link">Terms of Service</a> and <a class="link">Privacy Policy</a>.</p>
    </div>
</div>