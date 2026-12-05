import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const read = path => fs.readFileSync(new URL('../covered-call-lab/' + path, import.meta.url), 'utf8');
const html = read('index.html');
assert.match(html, /src="tracker\.js\?v=3\.0\.0-sandbox-payoff-1"/);
const ids = new Map();
const element = () => ({innerHTML:'', textContent:'', className:'', querySelector(){return null;}, querySelectorAll(){return [];}, addEventListener(){}, prepend(){}, appendChild(){}, insertAdjacentHTML(){}, remove(){}, setAttribute(){}});
const document = {getElementById(id){if(!ids.has(id))ids.set(id,element());return ids.get(id);},createElement:element,querySelectorAll(){return [];}};
const ctx = {structuredClone,URLSearchParams,location:{search:'',hostname:'127.0.0.1'},document,console,setTimeout(){},clearTimeout(){},addEventListener(){},MDLMarket:{get(){return null;},status(){return {};},holdingsTickers(){return [];},benchmarkTickers(){return [];},syncTags(){},setPortfolioSource(){},async loadSnapshot(){}}};
ctx.window=ctx;
vm.createContext(ctx);
const run=code=>vm.runInContext(code,ctx);
for(const [,file] of html.matchAll(/<script src="([^?"\/]+)(?:\?[^"]*)?"><\/script>/g)) {
  if(file!=='market.js')run(read(file));
}
assert.equal(run("typeof sandboxPage"),"function");
for(const [basis,strike,premium,ending,best,hold,covered] of [
  [110,105,1.5,120,-3.5,10,-3.5],
  [100,105,1.5,103,6.5,3,4.5],
  [100,105,1.5,110,6.5,10,6.5],
  [106.5,105,1.5,104,0,-2.5,-1],
  [110,105,1.5,0,-3.5,-110,-108.5],
]) {
  run('sandboxState='+JSON.stringify({costBasis:basis,sharePrice:100,strike,premium,days:30,endingPrice:ending}));
  const m=run('sandboxCalc()');
  const view=run('sandboxPage()');
  assert.equal(m.maxProfit,best);
  assert.equal(m.holdPL,hold);
  assert.equal(m.totalPL,covered);
  const usd=n=>n.toLocaleString('en-US',{style:'currency',currency:'USD'});
  assert.ok(view.includes('Best-case P/L per share <b>'+usd(best)+'</b>'));
  assert.ok(view.includes('Hold only P/L per share</span><b>'+usd(hold)+'</b>'));
  assert.ok(view.includes('Covered call P/L per share</span><b>'+usd(covered)+'</b>'));
  assert.match(view,/Green: hold shares only/);
  assert.doesNotMatch(view,/own stock \+ premium/);
}
console.log('5 Sandbox payoff and rendered comparison cases passed.');
