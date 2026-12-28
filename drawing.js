'use strict'
function dispatchMap(plan,state) {
 const acid='#e0ff42',paper='#f3f2db',black='#111c1e',slate='#93a5a1',red='#ff8366'
 const position={A:[161,95],B:[161,239],C:[161,383],X:[386,195],V:[651,244]}
 const paths={AX:'M161 95H294L386 195',BX:'M161 239H342L386 195',XV:'M386 195H535L584 244H651',CV:'M161 383H512L651 244'}
 const line=(d,c,w=1,more='')=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" '+more+'/>'
 const shape=(d,c,s=black,w=1.5)=>'<path d="'+d+'" fill="'+c+'" stroke="'+s+'" stroke-width="'+w+'"/>'
 const box=(x,y,w,h,c,s='none',r=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'" stroke="'+s+'" rx="'+r+'"/>'
 const dot=(x,y,r,c,s=black,w=1)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="'+s+'" stroke-width="'+w+'"/>'
 const text=(x,y,v,c=paper,size=15,weight=600,anchor='start')=>'<text x="'+x+'" y="'+y+'" font-weight="'+weight+'" font-size="'+size+'" fill="'+c+'" text-anchor="'+anchor+'">'+v+'</text>'
 const group=(x,y,body,transform='')=>'<g transform="translate('+x+' '+y+') '+transform+'">'+body+'</g>'
 const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
 let svg='<svg viewBox="0 0 880 474" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" font-family="Helvetica Neue,Arial,sans-serif" stroke-linejoin="round"><defs><pattern id="dots" width="14" height="14" patternUnits="userSpaceOnUse">'+dot(2,2,.85,'#536561','none')+'</pattern><pattern id="stripe" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">'+line('M1 0V6','#152221',2)+'</pattern></defs>'
 svg+=box(0,0,880,474,'#172426')+box(0,0,880,474,'url(#dots)')
 // Survey lines and the canal are illustration. Only marked lanes are graph edges.
 svg+=repeat(14,i=>line('M'+(298+10*i)+' -15q-24 56 53 73t82 53q-4 50 112 24t99 136q-28 110 96 126t101 98','#2b3d3c',1))
 svg+=repeat(8,i=>line('M-20 '+(295+i*10)+'Q156 312 231 '+(303+i*12)+'T458 500','#293b3a',1.2))
 const water='M540 -5V66L458 148V289L406 341V480'
 svg+=line(water,'#577775',47)+line(water,'#132426',44)+line(water,'#264749',37)
 svg+=repeat(5,i=>line('M'+(528+i*6)+' -5V'+(61+i*2)+'L'+(446+i*6)+' '+(143+i*2)+'V'+(284+i*2)+'L'+(394+i*6)+' '+(336+i*2)+'V480','#527473',.8,'stroke-dasharray="22 12 4 8"'))
 for(const [x,y] of [[458,195],[406,383]]){
   svg+=box(x-36,y-19,72,38,'#607b75',black)
   for(let j=-32;j<=32;j+=8)svg+=box(x+j,y-18,3,36,black)
 }
 const selected=plan.best?.lines.map(r=>r.q)||[0,0,0]
 const active=new Set()
 selected.forEach((q,i)=>{
   if(!q)return
   const route=plan.offers[i].route.path
   route.slice(1).forEach((b,k)=>active.add(route[k]+b))
 })
 for(const [a,b] of Relay.edges)svg+=line(paths[a+b],black,24)
 for(const [a,b] of Relay.edges){
  const key=a+b,closed=a==='A'&&state.closed,col=closed?red:active.has(key)?acid:'#697b78'
  svg+=line(paths[key],col,closed?5:16,closed?'stroke-dasharray="8 9"':'')
  if(!closed)svg+=line(paths[key],black,1.8,'stroke-dasharray="8 6"')
 }
 const truck=(x,y,angle)=>group(x,y,
   box(-24,-10,43,20,black,black,3)+box(-20,-8,25,16,paper,black,1)+box(7,-8,12,16,acid,black,2)+
   box(13,-6,4,12,'#344c4c')+box(-18,-6,3,12,slate)+line('M-10 -4l5 4-5 4m5-8 5 4-5 4',black,2),'rotate('+angle+')')
 if(selected[0])svg+=truck(328,132,47)
 if(selected[1])svg+=truck(301,239,0)
 if(selected[2])svg+=truck(565,330,-45)
 if(state.closed)svg+=dot(283,95,17,red)+line('M276 88l14 14m0-14-14 14',black,4)
 function depot(i){
  const color=selected[i]?acid:slate
  let d=shape('M0 45L59 70L135 33L86 13Z','#0b1619','none')
  d+=shape('M10 7L75 34V66L10 39Z',paper)+shape('M75 34L124 10V42L75 66Z','#9baba5')
  d+=shape('M10 7L34 -9L56 3L79 -11L102 1L124 10L75 34Z',paper)
  d+=shape('M10 7L58 -17L81 -7L34 17Z','#c7d1c5')+shape('M34 17L81 -7L101 1L53 25Z','#8c9e99')+shape('M53 25L101 1L124 10L75 34Z',paper)
  d+=repeat(9,k=>line('M'+(15+7*k)+' '+(9+2.9*k)+'l48 -24','#526665',.95))
  d+=shape('M10 7L75 34V42L10 15Z',color)
  d+=repeat(3,k=>group(15+20*k,22+8.4*k,shape('M0 0L14 6V18L0 12Z','#293c3c')+line('M1 4l12 5M1 8l12 5','#91aba1',1.5)))
  d+=shape('M84 35L114 21V46L84 60Z',black)
  d+=repeat(4,k=>line('M86 '+(38+k*5)+'l26 -12','#738581',1.6))
  if(i===0)d+=shape('M20 -1V-34L29 -38V-5Z','#a0ada5')+shape('M20 -34l9 -4 7 3-8 5Z',paper)+shape('M28 -30l8 -5V-5L28 0Z','#697e7c')+line('M21 -23l7 3 7 -4',acid,5)
  if(i===1)d+=repeat(3,k=>group(34+k*16,2+k*6,shape('M0 0l29-14 10 4-29 14Z','#435c5f')+line('M4 0l25 -12',paper,.8)))
  if(i===2)d+=group(63,-9,line('M0 17V-27M-6 16L0 -27L7 16',paper,1.5)+dot(0,-27,3,red))
  return d
 }
 plan.offers.forEach((o,i)=>{
   const k='ABC'[i], [x,y]=position[k],col=selected[i]?acid:paper
   svg+=group(18,y-36,depot(i))
   svg+=dot(x,y,17,col,black,3)+text(x,y+6,k,black,18,800,'middle')
   svg+=text(190,y-36,o.name,col,25,700)+text(190,y-15,o.route?o.stock+' in stock':'Closed',o.route?'#c6d3c8':red,18,500)
   svg+=text(190,y+32,selected[i]?selected[i]+' packs':'No allocation',selected[i]?acid:slate,20)
 })
 svg+=dot(386,195,11,black,slate,2)+dot(386,195,4,paper)+text(393,166,'Junction',paper,16)
 // Open-air festival stage, truss towers and flight cases.
 let stage=shape('M0 133L105 174L201 128L98 88Z','#0c1718','none')
 stage+=shape('M14 121L133 143L184 117L63 98Z','#798b86')+shape('M14 121L133 143V157L14 135Z',paper)+shape('M133 143L184 117V131L133 157Z','#69847d')
 stage+=shape('M51 104V15L169 34V124Z',black,paper)
 stage+=shape('M59 94L59 27L158 42V109Z','#263936','#70847f')
 stage+=repeat(13,i=>{const h=[10,14,29,17,22,46,30,13,25,35,17,13,9][i];return line('M'+(66+i*7)+' '+(67+i)+'v-'+h+'m0 '+h+'v'+h*.38,acid,4)})
 for(const [x,y] of [[41,4],[164,26],[19,14],[141,37]]){
  stage+=group(x,y,line('M0 0V108H9V0Z',paper,1.7)+repeat(9,k=>line('M0 '+k*12+'l9 12m0-12-9 12','#99ada5',1)))
 }
 stage+=shape('M8 9L48 -10L189 14L148 34Z',paper)+shape('M8 9L148 34V47L8 22Z',acid)+shape('M148 34L189 14V26L148 47Z','#91a851')
 stage+=repeat(9,k=>line('M'+(15+14*k)+' '+(10+2.5*k)+'l37 -18','#778883',1))
 stage+=repeat(6,k=>dot(35+18*k,31+3.2*k,3.4,paper))
 for(const x of [32,123])stage+=group(x,83+x*.16,box(0,0,18,29,black,paper)+dot(9,9,5,'#435954',paper)+dot(9,21,5,'#435954',paper))
 stage+=repeat(7,k=>line('M'+(21+15*k)+' '+(128+2.7*k)+'l8 1.4',black,4))
 stage+=repeat(3,k=>group(155+k*14,147-k*6,box(0,0,14,12,'#526665',paper)+line('M1 4h12',paper)))
 svg+=group(653,124,stage)+dot(651,244,12,acid,black,3)+dot(651,244,5,black)
 svg+=text(748,332,'Main stage',paper,24,700,'middle')+text(748,357,'Delivery gate',slate,17,500,'middle')
 const labels={AX:[366,73],BX:[385,271],XV:[531,169],CV:[495,415]}
 for(const [a,b,t] of Relay.edges){
   const [x,y]=labels[a+b]
   svg+=text(x,y,t+' min',active.has(a+b)?acid:'#bbc7c1',19,600,'middle')
 }
 return svg+'</svg>'
}
