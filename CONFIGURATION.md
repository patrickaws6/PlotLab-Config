# PlotLab configuration walkthrough

The values in the reference column were read from the supplied source tree. They describe source configuration only. Live AWS resources may differ. The practice code is independent, with local proxy targets and synthetic data. No company code, credential values or internal endpoints are required.

## 1. Build contract

| Setting or file | Reference | Practice |
|---|---|---|
| Root .nvmrc and engines | 22.23.1, minimum 22.23.1 | Same. Tested here with Node 24.21.0. |
| Workspace groups | apps, services, packages, functions, database | Same groups |
| Frontend lock versions | Vite 7.3.1, Svelte 5.55.0, Kit 2.53.4, adapter-static 3.0.10, vite-plugin-svelte 6.2.4 | Same direct versions |
| CSS and language tooling | Tailwind and its Vite plugin 4.2.2, TypeScript 5.9.3, tsx 4.21.0 | Same versions |
| Root tsconfig.base.json | ES2022, Node16 modules and resolution, strict, declarations and source maps | Same settings |
| apps/*-ui/tsconfig.json | Generated Kit config, bundler resolution, strict, checkJs | Same settings. A successful Vite build does not type-check all JavaScript. |
| Services | TypeScript server.ts, tsx watch, tsc build | TypeScript entry points start the existing independent JavaScript services. Keep src and dist together when packaging. |
| Shared constants | CommonJS workspace dependency | @plotlab/constants compiled by tsc before the UIs |
| Browser build | adapter-static, pages and assets in build, no precompression, strict false | Both apps write their own build directory |
| Data | MongoDB | Local JSON by default. Optional MongoDB via MONGODB_URI. No automatic use of company secrets or staging databases. |
| PDF | Separate Chromium service | Separate PDFKit implementation. CPU and dependency needs differ. |
| Auth and payment | External integrations and application-specific contracts | Synthetic challenge, roles, billing and event data. Never enter real credentials. |

## 2. Trace a browser request

| Setting | Web | Admin |
|---|---|---|
| Vite development port | 8080 | 8090 |
| Local API port | 3000 | 3002 |
| Primary application path | /api/v2 | /admin-api |
| Frontend fallback | 200.html | index.html |
| Client rendering | ssr false, prerender true | ssr false, prerender false, csr true |
| Version polling | No explicit interval | 60000 ms |
| Dependency deduplication | svelte and swiper | svelte |
| Local preview only | 8081 | 8091 |

Both office Vite files declare an /api/v2 proxy to an external target. The practice version sends it to http://127.0.0.1:3000. The admin practice server additionally proxies /admin-api to http://127.0.0.1:3002. Both bind to loopback with strictPort. The admin UI's primary API path and the proxy entry are distinct concepts. Production routing is a separate infrastructure responsibility.

Follow apps/web-ui/src/lib/portal.js → apps/web-ui/vite.config.ts → packages/api-specs/src/server.mjs → packages/domain/src/index.mjs → database/src/index.mjs. Repeat with admin-ui. For a document, follow packages/pdf-client to the private renderer on 3004.

The static client cannot read container environment variables after build. VITE_API_BASE_URL and VITE_ADMIN_API_BASE_URL are browser-visible build inputs. Use relative paths for local requests. The other frontend example keys document potential integrations. They are not all consumed. Avoid secrets in VITE_ variables. Service .env.example files describe per-process values. Node here reads process.env and does not load those files automatically. Avoid a global PORT when starting all three processes.

## 3. Why the plugins matter

Open both vite.config.ts files. Tailwind runs before SvelteKit. The dev server pre-bundles the shared constants package through optimizeDeps.include. During production builds commonjsOptions.include also covers the local workspace path. The compiler emits CommonJS in packages/constants/dist. Test this by changing PORTAL_NAME, running npm run build:constants and restarting Vite. Verify both UI headings. A mismatched compiler and runtime can fail despite a successful install. Check npm ls vite svelte typescript and compare with package-lock.json.

Build sourcemap is hidden. The .map files still exist and may expose source if uploaded publicly. The local server blocks .map paths. Design your deployment to retain them privately. For static hosting use apps/web-ui/build and apps/admin-ui/build. Prefer a fallback only on browser navigation. Never turn an API error or missing JS file into an HTML success.

## 4. Operational reference for your own implementation

The following is a learning reference derived from the supplied task definition files. No Dockerfiles, AWS account configuration or workflow implementations are supplied in this edition.

| ECS family | Port | CPU units | Memory MiB |
|---|---:|---:|---:|
| core-services | 3000 | 256 | 512 |
| admin-services | 3002 | 256 | 512 |
| pdf-renderer | 3004 | 1024 | 2048 |
| migrations | — | 256 | 512 |
| scheduled-jobs, DEV | — | 512 | 1024 |
| scheduled-jobs, SIT/UAT/PROD | — | 256 | 512 |
| seed, SIT only in supplied files | — | 256 | 512 |

The supplied task definitions use awsvpc. The office service Dockerfiles use node:22.23.1-alpine for core and admin and node:22.23.1-bookworm-slim for PDF. The practice monorepo includes native media packages. Test target architecture and libc compatibility before adopting those bases. The practice renderer needs no Chromium.

| Lambda image | Memory MiB | Timeout seconds |
|---|---:|---:|
| image-processor | 2048 | 120 |
| video-processor | 3008 | 300 |
| pdf-processor | 2048 | 120 |

These are reference sizes, not measured capacity requirements for PlotLab. Inspect infra/ecs/<stage> and infra/deploy/functions.json in the authorised work tree. Compare the two release paths develop → DEV → SIT and release → UAT → PROD. Identify which steps build a new image, which reuse a digest, and which rebuild static assets with environment-specific configuration.

## 5. Prove it yourself

1. Run npm.cmd run build. Find the two fallback pages and packages/constants/dist/index.js.
2. Run node scripts/check-proxies.mjs with the five ports free. The test starts compiled service entry points and Vite temporarily, probes the proxy and exits.
3. Start the app and both development servers as described in README.md. Inspect the browser Network tab and identify the request path and returned status. Never record login tokens.
4. Stop the API processes while leaving Vite running. Test a login. Explain why the UI can still render and why the proxy request fails.
5. Restore the APIs. Repeat a listing read and a PDF download before calling the incident resolved.
