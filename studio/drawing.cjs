const {randomUUID}=require('node:crypto')
const int=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max
function validate(input){
  if(!input || typeof input !== "object")return
  const {strokes,name}=input
  if(typeof name!=='string'||name.length>28||!Array.isArray(strokes)||!strokes.length||strokes.length>240)return
  const v2=input.version===2
  if(v2&&!int(input.paper,2))return
  let count=0
  for(const line of strokes){
    const offset=v2?3:1
    if(!Array.isArray(line)||line.length<offset+2||line.length%2===0||!int(line[0],v2?17:5))return
    if(v2&&(!int(line[1],3)||!int(line[2],100)||!line[2]))return
    count+=(line.length-offset)/2
    if(count>24000||!line.slice(offset).every((n,i)=>int(n,v2?(i%2?1000:1600):(i%2?320:480))))return
  }
  return {id:randomUUID(),name:name.trim(),strokes,...(v2?{version:2,paper:input.paper}:{})}
}
module.exports=validate
