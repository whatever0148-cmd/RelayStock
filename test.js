'use strict'
const assert=require('node:assert/strict')
const D=require('./tree')
const R=require('./agent')
const train=D.history(18431,3600)
assert.deepEqual(D.train(train),D.root)
const holdout=D.history(93775,1200)
assert.equal(D.root.n,3600)
assert.equal(D.root.late,1141)
const rate=train.reduce((sum,row)=>sum+row.y,0)/train.length
let model=0,constant=0
for(const {x,y} of holdout){
  const prediction=D.predict(x)
  assert.ok(prediction.risk>0&&prediction.risk<1)
  assert.equal(prediction.risk,(prediction.late+1)/(prediction.n+2))
  model+=(prediction.risk-y)**2
  constant+=(rate-y)**2
}
assert.equal(model/1200,D.scores.tree)
assert.equal(constant/1200,D.scores.constant)
assert.ok(model<constant)
console.log('PASS 3600 train, 1200 held out. Brier tree',D.scores.tree.toFixed(5),'constant',D.scores.constant.toFixed(5))

// Recompute arrivals, eligibility and costs directly. Use a triple loop,
// no agent quote tools or split generator. Both methods use the fitted model.
function reference(s){
  const n=s.order-s.onHand
  const options=[]
  if(n<=0)return options
  for(let a=0;a<=(s.closed?0:30);a++)
    for(let b=0;b<=(s.low?8:24);b++)
      for(let c=0;c<=24;c++){
        if(a+b+c!==n)continue
        const quantities=[a,b,c]
        const cost=12*a+16*b+21*c+18*quantities.filter(Boolean).length
        const eta=Math.max(a?46+Math.ceil(a/3):0,b?26+Math.ceil(b/3):0,c?22+Math.ceil(c/3):0)
        const risk=(a*D.predict([42,a,2]).risk+b*D.predict([24,b,1]).risk+c*D.predict([16,c,3]).risk)/n
        options.push({quantities,cost,eta,risk})
      }
  return options.sort((x,y)=>x.cost-y.cost||x.risk-y.risk||x.eta-y.eta)
}
let runs=0,considered=0
for(const low of [false,true])for(const closed of [false,true])
for(const order of [8,13,29,48,67,90,100])for(const limit of [0,5,15,35,100])
for(const budget of [500,760,2000])for(const deadline of [29,50,55,65]){
  const s={...R.defaults,low,closed,order,limit,budget,deadline}
  const all=reference(s)
  const timely=all.filter(o=>o.eta<=deadline&&o.cost<=budget)
  const ok=timely.filter(o=>100*o.risk<=limit)
  const p=R.solve(s)
  assert.equal(p.tried,all.length)
  assert.equal(p.passed,ok.length)
  for(const [actual,expected] of [[p.best,ok[0]],[p.withoutRisk,timely[0]],[p.cheap,all[0]]]){
    assert.deepEqual(actual?.lines.map(l=>l.q),expected?.quantities)
    for(const key of ['cost','risk','eta'])assert.equal(actual?.[key],expected?.[key])
  }
  runs++
  considered+=p.tried
}
console.log('PASS',runs,'scenarios,',considered,'complete splits against independent enumeration')
const a=R.agent()
assert.deepEqual(a.plan.offers.map(o=>o.route.minutes),[42,24,16])
assert.equal(a.plan.tried,526)
assert.equal(a.plan.passed,185)
assert.deepEqual([a.plan.cheap.cost,a.plan.withoutRisk.cost,a.plan.best.cost],[492,504,602])
assert.deepEqual(a.plan.cheap.violations,['arrival','risk'])
const first=a.reserve()
assert.deepEqual(first.items,[12,20,4])
assert.equal(a.reserve(),first)
const copy=R.agent(JSON.parse(JSON.stringify(a.save())))
assert.deepEqual(copy.draft,first)
const corrupt=JSON.parse(JSON.stringify(a.save()))
corrupt.draft.cost=1
assert.equal(R.agent(corrupt).draft,null)
assert.deepEqual(a.reserve({low:true}).items,[12,8,16])
assert.equal(a.draft.cost,662)
assert.ok(a.trace.some(r=>r.tool==='Invalidate'))
assert.equal(a.reserve({closed:true}),null)
assert.equal(a.draft,null)
assert.match(a.plan.reason,/Missing 4/)
assert.equal(a.reserve(),null)
a.change({low:false})
assert.equal(a.plan.best.cost,672)
assert.deepEqual(a.reserve().items,[0,24,12])
a.change({budget:100})
assert.equal(a.draft,null)
assert.equal(a.reserve(),null)
a.change({onHand:48})
assert.equal(a.reserve(),null)
assert.match(a.plan.reason,/covers/)
for(const invalid of [{order:1.5},{budget:-2},{deadline:NaN},{low:1},{limit:101},{order:101}])
  assert.throws(()=>a.change(invalid))
for(let i=0;i<25;i++)a.change({order:47})
assert.equal(a.trace.length,100)
console.log('PASS route times, risk effect, idempotency, restore, stale drafts, disruptions, safe stops, validation and trace bound')
