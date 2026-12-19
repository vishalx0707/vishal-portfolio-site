const assert=require('node:assert/strict');
const test=require('node:test');
const {randomUUID}=require('node:crypto');

const {key,latest,Conflict}=require('../studio/drawing-r2.cjs');
const drawing=()=>({id:randomUUID(),name:'Test',strokes:[[1,3,5]],owner:'a'.repeat(64)});
function memory() {
  const pages=new Map();
  return {pages,
    async read(path){return structuredClone(pages.get(path))},
    async write(path,data,etag){
      if(pages.get(path)?.etag!==etag)throw new Conflict();
      pages.set(path,{data:structuredClone(data),etag:randomUUID()});
    }
  };
}
test('API paginates, prevents unauthorized deletion and never shares owner metadata',async t=>{
  const previousOrigin=process.env.SITE_ORIGIN;
  process.env.SITE_ORIGIN='https://example.com';
  t.after(()=>{ if(previousOrigin===undefined) delete process.env.SITE_ORIGIN; else process.env.SITE_ORIGIN=previousOrigin; });
  const r2=require('../studio/drawing-r2.cjs'),store=memory(),apiPath=require.resolve('../api/drawings.js');
  t.mock.method(r2,'bucket',()=>store);
  delete require.cache[apiPath];
  const api=require(apiPath);
  t.after(()=>{delete require.cache[apiPath]});
  async function send(method,url,cookie='',body){
    const headers={cookie,origin:'https://example.com','content-type':'application/json'};
    const res={headers:{},setHeader(k,v){this.headers[k]=v},status(code){this.code=code;return this},json(body){this.body=body},end(){}};
    await api({method,url:'/api/drawings'+url,headers,body},res);
    return res;
  }
  const post=await send('POST','','',drawing());
  assert.equal(post.code,201);
  assert.equal((await send('POST','','',drawing())).code,429);
  const cookie=post.headers['Set-Cookie'].split(';')[0];
  const saved=await store.read(latest);
  await store.write(latest,{entries:[...Array.from({length:15},drawing),...saved.data.entries]},saved.etag);
  assert.equal((await send('POST','','',drawing())).code,201);
  const first=await send('GET','?all');
  const next=first.headers['X-Next-Drawings'];
  assert.ok(next);
  const query='?page='+next;
  const [private,shared]=await Promise.all([send('GET',query,cookie),send('GET',query+'&public=1',cookie)]);
  assert.match(private.headers['Cache-Control'],/private/);
  assert.match(shared.headers['Vercel-CDN-Cache-Control'],/s-maxage/);
  assert.ok(shared.body.every(d=>!d.owner&&!d.canDelete&&!d.page));
  assert.equal(private.body.find(d=>d.id===post.body.id).page,next);
  const target=query+'&id='+post.body.id;
  assert.equal((await send('DELETE',target)).code,403);
  assert.equal((await send('DELETE',target,cookie)).code,204);
  assert.equal((await send('DELETE',target,cookie)).code,404);
});
