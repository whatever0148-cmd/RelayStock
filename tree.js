'use strict'
const Delay = (() => {
  const features=['Road minutes','Units','Queue depth']
  function history(seed,n){
    let state=seed
    function random(){
      state=(Math.imul(1664525,state)+1013904223)>>>0
      return state/4294967296
    }
    const draw=n=>Math.floor(random()*n)
    return Array.from({length:n},()=>{
      const road=10+draw(51), units=1+draw(36), queue=draw(6)
      const chance=.035+(road>=36?.29:0)+(queue>=4?.23:0)+(units>20?.12:0)
      return {x:[road,units,queue],y:Number(random()<chance)}
    })
  }
  // CART, weighted Gini impurity. Each candidate cut is between distinct values.
  function train(rows,depth=0){
    const n=rows.length,late=rows.reduce((s,r)=>s+r.y,0)
    const node={n,late,p:(late+1)/(n+2)}
    if(depth===3||n<80)return node
    const impurity=(l,k)=>2*l*(k-l)/k
    let score=impurity(late,n)
    for(let f=0;f<features.length;f++){
      const sorted=rows.slice().sort((a,b)=>a.x[f]-b.x[f])
      let l=0
      for(let k=1;k<n;k++){
        l+=sorted[k-1].y
        if(k<40||n-k<40||sorted[k-1].x[f]===sorted[k].x[f])continue
        const cost=impurity(l,k)+impurity(late-l,n-k)
        if(cost<score-1e-10){
          score=cost
          node.f=f
          node.cut=(sorted[k-1].x[f]+sorted[k].x[f])/2
        }
      }
    }
    if(node.f!==undefined){
      const left=r=>r.x[node.f]<=node.cut
      node.left=train(rows.filter(left),depth+1)
      node.right=train(rows.filter(r=>!left(r)),depth+1)
    }
    return node
  }
  const training=history(18431,3600),test=history(93775,1200)
  const root=train(training)
  function predict(x,tree=root){
    const path=[]
    while(tree.left){
      const left=x[tree.f]<=tree.cut
      path.push(features[tree.f]+(left?' ≤ ':' > ')+tree.cut)
      tree=left?tree.left:tree.right
    }
    return {risk:tree.p,path,late:tree.late,n:tree.n}
  }
  function brier(fn){
    return test.reduce((s,r)=>s+(fn(r.x)-r.y)**2,0)/test.length
  }
  const scores={tree:brier(x=>predict(x).risk),constant:brier(()=>root.late/root.n)}
  return {history,train,root,predict,scores,features}
})()
if(typeof module!=='undefined')module.exports=Delay
