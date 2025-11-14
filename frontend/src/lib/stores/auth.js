import {writable} from 'svelte/store';
import {browser} from '$app/environment';

let initial = null;

if (browser) {
    // Only run this in the browser
    const stored = localStorage.getItem('auth');
    initial = stored ? JSON.parse(stored) : null;
}

export const auth = writable(initial);


// @ts-ignore
/**
 * @type {string | number | NodeJS.Timeout | null | undefined}
 */
let refreshTimer = null;

// Persist to localStorage (client-side only)
if (browser) {
    auth.subscribe((value) => {
        if (value) {
            localStorage.setItem('auth', JSON.stringify(value));
            scheduleRefresh(value);
        } else {
            console.log('CLEAR')
            localStorage.removeItem('auth');
            clearRefresh();
        }
    });
}

function clearRefresh() {
    if (refreshTimer) {
        clearTimeout(refreshTimer);
        refreshTimer = null;
    }
}

/**
 * @param {{ expires_in: number; refresh_token: any; }} tokens
 */
function scheduleRefresh(tokens) {
    clearRefresh();

    if (!tokens.expires_in) return;

    // Refresh a bit before actual expiration (e.g. 30s early)
    const refreshIn = (tokens.expires_in - 30) * 1000;

    refreshTimer = setTimeout(async () => {
        try {
            const newTokens = await refreshToken(tokens.refresh_token);
            auth.set(newTokens);
        } catch (err) {
            console.error('Token refresh failed:', err);
            auth.set(null); // log out
        }
    }, refreshIn);
}

/**
 * @param {any} refresh_token
 */
async function refreshToken(refresh_token) {
    const res = await fetch('/auth/api/oauth/refresh', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
            grant_type: 'refresh_token',
            refresh_token,
            client_id: 'myapp',
        }),
    });

    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    // The server should return a fresh expires_in each time
    return await res.json();
}

