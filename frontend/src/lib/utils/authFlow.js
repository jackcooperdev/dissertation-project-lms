// src/lib/utils/authFlow.js
import { generateCodeVerifier, generateCodeChallenge } from '$lib/utils/pkce';

export async function startLoginFlow() {
	const verifier = generateCodeVerifier();
	const challenge = await generateCodeChallenge(verifier);
	sessionStorage.setItem('pkce_verifier', verifier);

	const client_id = 'myapp';
	const redirect_uri = `${window.location.origin}/callback`;

	// 👇 Note: use a relative URL so the proxy kicks in automatically
	const authorizeUrl = new URL('/auth/api/oauth/authorize', window.location.origin);
	authorizeUrl.searchParams.set('client_id', client_id);
	authorizeUrl.searchParams.set('redirect_uri', redirect_uri);
	authorizeUrl.searchParams.set('response_type', 'code');
	authorizeUrl.searchParams.set('code_challenge', challenge);
	authorizeUrl.searchParams.set('code_challenge_method', 'S256');

	window.location.href = authorizeUrl.toString();
}
