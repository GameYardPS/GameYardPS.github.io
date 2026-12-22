import test from 'node:test';
import assert from 'node:assert/strict';
import {levels,timing,summarize,verifyCert,base64url,esc} from './common.js';
import {screenLab} from './screen.js';
import {mouseLab,consoleTests,consoleLab,pointerScale} from './devices.js';
import {keys,keyboardLab} from './keyboard.js';
import {sound} from './sound.js';
import {headset} from './headset.js';
import {issuer} from './verify-key.js';
test('all labs load without external scripts',()=>[screenLab,mouseLab,consoleLab,keyboardLab,sound].forEach(f=>assert.equal(typeof f,'function')));
test('digital full-scale level and silence floor',()=>{
 const v=levels([1,-1,.5,-.5]);assert.equal(v.peak,0);assert.equal(v.saturated,2);
 assert.equal(levels([0,0]).rms,-100);assert.ok(Math.abs(levels([.5,-.5]).rms+6.02)<.01);
});
test('timing excludes too-short samples',()=>{
 assert.equal(timing([2,3]),null);
 assert.equal(timing(Array.from({length:301},(_,i)=>i*1000/60)).hz,60);
 assert.equal(timing([0,1,2,3,4,5,100]).max,95);
});
test('104 distinct physical keys and two transducers',()=>{
 assert.equal(keys.length,104);assert.equal(new Set(keys).size,104);
 assert.match(headset(),/id="ear0"/);assert.match(headset(),/id="ear1"/);
});
test('cursor distance is reported in CSS pixels per inch',()=>{
 assert.equal(pointerScale(300,400,2.54),500);assert.equal(pointerScale(20,0,0),null);
});
test('portable, digital, and optical console differences',()=>{
 assert.equal(consoleTests('Nintendo Switch Lite',true).some(([n])=>/HDMI|أقراص/.test(n)),false);
 assert.equal(consoleTests('PS5',true).length-consoleTests('PS5',false).length,1);
 assert.ok(consoleTests('Nintendo Switch',false).some(([n])=>/البطارية/.test(n)));
});
test('no implicit pass for untested and excluded items',()=>{
 assert.deepEqual(summarize([0,1,2,3,4].map(state=>({state}))),{total:4,done:3,issues:1,warnings:1});
 assert.equal(esc('<"x">'),'&lt;&quot;x&quot;&gt;');
});
test('public verifier accepts only a matching signed document and never an embedded key',async()=>{
 const pair=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
 const key=await crypto.subtle.exportKey('jwk',pair.publicKey);
 const doc={v:1,model:'اختبار',id:'demo',day:'2026-12-22'},enc=new TextEncoder(),payload=base64url(enc.encode(JSON.stringify(doc)));
 const sig=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},pair.privateKey,enc.encode('GameYard.1.'+payload));
 const token=payload+'.'+base64url(new Uint8Array(sig));
 assert.deepEqual(await verifyCert(token,key),doc);
 assert.equal(issuer.d,undefined);await assert.rejects(verifyCert(token,issuer));
 await assert.rejects(verifyCert('test'+token,key));await assert.rejects(verifyCert('bad',key));
});
