<script lang="ts">
import "../app.css";
import { auth } from '$lib/stores/auth';
import { goto } from '$app/navigation';
import { startLoginFlow } from '$lib/utils/authFlow.js';
import { onMount } from 'svelte';
import md5 from 'blueimp-md5';

let showMenu = false;
let menuRef: HTMLLIElement | null = null;

function toggleMenu(e: MouseEvent) {
    e.stopPropagation();
    showMenu = !showMenu;
}

function logout() {
    showMenu = false;
    auth.set(null);
    goto('/');
}

function handleLogin() {
    startLoginFlow();
}

function handleOutsideClick(e: Event) {
    const target = e.target as Node | null;
    if (menuRef && target && !menuRef.contains(target)) showMenu = false;
}

onMount(() => {
    if (typeof window === 'undefined') return;
    const handler = (e: Event) => handleOutsideClick(e);
    window.addEventListener('click', handler);
    return () => window.removeEventListener('click', handler);
});

function getGravatar(email: string | undefined | null, size = 48) {
    const normalized = email ? email.trim().toLowerCase() : '';
    const hash = normalized ? md5(normalized) : '00000000000000000000000000000000';
    return `https://www.gravatar.com/avatar/${hash}?s=${size}&d=identicon`;
}

$: gravatarUrl = getGravatar($auth?.email, 40);
</script>

<div class="navbar bg-base-300 shadow-lg">
    <div class="flex-1">
        <a href="/" class="btn btn-ghost text-xl">LMS</a>
    </div>
    <div class="flex-none">
        <ul class="menu menu-horizontal px-1">
            <li><a href="/">Home</a></li>
            <li><a href="/protected">Protected</a></li>
            <li><a href="/dashboard">Dashboard</a></li>

            {#if $auth}
                <li class="relative" bind:this={menuRef}>
                    <a href="#profile" class="btn btn-ghost p-1" on:click|preventDefault={toggleMenu}
                       aria-haspopup="true" aria-expanded={showMenu}>
                        <img src={gravatarUrl} alt="Profile" class="rounded-full h-8 w-8 object-cover" />
                    </a>

                    {#if showMenu}
                        <ul class="menu dropdown-content z-50 p-2 shadow bg-base-100 rounded-box w-40 absolute right-0 mt-2">
                            <li><a href="/profile">Profile</a></li>
                            <li><a href="#logout" on:click|preventDefault={logout}>Logout</a></li>
                        </ul>
                    {/if}
                </li>
            {:else}
                 <li><a href="#login" on:click|preventDefault={handleLogin} class="cursor-pointer">Login</a></li>
            {/if}

        </ul>
    </div>
</div>

<slot/>
