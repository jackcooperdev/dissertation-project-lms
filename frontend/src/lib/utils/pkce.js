// Generate a random string (43–128 chars)
export function generateCodeVerifier() {
	const array = new Uint8Array(64);
	crypto.getRandomValues(array);
	return base64UrlEncode(array);
}

// Create a code challenge from the verifier using SHA-256
export async function generateCodeChallenge(verifier) {
	const data = new TextEncoder().encode(verifier);
	const digest = await crypto.subtle.digest('SHA-256', data);
	return base64UrlEncode(new Uint8Array(digest));
}

// Utility: Base64 URL encoding (RFC 4648 §5)
function base64UrlEncode(arrayBuffer) {
	let str = btoa(String.fromCharCode(...arrayBuffer));
	return str.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
