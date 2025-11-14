<script>
    import {page} from '$app/stores';
    import {goto} from '$app/navigation';

    let username = '';
    let password = '';
    let error = '';
    let loading = false;

    $: client_id = $page.url.searchParams.get('client_id');
    $: redirect_uri = $page.url.searchParams.get('redirect_uri');
    $: state = $page.url.searchParams.get('state');

    async function handleLogin() {
        error = '';
        loading = true;

        try {
            const res = await fetch(
                '/auth/api/oauth/login/local?' + new URLSearchParams($page.url.searchParams).toString(),
                {
                    method: 'POST',
                    headers: {'Content-Type': 'application/json'},
                    body: JSON.stringify({username, password, client_id, redirect_uri, state})
                }
            );

            if (!res.ok) {
                const body = await res.json().catch(() => null);
                error = body?.message || 'Invalid username or password';
                return;
            }

            // Follow server redirect
            if (res.redirected && res.url) {
                window.location.assign(res.url);
                return;
            }

            // If redirect wasn't auto-followed, try Location header
            const location = res.headers.get('Location');
            if (location) {
                window.location.assign(location);
                return;
            }

            // Fallback if no redirect info is available
            goto('/callback');
        } catch (e) {
            console.log(e);
            error = 'Login failed';
        } finally {
            loading = false;
        }
    }

    function clearError() {
        error = '';
    }
</script>

<div class="min-h-screen flex items-center justify-center bg-gradient-to-br from-base-200 via-base-300 to-base-200 p-6">
    <div class="w-full max-w-md">
        <div class="text-center mb-8">
            <div class="inline-flex items-center justify-center w-14 h-14 rounded-full bg-primary/10 mb-4">
                <!-- simple logo mark -->
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" class="text-primary">
                    <path d="M4 12h16M12 4v16" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
            </div>
            <h1 class="text-3xl font-semibold tracking-tight">LMS Portal</h1>
            <p class="text-sm text-base-content/60 mt-1">Sign in to access your courses, assignments, and resources</p>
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

            <form on:submit|preventDefault={handleLogin} class="flex flex-col gap-4">
                <div>
                    <label for="email" class="label p-0 mb-1">
                        <span class="label-text font-medium">Email / Username</span>
                    </label>
                    <div>
                        <input
                            id="username"
                            type="text"
                            class="input input-bordered input-lg rounded-xl px-4 w-full focus:outline-none focus:ring-2 focus:ring-primary transition"
                            bind:value={username}
                            required
                            autocomplete="username"
                            aria-label="Email or username"
                        />
                    </div>
                </div>

                <div>
                    <label for="password" class="label p-0 mb-1">
                        <span class="label-text font-medium">Password</span>
                    </label>
                    <div>
                        <input
                            id="password"
                            type="password"
                            class="input input-bordered input-lg rounded-xl px-4 w-full focus:outline-none focus:ring-2 focus:ring-primary transition"
                            bind:value={password}
                            required
                            autocomplete="current-password"
                            aria-label="Password"
                        />
                    </div>
                </div>

                <div class="flex items-center justify-between -mt-1">
                    <a class="link link-hover text-primary text-sm" href="/">Forgot password?</a>
                    <a class="text-sm text-base-content/60" href="/">Need an account? <span class="text-primary">Sign up</span></a>
                </div>

                <button
                    class="btn btn-primary btn-lg w-full rounded-xl mt-2 flex items-center justify-center gap-3"
                    type="submit"
                    disabled={loading}
                    aria-busy={loading}
                >
                    {#if loading}
                        <span class="loading loading-spinner loading-sm"></span>
                        Signing in...
                    {:else}
                        Sign In
                    {/if}
                </button>
            </form>

            <!-- social sign-in area intentionally left commented -->
            <!-- <div class="divider text-base-content/60">or continue with</div> -->
        </div>
    </div>
</div>