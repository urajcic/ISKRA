// Assemble a portable copy which can start locally without a network or a web server.
import fs from 'node:fs'
const read=f=>fs.readFileSync('dist/'+f,'utf8')
const encode=file=>'data:'+({'woff2':'font/woff2',webp:'image/webp',svg:'image/svg+xml'}[file.split('.').at(-1)])+';base64,'+fs.readFileSync('dist/'+file).toString('base64')
const css=read('style.css').replace(/url\(([^)]+)\)/g,(_,f)=>'url('+encode(f)+')')
const licenses=['THREE-LICENSE.txt','ANIMATIONS.txt','font/teko-LICENSE.txt','font/barlow-LICENSE.txt','font/barlow-condensed-LICENSE.txt'].map(read).join('\n')
const lib=read('three.js')
const tail=lib.match(/export\s*\{([^}]+)\};?\s*$/)
if(!tail)throw Error('Unsupported Three.js layout')
const names=tail[1].split(',').map(s=>s.trim().split(/\s+as\s+/)).map(([source,alias])=>alias?alias+':'+source:source)
let js='const T=(()=>{'+lib.slice(0,tail.index)+';return {'+names+'}})();\n'
function game(source){return read('game/'+source+'.js').replace(/^import .*$/gm,'').replace(/^export /gm,'')}
js+='const motion='+game('motion').replace(/^default /m,'')+';\n'
for(const [source,expose] of [['progress','profile,attributes,talents,evolutions,limits,gates,tier,minXP,levelOf,spare,invest,reward,names,passive'],['rules','heroes,clamp,Duel,arts,blitz,tailKeys,pathway'],['gestures','Swipes,strength,FightKeys,physicalKey'],['armor','Warrior'],['arena','Arena'],['sound','play,unlock']]){
 js+='const {'+expose+'}=(()=>{'+game(source)+';return {'+expose+'}})();\n'
}
js+='(()=>{'+game('main')+'})();'
new Function(js)
const html=read('index.html').replace(/<link rel="preload".*?>/g,'').replace(/<a id="offline".*?<\/a>/,'')
 .replaceAll('art/iskra.svg',encode('art/iskra.svg'))
 .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>')
 .replace('<script type="module" src="game/main.js"></script>',()=>'<script type="text/plain" id="licences">'+licenses+'</script><script>\n'+js.replace(/<\/script/gi,'<\\/script')+'\n</script>')
if(/\b(?:src|href)="(?!data:|#)/.test(html))throw Error('Unexpected external dependency')
fs.writeFileSync('dist/Iskra.html',html)
console.log('Offline size',html.length)
