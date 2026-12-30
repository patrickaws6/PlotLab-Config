<script>
  import { PORTAL_NAME } from '@plotlab/constants'
  import { onMount } from 'svelte'
  import { connectPortal } from '$lib/portal.js'
  import '../app.css'
  onMount(connectPortal)
</script>

<svelte:head><title>PlotLab | admin-ui</title></svelte:head>
<header><h1 class="font-bold">{PORTAL_NAME} Pro</h1>Property exchange · Training environment &nbsp; ADMIN · sandbox</header>
<p id=msg role=alert></p>
<section><select id=who><option>agent</option><option>brand</option></select><input id=code type=password placeholder="Lab access code"><button id=login>Sign in</button><b id=summary></b></section>
<main hidden>
<section><strong>Find a listing</strong><p>Rank by city, budget and favourites</p>
<input id=q placeholder="Title contains"><input id=city placeholder="Preferred city"><input id=budget type=number placeholder="Budget"><button id=search>Search</button><button id=pay>Simulate payment +3</button></section>
<details><summary>New listing or draft</summary><section>
<select id=kind><option>property</option><option>demand</option><option>project</option></select>
<input id=title placeholder="Listing name"><input id=place placeholder="City"><input id=price type=number placeholder="Price or budget">
<label>Visible to <select id=audience><option>all</option><option>brand</option><option>agent</option></select></label>
<button id=create>Post</button><button id=draft>Save draft</button></section></details>
<section id=bulk hidden><input id=items type=file accept=".json"><button id=importRows>Import JSON</button><button id=csv>Export CSV</button><button id=exportRows>Export results</button></section>
<div id=rows></div><section><b>Activity · newest first</b><div id=events></div></section>
<section>Media lab · JPEG under 3 MB <input id=image type=file accept="image/jpeg"><button id=convert>Get WebP</button></section><section><button id=plus>Plus +10</button><button id=help>Request assistance</button><button id=invoice>Latest invoice</button><div id=controls></div><pre id=report style="white-space:pre-wrap"></pre></section></main>
