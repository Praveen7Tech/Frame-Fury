import { readFile } from 'node:fs/promises'
import path from 'node:path'
export async function GET(request,{params}) {
 const {file}=await params
 if(file.length!==1||!/^[-\w. ]+\.(png|jpg|jpeg|webp)$/i.test(file[0])) return new Response(null,{status:404})
 const data=await readFile(path.resolve('public/uploads/re-image',file[0])).catch(()=>null)
 return data?new Response(data,{headers:{'content-type':'image/'+path.extname(file[0]).slice(1).replace('jpg','jpeg')}}):new Response(null,{status:404})
}
