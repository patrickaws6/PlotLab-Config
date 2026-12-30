import {spawn,execFileSync} from 'node:child_process'
execFileSync(process.execPath,['database/scripts/migrate.mjs'],{stdio:'inherit'})
const jobs=['pdf-renderer','admin-services','core-services'].map(n=>spawn(process.execPath,['services/'+n+'/src/index.mjs'],{stdio:'inherit'}))
const stop=()=>jobs.forEach(j=>j.kill())
for(const job of jobs)job.on('exit',code=>{if(code)process.exitCode=code;stop()})
process.on('SIGINT',stop)
process.on('SIGTERM',stop)
