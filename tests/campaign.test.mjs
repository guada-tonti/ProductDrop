import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import ts from 'typescript';
const compile=source=>`data:text/javascript;base64,${Buffer.from(ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.ESNext}}).outputText).toString('base64')}`;
const launch=compile(await fs.readFile(new URL('../src/data/launch.ts',import.meta.url),'utf8'));
const source=(await fs.readFile(new URL('../src/data/campaign.ts',import.meta.url),'utf8')).replace("'./launch'",JSON.stringify(launch)).replace('import.meta.env.BASE_URL',"'/'");
const {CAMPAIGN_EDITIONS,CAMPAIGN_PRODUCTS,editionStock}=await import(compile(source));
assert.equal(CAMPAIGN_EDITIONS.length,6);
assert.equal(CAMPAIGN_PRODUCTS.length,5);
assert.ok(!CAMPAIGN_PRODUCTS.some(p=>p.segmentId==='orbit-60'),'ORBIT keeps its single original GLB');
for(const p of CAMPAIGN_PRODUCTS){
 assert.equal(p.assetKind,'product-image');
 const asset=new URL('../public'+p.imageUrl,import.meta.url);
 assert.ok((await fs.stat(asset)).size>0);
}
assert.deepEqual(editionStock(100,53),{total:100,sold:53,left:47,soldRatio:.53,leftRatio:.47});
assert.deepEqual(editionStock(0,53),{total:0,sold:0,left:0,soldRatio:0,leftRatio:0});
for(const [total,sold] of [[100,200],[100,-7],[-5,10],[NaN,NaN],[100,Infinity],[10.9,4.7]]){
 const stock=editionStock(total,sold);
 assert.equal(stock.sold+stock.left,stock.total);
 assert.ok(Number.isFinite(stock.soldRatio)&&Number.isFinite(stock.leftRatio));
 assert.ok(stock.sold>=0&&stock.left>=0);
 if(stock.total)assert.equal(stock.soldRatio+stock.leftRatio,1);
}
console.log('PASS: six campaign editions, five real photographic assets, single original ORBIT GLB, derived stock/proportional bars, capacity bounds and invalid data');
