import staticSite from '@sveltejs/adapter-static'

const output = 'build'
export default {
  kit: {
    adapter: staticSite({
      pages: output, assets: output, fallback: '200.html',
      precompress: false, strict: false
    }),
    prerender: { handleMissingId: 'ignore' },
  }
}
