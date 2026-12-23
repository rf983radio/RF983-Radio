"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const {create}=require("../i18n.js");
function fakeDocument(){
 const nodes=[
  {key:"nav_listen",textContent:"Listen",getAttribute(n){return n==="data-i18n"?this.key:null;}},
  {key:"hero_intro",textContent:"English",getAttribute(n){return n==="data-i18n"?this.key:null;}}
 ];
 const toggle={textContent:"",attributes:{},setAttribute(n,v){this.attributes[n]=v;}};
 const meta={attributes:{},setAttribute(n,v){this.attributes[n]=v;}};
 return {documentElement:{lang:"en"},title:"",querySelectorAll(){return nodes;},getElementById(){return toggle;},querySelector(){return meta;},nodes,toggle,meta};
}
test("defaults to English and exposes an accessible language switch",()=>{
 const doc=fakeDocument(),i18n=create(doc);i18n.apply();
 assert.equal(doc.documentElement.lang,"en");assert.equal(doc.nodes[0].textContent,"Listen");
 assert.equal(doc.toggle.textContent,"മലയാളം");assert.equal(doc.toggle.attributes["aria-pressed"],"false");
 assert.equal(doc.toggle.attributes["aria-label"],"Switch website language to Malayalam");
 assert.match(doc.title,/Your World/);
});
test("switches interface copy and document metadata to Malayalam",()=>{
 const doc=fakeDocument(),i18n=create(doc);assert.equal(i18n.toggle(),"ml");
 assert.equal(doc.documentElement.lang,"ml");assert.equal(doc.nodes[0].textContent,"കേൾക്കാം");
 assert.match(doc.nodes[1].textContent,/ഒരു സ്റ്റേഷൻ/);assert.equal(doc.toggle.textContent,"English");
 assert.equal(doc.toggle.attributes["aria-pressed"],"true");
 assert.equal(doc.toggle.attributes["aria-label"],"വെബ്സൈറ്റ് ഇംഗ്ലീഷിലേക്ക് മാറ്റുക");assert.match(doc.title,/നിങ്ങളുടെ ലോകം/);
 assert.match(doc.meta.attributes.content,/മലയാളം വാർത്തകൾ/);
});
test("rejects unsupported languages and switches back to English",()=>{
 const doc=fakeDocument(),i18n=create(doc);i18n.setLanguage("ml");
 assert.equal(i18n.setLanguage("fr"),"ml");assert.equal(i18n.t("nav_about"),"ഞങ്ങളെക്കുറിച്ച്");
 assert.equal(i18n.toggle(),"en");assert.equal(doc.documentElement.lang,"en");
});

test("every published interface key has English and Malayalam copy",()=>{
 const {messages}=require("../i18n.js");
 assert.deepEqual(Object.keys(messages.en).sort(),Object.keys(messages.ml).sort());
 for(const [key,value] of Object.entries(messages.ml)) assert.ok(value && value!==key, "missing Malayalam translation: "+key);
});
test("extended listener, schedule and news copy is available in Malayalam",()=>{
 const {messages}=require("../i18n.js");
 for(const key of ["schedule_intro","schedule_footnote","news_intro","news_footnote","music_description","community_description","updates_description","back_to_top","player_connecting","status_unavailable","intro_playing","intro_pause","intro_play_aria","intro_pause_aria"]) assert.ok(messages.ml[key], "missing "+key);
});

test("every HTML translation and accessible-label key exists in both languages",()=>{
 const html=fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8");
 const {messages}=require("../i18n.js");
 const textKeys=[...html.matchAll(/data-i18n="([^"]+)"/g)].map(match=>match[1]);
 const ariaKeys=[...html.matchAll(/data-i18n-aria="([^"]+)"/g)].map(match=>match[1]);
 for(const key of [...textKeys,...ariaKeys]) {
  assert.ok(messages.en[key], "missing English copy: "+key);
  assert.ok(messages.ml[key], "missing Malayalam copy: "+key);
 }
});

test("language-switch and volume accessible labels are translated in both languages", () => {
 const {messages} = require("../i18n.js");
 assert.ok(messages.en.language_switch_to_malayalam);
 assert.ok(messages.en.language_switch_to_english);
 assert.ok(messages.ml.language_switch_to_malayalam);
 assert.ok(messages.ml.language_switch_to_english);
 assert.ok(messages.en.volume_aria);
 assert.ok(messages.ml.volume_aria);
});
