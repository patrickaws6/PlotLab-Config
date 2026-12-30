# PlotLab configuration edition

Read [CONFIGURATION.md](CONFIGURATION.md) for the side-by-side settings, explanations and exercises. Use an independent extracted directory. Do not merge over a previous copy. No Git or AWS access is needed to run the lab.

## First run in PowerShell

Use Node 22.23.1 as pinned or the tested Node 24.21.0. Start in the folder with the root package.json. Clear inherited application settings in this terminal to avoid accidental use of external accounts.

~~~powershell
'MONGODB_URI','BUCKET','USER_KEY','ADMIN_KEY','PORT','BIND','PDF_URL','DATA_DIR','COMPOSE_TEST','VITE_API_BASE_URL','VITE_ADMIN_API_BASE_URL' | ForEach-Object { Remove-Item "Env:$_" -ErrorAction SilentlyContinue }
npm.cmd ci --ignore-scripts
npm.cmd run build
npm.cmd test
node scripts/check-proxies.mjs
npm.cmd start
~~~

Keep that last command running. In two other terminals from the same directory, run npm.cmd run dev:web and npm.cmd run dev:admin respectively. Keep those terminals free of custom VITE_ endpoint settings. Open http://127.0.0.1:8080 and http://127.0.0.1:8090. The user application accepts agent or brand with 123456. Admin uses 654321. Type the displayed simulated OTP into the prompt. Never enter real data. Stop each command with Ctrl+C.

For a static build check, npm start also serves the built clients on ports 3000 and 3002. The PDF service listens on 3004. The npm start launcher starts the existing JavaScript services. To practise starting compiled entry points, run npm.cmd run migrate, then npm.cmd start -w services/core-services, npm.cmd start -w services/admin-services and npm.cmd start -w services/pdf-renderer separately instead of the root launcher.

The project leaves DevOps work to you. Build Dockerfiles, CI/CD and infrastructure separately in a permitted sandbox. No remote environments are preconfigured.
