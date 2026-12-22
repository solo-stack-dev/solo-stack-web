/**
 * Worker config of the site, one complete config per build mode (`vite build --mode <mode>`); nothing is inherited between modes.
 * The adapter sets the Worker entry and the assets itself, writes the result to `.cloudflare/output/`, and `cf deploy --prebuilt`
 * ships it. The stats collector is a separate Worker with its own config (workers/stats-collector/wrangler.jsonc).
 */
import { bindings, defineConfig } from 'cf/config';

interface Target {
	/** Worker name; a different name is a different Worker. */
	name: string;
	/** Custom domain in the `solo-stack.dev` zone; none locally. */
	domain?: string;
	/** D1 `DB` is the database of this app (Drizzle schema in `src/lib/db/schema.ts`, migrations generated into `migrations/`). */
	db: { name: string; id: string };
	/** KV `KV` holds caches and snapshots (e.g. the /stats snapshot `stats:v1`). */
	kv: string;
}

// App storage (docs/ARCHITECTURE.md#database): one database and one namespace per app and environment.
const targets: Record<'staging' | 'production', Target> = {
	staging: {
		name: 'solo-stack-web-staging',
		domain: 'staging.solo-stack.dev',
		db: { name: 'solo-stack-web-staging', id: '3a2bf35c-80d6-4099-8bcd-91e11ecf4896' },
		kv: '9811bb0a672143eab3060fe08b8f531f'
	},
	production: {
		name: 'solo-stack-web-production',
		domain: 'solo-stack.dev',
		db: { name: 'solo-stack-web', id: '8f3f99f9-1fca-4305-8ea2-0351cacefff9' },
		kv: '30915a3709f441728ec41a971122b7ca'
	}
};

// Every other mode (`pnpm dev`, `pnpm preview`, `cf` commands without `--mode`) is local: the bindings are simulated in
// `.cloudflare/state`, so the ids are dummies and never touch a real resource.
const local: Target = {
	name: 'solo-stack-web',
	db: { name: 'solo-stack-web-local', id: '00000000-0000-4000-8000-000000000000' },
	kv: '00000000000000000000000000000000'
};

export default defineConfig(({ mode }) => {
	const target = mode === 'staging' || mode === 'production' ? targets[mode] : local;

	return {
		worker: {
			name: target.name,
			compatibilityDate: '2026-10-30',
			domains: target.domain ? [target.domain] : [],
			// No public *.workers.dev or version/preview URLs, in any environment
			workersDev: false,
			previewUrls: false,
			observability: { enabled: true },
			// Workers Cache only stores responses that set Cache-Control. Its key is the path
			// (not cookies or Accept-Language), which is why i18n uses the URL strategy.
			cache: { enabled: true },
			// Secrets are not listed here: `cf deploy --secrets-file` uploads every key of `.env.<mode>` (validated in src/env.ts)
			env: {
				DB: bindings.d1(target.db),
				KV: bindings.kv({ id: target.kv }),
				// Contact form mails (src/lib/contact/deliver.server.ts) via Cloudflare Email Sending, onboarded for solo-stack.dev.
				// Pinned sender and recipient; business@ is forwarded to the owner's inbox by Email Routing. Locally the binding is
				// simulated (mail printed to the console, nothing sent).
				CONTACT_EMAIL: bindings.sendEmail({
					destinationAddress: 'business@solo-stack.dev',
					allowedSenderAddresses: ['contact@solo-stack.dev']
				})
			}
		}
	};
});
