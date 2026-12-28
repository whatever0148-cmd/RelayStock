'use strict'
const el=id=>document.getElementById(id)
const pct=r=>(r*100).toFixed(2)+'%'
const key='relaystock.simulation.v1'
let saved,storage=true
try{saved=JSON.parse(localStorage.getItem(key))}catch{storage=false}
let agent=Relay.agent(saved)
const fields=Object.keys(Relay.limits)
function persist(){
  try{localStorage.setItem(key,JSON.stringify(agent.save()))}
  catch{storage=false}
}
function show(title,html){
  el('heading').textContent=title
  el('body').innerHTML=html
  el('modal').showModal()
  el('modal').scrollTop=0
}
function draw(message=''){
  const s=agent.state
  const {need,best,cheap,offers,reason,passed,tried}=agent.plan
  persist()
  el('reserve').disabled=!best
  el('short').innerHTML='<b>'+need+'</b> power packs short'
  el('orderText').textContent='Main stage · '+s.order+' required · '+s.onHand+' on hand'
  el('network').innerHTML=dispatchMap(agent.plan,s)
  el('network').setAttribute('aria-label',offers.map((o,i)=>o.name+': '+(o.route?o.route.minutes+' minutes by road, '+o.stock+' in stock':'lane closed')+', '+(best?.lines[i].q||0)+' packs selected').join('. '))
  el('roadText').textContent=el('network').getAttribute('aria-label').split('. ').join('\n')
  el('stock').querySelector('span').textContent=s.low?'Restore Quay to 24':'Cut Quay stock to 8'
  el('lane').querySelector('span').textContent=s.closed?'Reopen Foundry lane':'Close Foundry lane'
  el('stock').setAttribute('aria-pressed',s.low)
  el('lane').setAttribute('aria-pressed',s.closed)
  el('status').textContent=agent.draft?'DRAFT SAVED':best?'FEASIBLE':need?'BLOCKED':'COVERED'
  el('status').classList.toggle('failed',!best&&need>0)
  el('verdict').innerHTML=best?
    '<div class="measure"><div class="price">$'+best.cost+'</div><p><b>'+best.eta+' min</b>last arrival</p><p><b>'+pct(best.risk)+'</b>late share</p></div><p>'+passed+' of '+tried+' splits meet $'+s.budget+', '+s.deadline+' min and '+s.limit+'% limits.</p>':
    '<h3>'+reason+'</h3><p>'+tried+' complete splits checked. No draft created.</p>'
  el('manifest').innerHTML='<table><thead><tr><th>Supplier</th><th>Packs</th><th>ETA</th><th>Late risk</th><th>Cost</th></tr></thead><tbody>'+
    offers.map((o,i)=>{
      const r=best?.lines[i]
      return '<tr><td>'+'ABC'[i]+' · '+o.name+'<small>$'+o.price+' each · '+(o.route?o.stock+' in stock':'closed')+'</small></td><td><strong>'+(r?.q||0)+'</strong></td>'+
        (r?.q?'<td>'+r.eta+'m</td><td>'+pct(r.risk)+'</td><td>$'+r.cost+'</td>':'<td colspan="3">Unused</td>')+'</tr>'
    }).join('')+'</tbody></table>'
  el('compare').innerHTML=cheap?'<b>Cheapest available · $'+cheap.cost+'</b><p>'+Relay.describe(cheap)+'. '+cheap.eta+' min, '+pct(cheap.risk)+' late share.</p>'+
    (cheap.violations.length?'<p><em>Fails '+cheap.violations.join(' and ')+'.</em> '+(best?'$'+(best.cost-cheap.cost)+' more meets all limits.':'')+'</p>':'<p>This split also meets all limits.</p>'):
    '<p>'+(need?'Restore a route or stock before retrying.':'Inventory already covers the request.')+'</p>'
  const alt=agent.plan.withoutRisk
  if(alt&&alt.risk*100>s.limit){
    el('compare').innerHTML+='<p>Without the risk cap, $'+alt.cost+' arrives in '+alt.eta+' min with '+pct(alt.risk)+' expected late.</p>'
  }
  el("reserve").textContent=agent.draft?"Recheck dry reservation":best?"Run dry reservation":"Reservation unavailable"
  el('draft').hidden=!agent.draft
  el('note').textContent=(message||'No orders sent. One draft at most.')+(storage?' Saved on this device.':' Storage unavailable. Session only.')
  el('count').textContent=agent.trace.length
}
function setFields(){
  fields.forEach(k=>{
    const input=el(k)
    ;[input.min,input.max]=Relay.limits[k]
    input.value=agent.state[k]
  })
}
function edit(){
  const invalid=!el('fields').checkValidity()
  el('error').textContent=invalid?'Enter whole numbers within the limits. The last valid plan is shown.':''
  for(const id of ['reserve','stock','lane','draft'])el(id).disabled=invalid
  if(invalid)return
  const patch=Object.fromEntries(fields.map(k=>[k,Number(el(k).value)]))
  const before=agent.draft
  agent.change(patch)
  draw(before&&!agent.draft?'Old draft withdrawn. Review the new limits.':'')
}
el('fields').oninput=edit
el('fields').onsubmit=e=>e.preventDefault()
function disrupt(k){
  const patch={[k]:!agent.state[k]}
  const prior=agent.draft
  if(prior)agent.reserve(patch)
  else agent.change(patch,k==='low'?'Quay stock changed':'Foundry lane changed')
  draw(!agent.plan.best?'Stopped safely. No active draft.':prior?'Replanned and rechecked. One replacement draft.':'Replanned with current supply.')
}
el('stock').onclick=()=>disrupt('low')
el('lane').onclick=()=>disrupt('closed')
el('reserve').onclick=()=>{
  const prior=agent.draft
  const draft=agent.reserve()
  draw(!draft?'Stopped. No active draft.':prior?'Same draft verified. No duplicate.':'Dry check passed. One local draft. Nothing sent.')
}
el('draft').onclick=()=>{
  const d=agent.draft
  show('Local draft','<p>Simulation only. No supplier received an order.</p><p>'+Relay.describe(agent.plan.best)+'</p><pre>'+JSON.stringify(d,null,2)+'</pre>')
}
el('trace').onclick=()=>{
  show('Agent trace','<p>Newest actions first. Up to 100 entries are kept.</p><ol></ol>')
  for(const row of agent.trace.reverse()){
    const li=document.createElement('li')
    li.textContent='Run '+row.run+' · '+row.tool+' · '+row.message
    el('body').querySelector('ol').append(li)
  }
}
el('model').onclick=()=>{
  const {scores,root}=Delay
  const p=agent.plan
  const example=p.best||p.cheap
  show('Delay model',
    '<p>A three-level decision tree learns from 3,600 fictional deliveries. Delay means missing a quoted arrival. Each leaf uses (late + 1) / (deliveries + 2).</p>'+
    '<h3>Held-out test · 1,200 deliveries</h3><p>Brier score is the mean squared probability error. Lower is better.</p><p><b>Tree '+scores.tree.toFixed(5)+' · Constant '+scores.constant.toFixed(5)+'</b></p><p>The constant predicts the training delay rate of '+pct(root.late/root.n)+'. Both samples use the same simulator with different seeds. Real accuracy is unknown.</p>'+
    '<h3>How the agent chooses</h3><p>Each dispatch adds $18. Arrival takes road time, two minutes per queued job and one minute per three packs rounded up. Late share is the expected fraction of packs delayed, weighted by quantity. It is not the chance of any delay.</p>'+
    '<p>The agent minimises total cost among splits that fill the order within all limits. Ties favour lower risk, then earlier arrival. The cheapest comparison uses reachable stock without the three limits.</p>'+
    (example?'<h3>'+(p.best?'Selected':'Cheapest')+' decision paths</h3>'+example.lines.map((r,i)=>r.q?'<p><b>'+p.offers[i].name+' · '+pct(r.risk)+'</b><br>'+r.road+' road min · '+r.q+' packs · '+p.offers[i].queue+' queued<br>'+r.path.join(' → ')+'<br>'+r.late+' late of '+r.n+' training examples.</p>':'').join(''):'<p>No complete delivery to score.</p>'))
}
el('reset').onclick=()=>{
  agent=Relay.agent()
  setFields()
  el('error').textContent=''
  for(const id of ['stock','lane','draft'])el(id).disabled=false
  draw('Original scenario restored. No active draft.')
}
setFields()
draw()
