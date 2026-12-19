import {build} from 'esbuild'
import fs from 'node:fs'
const read=path=>fs.readFileSync(path,'utf8')
const result=await build({entryPoints:['src/main.js'],bundle:true,minify:true,format:'iife',target:'chrome105',write:false,loader:{'.jpg':'dataurl','.png':'dataurl'},legalComments:'none'})
const html=read('src/page.html').replace('/*CSS*/',()=>read('src/style.css').replace('TITLEFONT',fs.readFileSync('art/title.ttf').toString('base64'))).replace('/*APP*/',()=>result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'))
const credits=read('node_modules/three/LICENSE')+'\n\n'+read('art/license.txt')
fs.writeFileSync('烬刃.html',html+'\n<!--\n'+credits.replaceAll('--','—')+'\n-->')
console.log('烬刃.html', (Buffer.byteLength(html)/1048576).toFixed(2),'MB')

