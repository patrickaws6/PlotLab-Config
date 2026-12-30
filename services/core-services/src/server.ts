// Keep the original practice service implementation behind a typed bootstrap.
const entry = new URL('../src/index.mjs', import.meta.url)
await import(entry.href)
export {}
