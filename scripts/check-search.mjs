import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createWebServer} from '../server/web.mjs'
import {publicRoutes,SITE_URL} from '../src/lib/siteRoutes.js'
const server=createWebServer({})
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const base='http://127.0.0.1:'+server.address().port
const origin=process.argv.includes('--live')?SITE_URL:base
try{
 for(const query of ['?items/64709973112414906812.sthml','?cateitems/fiswhhi','?items%2F123.sthml']){
  const retired=await fetch(origin+'/'+query)
  assert.equal(retired.status,410,query)
 }
 for(const query of ['?utm_source=test','?items=2','?gclid=test','']){
  const page=await fetch(origin+'/'+query)
  assert.equal(page.status,200,query)
  assert.match(await page.text(),/<title>Ascore Creative [|] Branding/)
 }
 const xml=await (await fetch(origin+'/sitemap.xml')).text()
 const urls=[...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1])
 assert.deepEqual(urls.sort(),[...publicRoutes.map(p=>p.path),'/courses/','/courses/meta-ads/','/courses/practical-ai/'].map(p=>SITE_URL+p).sort())
 const titles=new Set(),descriptions=new Set()
 for(const url of urls){
  const path=new URL(url).pathname
  const response=await fetch(origin+path,{redirect:'manual'})
  assert.equal(response.status,200,path)
  const html=await response.text()
  assert.ok(html.includes('rel="canonical" href="'+url+'"'),path)
  assert.match(html,/name="robots" content="index,follow/)
  assert.match(html,/rel="icon"[^>]*href="\/favicon.png"/)
  assert.match(html,/<h1[ >]/)
  titles.add(html.match(/<title>([^<]+)<\/title>/)[1])
  descriptions.add(html.match(/name="description" content="([^"]+)"/)[1])
  if(!path.startsWith('/courses/')){
   const graph=JSON.parse(html.match(/application\/ld\+json">([^<]+)</)[1])['@graph']
   assert.equal(graph[2].url,url)
   if(path.startsWith('/services/')&&path!='/services/')assert.equal(graph[2].mainEntity['@type'],'Service')
  }
  const alias=await fetch(origin+(path==='/'?'/index.html':path.slice(0,-1))+'?utm_source=test',{redirect:'manual'})
  assert.equal(alias.status,301,path)
  assert.equal(alias.headers.get('location'),url+'?utm_source=test')
  console.log(path,'OK')
 }
 assert.equal(titles.size,urls.length)
 assert.equal(descriptions.size,urls.length)
 for(const path of ['/portal/','/courses/checkout/'])assert.match(await (await fetch(origin+path)).text(),/name="robots" content="noindex/)
 for(const ext of ['ico','png']){
  const icon=await fetch(origin+'/favicon.'+ext)
  assert.deepEqual(Buffer.from(await icon.arrayBuffer()),await readFile('public/favicon.'+ext))
 }
}finally{server.close()}
