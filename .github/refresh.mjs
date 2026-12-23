import {readFileSync, writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'

const file = name => new URL('../assets/' + name, import.meta.url)
const escapeXML = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
async function get(path) {
  const response = await fetch('https://api.github.com/repos/BorisTsang/boristsang.com/' + path, {
    headers: {Accept:'application/vnd.github+json'}, signal:AbortSignal.timeout(20000)
  })
  if (!response.ok) throw new Error(path + ' returned ' + response.status)
  return response.json()
}
export function render([head], languages) {
  if (!/^[a-f0-9]{40}$/.test(head?.sha ?? '')) throw Error('Missing commit')
  const day = new Date(head.commit.committer.date).toISOString().slice(0,10)
  const entries = Object.entries(languages).sort((a,b)=>b[1]-a[1])
  if (!entries.length || entries.some(([,bytes])=>!Number.isSafeInteger(bytes)||bytes<1)) throw Error('Invalid language data')
  const total=entries.reduce((s,[,n])=>s+n,0)
  const parts=entries.slice(0,3)
  if(entries.length>3) parts[2]=['Other',total-parts[0][1]-parts[1][1]]
  const colors={HTML:'#af4b39',JavaScript:'#b47b15',CSS:'#407098'}
  const photo=readFileSync(file('bench.jpg')).toString('base64')
  let pos=48, label=48
  const stats=parts.map(([name,n],i)=>{
    const width=n/total*590, color=colors[name]||['#586585','#476547','#725987'][i]
    const text=escapeXML(name)+' '+Math.round(n/total*100)+'%'
    const item=`<rect x="${pos}" y="151" width="${width}" height="14" fill="${color}" clip-path="url(#bar)"/>
<circle cx="${label+7}" cy="202" r="7" fill="${color}"/><text x="${label+23}" y="210" font-size="24">${text}</text>`
    pos+=width
    label+= 55+(text.length*13)
    return item
  }).join('\n')
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1200" height="260" viewBox="0 0 1200 260">
<title>boristsang.com • main • ${day} • languages by bytes</title>
<defs><clipPath id="box"><rect width="1200" height="260" rx="22"/></clipPath>
<clipPath id="portrait"><rect x="685" width="515" height="260"/></clipPath>
<clipPath id="bar"><rect x="48" y="151" width="590" height="14" rx="7"/></clipPath></defs>
<g clip-path="url(#box)" font-family="Arial,sans-serif" fill="#102b22">
<rect width="1200" height="260" fill="#fffaf1"/>
<image clip-path="url(#portrait)" x="278" y="-87" width="928" height="522" preserveAspectRatio="xMidYMid slice" xlink:href="data:image/jpeg;base64,${photo}"/>
<text x="46" y="77" font-size="51" font-weight="bold" letter-spacing="-2">boristsang.com</text>
<text x="48" y="119" font-size="24" font-family="monospace">main · ${head.sha.slice(0,7)} · ${day}</text>
${stats}
</g><rect x="1" y="1" width="1198" height="258" rx="21" stroke="#102b22" stroke-opacity=".14" stroke-width="2" fill="none"/></svg>\n`
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const data=await Promise.all([get('commits?sha=main&per_page=1'),get('languages')])
  const panel=render(...data)
  const mobile=panel.replaceAll('width="1200"','width="690"').replace('0 0 1200 260','0 0 690 260').replace('width="1198"','width="688"').replace(/<image [^>]+>/,'')
  writeFileSync(file('site.svg'),panel)
  writeFileSync(file('compact.svg'),mobile)
}
