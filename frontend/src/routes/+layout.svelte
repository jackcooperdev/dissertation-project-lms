<script>
  import "../app.css";
  import { auth } from '$lib/stores/auth';
	import { goto } from '$app/navigation';
  import {startLoginFlow} from '$lib/utils/authFlow.js'
	function logout() {
		auth.set(null);
		goto('/');
	}
    function handleLogin() {
		startLoginFlow();
	}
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
			<span>Welcome, {$auth.username}</span>
			<button on:click={logout}>Logout</button>
		{:else}
			  <li><button on:click={handleLogin}>Login</button></li>
		{/if}
    </ul>
  </div>
</div>

<slot />
