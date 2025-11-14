import tailwindcss from "@tailwindcss/vite";
import { sveltekit } from "@sveltejs/kit/vite";
import { defineConfig,loadEnv } from "vite";



// @ts-ignore
/**
 * Helper: build a proxy entry from environment variables
 */
function buildProxyEntry(prefix: string, target: string, rewriteEnabled: boolean) {
  return {
    target,
    changeOrigin: true,
    rewrite: rewriteEnabled
      ? (path: string) => path.replace(new RegExp(`^${prefix}`), '')
      : undefined,
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  // Dynamically build proxy config
  const proxy = {};

  const services = [
    { name: 'AUTH' },
    { name: 'USERS' },
    { name: 'COURSES' },
  ];

  for (const svc of services) {
    const prefix = env[`VITE_${svc.name}_API_PREFIX`];
    const target = env[`VITE_${svc.name}_API_URL`];
    const rewrite = env[`VITE_${svc.name}_API_REWRITE`] === 'true';

    if (prefix && target) {
      // @ts-ignore
        proxy[prefix] = buildProxyEntry(prefix, target, rewrite);
      console.log(`🧩 Proxy setup: ${prefix} → ${target} (rewrite: ${rewrite})`);
    }
  }

  return {
   plugins: [tailwindcss(), sveltekit()],
    server: { proxy },
  };
});


