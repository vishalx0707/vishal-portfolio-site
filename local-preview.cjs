const http=require("node:http"),fs=require("node:fs"),path=require("node:path")
const root=__dirname
const port=Number(process.env.PORT || 4178)
const guestbook=require('./studio/guestbook.cjs')
const types={html:'text/html',js:'text/javascript',css:'text/css',svg:'image/svg+xml',png:'image/png',jpg:'image/jpeg',webp:'image/webp',woff2:'font/woff2',pdf:'application/pdf',mp4:'video/mp4',txt:'text/plain',webm:'video/webm',gif:'image/gif',json:'application/json',ico:'image/x-icon'}
http.createServer((req,res)=>{
 if(!['localhost:'+port,'127.0.0.1:'+port].includes(req.headers.host))return res.writeHead(403).end()
 let uri
 try {uri=decodeURIComponent(new URL(req.url,'http://localhost').pathname)}catch{return res.writeHead(400).end()}
 if(uri==='/api/drawings')return guestbook(req,res)
 if(!['GET','HEAD'].includes(req.method)||uri.includes('\0')||uri.includes(':')||uri.includes('\\')||uri.split('/').some(p=>p.startsWith('.')))return res.writeHead(404).end()
 if(uri.startsWith('/_vercel/')||uri==='/api/views')return res.writeHead(204).end()
 let file=path.resolve(root,'.'+uri)
 if(!file.startsWith(root+path.sep)&&file!==root)return res.writeHead(404).end()
 if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html')
 const ext=path.extname(file).slice(1)
 if(!Object.hasOwn(types,ext)||!fs.existsSync(file)||!fs.statSync(file).isFile())return res.writeHead(404).end()
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Content-Type',types[ext])
 const bytes=fs.statSync(file).size
 const range=/bytes=(\d+)-(\d*)/.exec(req.headers.range||'')
 const start=range?Number(range[1]):0,end=range&&range[2]?Math.min(bytes-1,Number(range[2])):bytes-1
 if(start>end)return res.writeHead(416).end()
 if(range){res.statusCode=206;res.setHeader("Content-Range","bytes "+start+"-"+end+"/"+bytes)}
 res.setHeader('Content-Length',end-start+1)
 res.setHeader('Accept-Ranges','bytes')
 if(req.method==='HEAD')return res.end()
 const stream=fs.createReadStream(file,{start,end})
 res.on('close',()=>stream.destroy())
 stream.pipe(res)
}).listen(port,'127.0.0.1',()=>console.log(root))
