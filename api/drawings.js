const {bucket,Conflict,uuid,key,latest:current} = require('../studio/drawing-r2.cjs');
const {randomUUID,createHash} = require('node:crypto');
const validate = require('../studio/drawing.cjs');
const drawingOwner = require('../studio/drawing-owner.cjs');
// Share in-flight reads only. Ownership is applied separately to each response.
const pending=new Map();
function load(store,path) {
  if (!pending.has(path)) {
    const read=store.read(path).finally(()=>{if(pending.get(path)===read)pending.delete(path)});
    pending.set(path,read);
  }
  return pending.get(path);
}

module.exports = async (req,res) => {
  res.setHeader('Cache-Control','no-store');
  const query = new URL(req.url,'https://example.com').searchParams;
  // The opt-in public representation NEVER inspects a visitor's cookie.
  const shared=req.method==='GET' && query.get('public')==='1';
  const owner=drawingOwner(shared?{headers:{}}:req,res);
  let cursor = query.get('page');
  if (cursor && !uuid.test(cursor)) return res.status(400).json({});
  const path = () => key(cursor);
  try {
    if (req.method === 'GET') {
      const store=bucket();
      const visited=new Set();
      let data=(await load(store,path()))?.data;
      // Empty pages still link to their older drawings.
      while (data?.next && !data.entries.length) {
        if(visited.has(data.next)||visited.size>=32)throw Error('Invalid archive chain');
        visited.add(data.next);
        cursor = data.next;
        data=(await load(store,path()))?.data;
      }
      if(!data&&visited.size)throw Error('Missing archive');
      if(!data&&cursor)return res.status(200).json([]);
      const visible=(data?.entries||[]).map(entry=>owner.visible(entry,cursor));
      const etag='"'+createHash('sha256').update(JSON.stringify([visible,data?.next])).digest('hex')+'"';
      res.setHeader('ETag',etag);
      if (data?.next) res.setHeader('X-Next-Drawings',data.next);
      if(shared) {
        const archive=query.has('page')&&!!query.get('page');
        res.setHeader('Cache-Control','public, max-age='+(archive?120:20));
        res.setHeader('Vercel-CDN-Cache-Control',archive?'s-maxage=300, stale-while-revalidate=30':'s-maxage=30, stale-while-revalidate=10');
      } else {
        res.setHeader('Cache-Control',owner.hasKey?'private, no-cache':'private, max-age=20');
        res.setHeader('Vary','Cookie');
        res.setHeader('X-Drawboard-Viewer',owner.hasKey?'artist':'guest');
      }
      if(req.headers['if-none-match']===etag)return res.status(304).end();
      return res.status(200).json(visible);
    }
    if (!['POST','DELETE'].includes(req.method)) return res.status(405).json({});
    if (!process.env.SITE_ORIGIN || req.headers.origin !== process.env.SITE_ORIGIN ||
        req.headers['content-type'] !== 'application/json') return res.status(403).json({});
    if (Number(req.headers['content-length']) > 262144) return res.status(413).json({});
    if (req.method === 'DELETE') {
      const id = query.get('id');
      if (!uuid.test(id)) return res.status(400).json({});
      const store=bucket();
      const page = await store.read(path());
      const entry = page?.data.entries.find(item=>item.id===id);
      if (!entry) return res.status(404).json({});
      if (!owner.owns(entry)) return res.status(403).json({});
      const entries=page.data.entries.filter(item=>item.id!==id);
      await store.write(path(),{...page.data,entries},page.etag);
      pending.delete(path());
      return res.status(204).end();
    }
    const entry = validate(req.body);
    if (!entry) return res.status(400).json({});
    const store=bucket();
    const latest=await store.read(current);
    const {entries,next,updated}=latest?.data||{entries:[]};
    const now = Date.now();
    if (now - updated < 1500) return res.status(429).json({});
    const signed = owner.sign(entry);
    const page = {entries:[signed.stored,...entries], next, updated:now};
    // Keep the public feed small and archive older artwork in linked pages.
    if (page.entries.length > 16 || Buffer.byteLength(JSON.stringify(page)) > 3000000) {
      page.next = randomUUID();
      const older = page.entries.splice(Math.ceil(page.entries.length/2));
      await store.write(key(page.next),{entries:older,next});
    }
    // A concurrent submission must never replace a newer drawing.
    await store.write(current,page,latest?.etag);
    pending.delete(current);
    signed.remember();
    return res.status(201).json(entry);
  } catch (error) {
    if (error instanceof Conflict) return res.status(409).json({});
    console.error('Drawing storage unavailable',error.name);
    return res.status(503).json({});
  }
};
