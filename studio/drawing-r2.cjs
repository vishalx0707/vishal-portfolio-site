'use strict';
const {AwsClient}=require('aws4fetch');
const {createHash}=require('node:crypto');
const uuid=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;
const latest='drawings/latest.json';
class Conflict extends Error {}

function key(cursor) {
  if (!cursor) return latest;
  if (!uuid.test(cursor)) throw new Error('Invalid page');
  return 'drawings/'+cursor+'.json';
}

// Vercel server environment only. No public bucket endpoint or presigned URLs.
function bucket(config=JSON.parse(process.env.DRAWBOARD_R2 || '{}')) {
  const {accountId,bucket,accessKeyId,secretAccessKey}=config;
  if (!/^[a-f0-9]{32}$/.test(accountId) || !/^[a-z0-9-]{3,63}$/.test(bucket) ||
      !accessKeyId || !secretAccessKey) throw new Error('Missing R2 settings');
  const client=new AwsClient({accessKeyId,secretAccessKey,service:'s3',region:'auto',retries:0});
  const base='https://'+accountId+'.r2.cloudflarestorage.com/'+bucket+'/';

  async function request(path,init) {
    if (path!==latest && (!path.startsWith('drawings/') || !uuid.test(path.slice(9,-5)) ||
        !path.endsWith('.json'))) throw new Error('Invalid key');
    return client.fetch(base+path,{...init,redirect:'error',signal:AbortSignal.timeout(6500)});
  }
  async function read(path) {
    const res=await request(path,{method:'GET',headers:{'accept-encoding':'identity'}});
    if (res.status===404) {
      const body=await res.text();
      if (body.includes('<Code>NoSuchKey</Code>')) return null;
      throw new Error('R2 bucket unavailable');
    }
    if (!res.ok) throw new Error('R2 read failed');
    // Compression can mark the S3 object tag weak. If-Match needs the quoted tag.
    const etag=res.headers.get('etag')?.replace(/^W\//,'');
    const data=await res.json();
    if (!etag || !Array.isArray(data?.entries) || (data.next && !uuid.test(data.next))) {
      throw new Error('Invalid R2 page');
    }
    return {data,etag};
  }
  async function write(path,data,etag) {
    const body=JSON.stringify(data);
    const headers={'content-type':'application/json',
      'x-amz-content-sha256':createHash('sha256').update(body).digest('hex'),
      ...(etag?{'if-match':etag}:{'if-none-match':'*'})};
    const res=await request(path,{method:'PUT',headers,body});
    await res.body?.cancel();
    if (res.status===409 || res.status===412) throw new Conflict();
    if (!res.ok) throw new Error('R2 write failed');
  }
  return {read,write};
}
module.exports={bucket,Conflict,uuid,key,latest};
