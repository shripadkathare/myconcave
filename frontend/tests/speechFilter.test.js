import test from 'node:test'
import assert from 'node:assert/strict'
import {cleanTranscript,audioGate,rms} from '../src/speechFilter.js'

test('remove recognition loops while retaining ordinary thanks and surrounding speech',()=>{
 assert.equal(cleanTranscript('Thank you. '.repeat(60)),'')
 assert.equal(cleanTranscript('Thank you for asking.'),'Thank you for asking.')
 assert.equal(cleanTranscript('I led the team. Thank you. Thank you. Thank you. We shipped.'),'I led the team. We shipped.')
})
test('bound quiet frames around speech',()=>{
 const gate=audioGate()
 const quiet=new Float32Array(1600).fill(.0001)
 const loud=new Float32Array(1600).fill(.02)
 for(let i=0;i<100;i++)assert.equal(gate(quiet,rms(quiet)).length,0)
 assert.equal(gate(loud,rms(loud)).length,3)
 for(let i=0;i<5;i++)assert.equal(gate(quiet,rms(quiet)).length,1)
 assert.equal(gate(quiet,rms(quiet)).length,0)
})

test('hide the first phantom result, including interim and final variants',()=>{
 for(const text of ['Thank you','Thank you.','THANK YOU!','thankyou','Thank-you…','Thank you. Thank you.', 'Thank you. Thank you. Thank']){
  assert.ok(!/thank\s*you/i.test(cleanTranscript(text)),text)
 }
})
test('remove standalone recognizer output before, during and after an answer',()=>{
 for(const text of ['Thank you. We shipped.','We shipped. Thank you.', 'We shipped Thank you','We shipped. Thank you. Thank you.']){
  assert.equal(cleanTranscript(text),text.includes('shipped.')?'We shipped.':'We shipped')
 }
 assert.equal(cleanTranscript('I wrote tests. Thank you. We shipped.'),'I wrote tests. We shipped.')
 assert.equal(cleanTranscript('I want to thank you for your time.'),'I want to thank you for your time.')
})
