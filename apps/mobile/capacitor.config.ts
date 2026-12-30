const url=process.env.PLOTLAB_URL
if(!url||new URL(url).protocol!=='https:')throw Error('Set PLOTLAB_URL to your own sandbox HTTPS URL')
export default {appId:'dev.plotlab.practice',appName:'PlotLab',webDir:'www',server:{url}}