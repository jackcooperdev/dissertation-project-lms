<script>
	let apiMessage = 'Loading...';

	// Fetch from your proxied backend
	fetch('/auth/api/hello')
		.then((res) => {
			if (!res.ok) throw new Error(`HTTP ${res.status}`);
			return res.json();
		})
		.then((data) => {
			apiMessage = data.message;
		})
		.catch((err) => {
			apiMessage = `Error: ${err.message}`;
		});
</script>

<h1>Svelte + Backend Demo</h1>
<p>{apiMessage}</p>