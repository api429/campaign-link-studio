const {test} = require('node:test');
const assert = require('node:assert/strict');
const {build, csv} = require('./links');
const values = {source:'news', medium:'email', campaign:'launch'};
const base = 'https://example.com/';
const one = (s, extras={}, replace=false) => build(s, {...values, ...extras}, replace).rows[0];

test('query before anchor, preserve encoded spaces', () => {
  assert.equal(one(base+'?x=a%20b&x=y#top').final, base+'?x=a%20b&x=y&utm_source=news&utm_medium=email&utm_campaign=launch#top');
});
test('keep a fragment containing question marks', () => {
  assert.equal(new URL(one(base+'#a?b').final).hash, '#a?b');
});
test('round-trip Cyrillic, plus signs and ampersands', () => {
  const term='чай + кофе & молоко';
  assert.equal(new URL(one(base,{term}).final).searchParams.get('utm_term'),term);
});
test('block unsafe and incomplete addresses', () => {
  for(const s of ['javascript:alert(1)','//example.com','file:///tmp','https://','https:///foo',base+'a b',base+'a\tb']) assert.equal(one(s).error,'invalid');
});
test('reject common secrets', () => {
  for(const s of ['https://user@example.com',base+'?api_key=demo',base+'?X-Amz-Signature=demo',base+'?%74oken=demo']) assert.equal(one(s).error,'privateUrl');
});
test('warn on change and ignore empty optional field', () => {
  const s=base+'?utm_source=ref&utm_content=hero';
  assert.equal(one(s).error,'conflict');
  const row=one(s,{},true);
  assert.deepEqual(row.changed,['utm_source']);
  assert.equal(new URL(row.final).searchParams.get('utm_content'),'hero');
});
test('mixed case and repeated tags need consent', () => {
  for(const s of ['UTM_source=news','utm_source=news&utm_source=news']) assert.equal(one(base+'?'+s).error,'conflict');
});
test('same tags are idempotent', () => {
  const url=one(base).final;
  assert.equal(one(url).final,url);
});
test('duplicate after overwrite points to source line', () => {
  const rows=build('\n'+base+'?utm_source=ref\r\n'+base,values,true).rows;
  assert.equal(rows[1].error,'duplicate');
  assert.equal(rows[1].first,2);
});
test('require a campaign', () => assert.equal(build(base,{...values,campaign:' '}).error,'required'));
test('guard large batches and long fields', () => {
  assert.equal(build((base+'\n').repeat(501),values).error,'overflow');
  assert.equal(build(base,{...values,term:'a'.repeat(121)}).error,'longTag');
  assert.equal(one(base+'x'.repeat(8160)).error,'long');
});
test('CSV skips invalid, duplicate and conflicting entries', () => {
  const out=csv(build(['=1+2',base,base,base+'?utm_medium=ads'].join('\n'),values).rows);
  assert.equal(out.split('\r\n').length,3);
  assert.ok(out.startsWith('\uFEFF'));
  assert.ok(!out.includes('1+2'));
});
test('quotes embedded delimiters and escapes quotes', () => {
  assert.ok(csv([one(base+'?x=",=2')]).includes('"https://example.com/?x="",=2"'));
});
test('export guard rejects injected cells', () => {
  assert.throws(()=>csv([{...one(base),input:'=1+1'}]),TypeError);
});
