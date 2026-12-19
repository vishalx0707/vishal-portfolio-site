// Local preview only. Keep user drawings outside the public document root.
const path=require('node:path')
const fs=require('node:fs')
const drawingOwner=require('./drawing-owner.cjs')
const validate=require('./drawing.cjs')
const store=process.env.PORTFOLIO_GUESTBOOK || path.join(process.env.LOCALAPPDATA || require('node:os').homedir(),'PortfolioStarter','guestbook.json')
let last=0
module.exports=async function guestbook(req,res){
  const send=(code,data)=>{
    res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'})
    res.end(JSON.stringify(data))
  }
  const read=()=>fs.existsSync(store)?JSON.parse(fs.readFileSync(store,'utf8')):[]
  const owner=drawingOwner(req,res,false)
  const save=entries=>{
    fs.mkdirSync(path.dirname(store),{recursive:true})
    fs.writeFileSync(store+'.tmp',JSON.stringify(entries))
    fs.renameSync(store+'.tmp',store)
  }
  try{
    if(req.method==='GET')return send(200,(req.url.endsWith('?all')?read():read().slice(0,16)).map(entry=>owner.visible(entry)))
    if(!['POST','DELETE'].includes(req.method))return send(405,{})
    if(req.headers.origin!=='http://'+req.headers.host||req.headers['content-type']!=='application/json')return send(403,{})
    if(req.method==='DELETE'){
      const id=new URL(req.url,'http://localhost').searchParams.get('id')
      const entries=read(),entry=entries.find(item=>item.id===id)
      if(!entry)return send(404,{})
      if(!owner.owns(entry))return send(403,{})
      save(entries.filter(item=>item.id!==id))
      return send(204)
    }
    let size=0,chunks=[]
    for await(const chunk of req){
      size+=chunk.length
      if(size>262144)return send(413,{})
      chunks.push(chunk)
    }
    let entry
    try{entry=validate(JSON.parse(Buffer.concat(chunks).toString()))}catch{}
    if(!entry)return send(400,{})
    if(Date.now()-last<1200)return send(429,{})
    const signed=owner.sign(entry)
    save([signed.stored,...read()])
    signed.remember()
    last=Date.now()
    send(201,entry)
  }catch{send(500,{})}
}
