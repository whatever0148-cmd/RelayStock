'use strict'
const Relay = (() => {
  const ml=typeof module!=='undefined'?require('./tree'):Delay
  const suppliers=[
    {name:'Foundry',price:12,capacity:30,queue:2},
    {name:'Quay',price:16,capacity:24,queue:1},
    {name:'Summit',price:21,capacity:24,queue:3}
  ]
  // Directed lanes. The drawing uses these node IDs and the returned paths.
  const edges=[['A','X',24],['B','X',6],['X','V',18],['C','V',16]]
  const defaults={order:48,onHand:12,deadline:55,budget:760,limit:15,low:false,closed:false}
  const limits={order:[1,100],onHand:[0,100],deadline:[1,120],budget:[0,5000],limit:[0,100]}
  const valid=s=>s&&Object.keys(limits).every(k=>Number.isInteger(s[k])&&s[k]>=limits[k][0]&&s[k]<=limits[k][1])&&
    typeof s.low==='boolean'&&typeof s.closed==='boolean'
  const tools={
    inventory:s=>Math.max(0,s.order-s.onHand),
    price:(i,q)=>q?suppliers[i].price*q+18:0,
    capacity:(s,i)=>i===1&&s.low?8:suppliers[i].capacity,
    route(s,i){
      const pending=[{path:['ABC'[i]],minutes:0}]
      while(pending.length){
        pending.sort((a,b)=>a.minutes-b.minutes)
        const r=pending.shift(),node=r.path[r.path.length-1]
        if(node==='V')return r
        for(const [a,b,t] of edges){
          if(node===a&&!(s.closed&&a==='A')&&!r.path.includes(b))
            pending.push({path:[...r.path,b],minutes:r.minutes+t})
        }
      }
      return null
    },
    risk:(i,q,route)=>ml.predict([route.minutes,q,suppliers[i].queue]),
    reserve(s,lines){
      return lines.every((line,i)=>{
        if(!line.q)return true
        const route=this.route(s,i)
        return route&&route.minutes===line.road&&line.q<=this.capacity(s,i)&&line.cost===this.price(i,line.q)
      })
    }
  }
  function solve(s,log=()=>{}){
    if(!valid(s))throw Error('Invalid purchasing limits')
    const need=tools.inventory(s)
    log('Inventory',s.order+' requested, '+s.onHand+' in store, '+need+' missing.')
    const offers=suppliers.map((supplier,i)=>{
      const route=tools.route(s,i), stock=tools.capacity(s,i)
      const max=route?Math.min(stock,need):0
      const quotes=Array.from({length:max+1},(_,q)=>({
        q,cost:tools.price(i,q),road:route?.minutes,
        eta:q?route.minutes+2*supplier.queue+Math.ceil(q/3):0,
        ...(q?tools.risk(i,q,route):{risk:0})
      }))
      log('Quote '+ 'ABC'[i],supplier.name+' · '+stock+' available · $'+supplier.price+' each + $18 dispatch · '+
        (route?route.path.join(' → ')+' in '+route.minutes+' road min':'lane closed'))
      return {...supplier,route,stock,max,quotes}
    })
    const result={offers,need,tried:0,passed:0,best:null,withoutRisk:null,cheap:null,reason:''}
    if(!need)result.reason='Stock covers the order. No purchase needed.'
    const available=offers.reduce((n,o)=>n+o.max,0)
    if(available<need)result.reason='Only '+available+' packs reachable. Missing '+(need-available)+'.'
    const better=(a,b)=>!b||a.cost<b.cost||a.cost===b.cost&&(a.risk<b.risk||a.risk===b.risk&&a.eta<b.eta)
    let timely=0,affordable=0
    if(!result.reason)for(let a=0;a<=offers[0].max;a++)for(let b=0;b<=offers[1].max;b++){
      const c=need-a-b
      if(c<0||c>offers[2].max)continue
      const lines=[a,b,c].map((q,i)=>offers[i].quotes[q])
      const cost=lines.reduce((n,r)=>n+r.cost,0)
      const eta=Math.max(...lines.map(r=>r.eta))
      const risk=lines.reduce((n,r)=>n+r.q*r.risk,0)/need
      const violations=[]
      if(eta>s.deadline)violations.push('arrival')
      if(cost>s.budget)violations.push('budget')
      if(risk*100>s.limit)violations.push('risk')
      const split={lines,cost,eta,risk,violations}
      result.tried++
      if(better(split,result.cheap))result.cheap=split
      if(eta<=s.deadline){
        timely++
        if(cost<=s.budget){
          affordable++
          if(better(split,result.withoutRisk))result.withoutRisk=split
        }
      }
      if(!violations.length){
        result.passed++
        if(better(split,result.best))result.best=split
      }
    }
    if(!result.best&&!result.reason)result.reason=!timely?'No complete split arrives on time.':
      !affordable?'Every on-time split exceeds the budget.':'Every affordable, on-time split exceeds the risk limit.'
    log('Decision tree',offers.reduce((n,o)=>n+o.max,0)+' quantity quotes scored. Risk is weighted by pack count.')
    log('Search',result.passed+' of '+result.tried+' complete splits pass. '+(result.best?'Choose '+describe(result.best)+' at $'+result.best.cost+'.':result.reason))
    return result
  }
  function describe(plan){
    return plan.lines.map((line,i)=>line.q?line.q+' '+suppliers[i].name:'').filter(Boolean).join(' + ')
  }
  function agent(saved){
    const restore=saved?.version===1&&valid(saved.state)
    let state=restore?{...saved.state}:{...defaults}
    let trace=restore&&Array.isArray(saved.trace)?saved.trace.slice(-100):[]
    let draft=null,plan,run=restore&&Number.isSafeInteger(saved.run)?saved.run:0
    const log=(tool,message)=>{trace.push({run,tool,message});trace=trace.slice(-100)}
    const makeDraft=()=>({scenario:{...state},packs:plan.need,items:plan.best.lines.map(r=>r.q),cost:plan.best.cost,eta:plan.best.eta,risk:plan.best.risk})
    function refresh(why){
      run++
      log('Observe',why)
      plan=solve(state,log)
      if(draft&&(!plan.best||JSON.stringify(draft)!==JSON.stringify(makeDraft()))){
        draft=null
        log('Invalidate','Prior draft withdrawn. Nothing sent.')
      }
    }
    refresh(restore?'Recheck saved scenario':'Supplier shortfall reported')
    if(restore&&plan.best&&JSON.stringify(saved.draft)===JSON.stringify(makeDraft())){
      draft=makeDraft()
      log('Restore','Local draft verified.')
    }
    function change(patch,why='Constraints updated'){
      const next={...state,...patch}
      if(!valid(next))throw Error('Invalid purchasing limits')
      state=next
      refresh(why)
    }
    function reserve(surprise={}){
      if(!plan.best){log('Stop',plan.reason);return null}
      const actual={...state,...surprise}
      if(!valid(actual))throw Error('Invalid reservation snapshot')
      const available=tools.reserve(actual,plan.best.lines)
      if(!available||JSON.stringify(actual)!==JSON.stringify(state)){
        log('Recheck',available?'Inputs changed. Recheck all splits.':'Reservation rejected. Supply changed. Retry once.')
        change(surprise,'Read fresh reservation snapshot')
      }
      if(!plan.best||!tools.reserve(state,plan.best.lines)){
        draft=null
        log('Stop',plan.reason||'Reservation could not be verified.')
        return null
      }
      if(draft){log('Reuse','Same inputs. Kept one draft.');return draft}
      draft=makeDraft()
      log('Reserve','Dry check passed. One local draft. No order sent.')
      return draft
    }
    return {get state(){return {...state}},get plan(){return plan},get draft(){return draft},
      get trace(){return trace.slice()},change,reserve,
      save:()=>({version:1,state,trace,draft,run})}
  }
  return {defaults,limits,suppliers,edges,tools,solve,agent,describe,valid}
})()
if(typeof module!=='undefined')module.exports=Relay
