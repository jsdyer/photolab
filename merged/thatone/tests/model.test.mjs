import assert from 'node:assert/strict';
import {test} from 'node:test';
import {position,invite,choose,fresh,readChoice,pickStatus} from '../web/model.mjs';
test('proportional coordinates are independent of screen width',()=>{
 for(const width of [180,500,1100])assert.deepEqual(position(10+width*.25,20+30,{left:10,top:20,width,height:60}),{x:.25,y:.5});
})
test('fallback is distinct and selecting another item resets sold state',()=>{
 const a=choose(fresh(),'primary',{x:.2,y:.8});
 const b=choose(a,'backup',{x:.5,y:1});b.state='sold';
 assert.match(pickStatus(b),/Look for B/);
 assert.equal(choose(b,'primary',{x:0,y:.9}).state,'picking');
 assert.throws(()=>readChoice({...b,qty:100}));
 assert.throws(()=>readChoice({...b,primary:{x:.4,y:NaN}}));
 assert.throws(()=>readChoice({...b,note:'X'.repeat(91)}))
})
test('only complete invitation fragments accepted',()=>{
 const hash='#pick=1798250000000-'+'a'.repeat(32)+'.'+'1'.repeat(64);
 assert(invite(hash));assert(!invite(hash+'-'));assert(!invite(hash.slice(1)))
})
