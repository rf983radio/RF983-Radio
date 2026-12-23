"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { create } = require("../public-feed-view.js");
class Element {
  constructor(tag) {
    this.tagName = tag; this.children = []; this.attributes = {}; this.className = ""; this.textContent = "";
    this.classList = {
      add: name => { this.className = [this.className, name].filter(Boolean).join(" "); },
      remove: name => { this.className = this.className.split(/\s+/).filter(value => value && value !== name).join(" "); }
    };
  }
  setAttribute(name, value) { this.attributes[name] = String(value); }
  append(...nodes) { this.children.push(...nodes); }
  appendChild(node) { this.children.push(node); return node; }
  replaceChildren(...nodes) { this.children = nodes; }
}
function harness() {
  const document = { createElement: tag => new Element(tag) };
  const view = create(document), target = new Element("div");
  const messages = {
    feed_loading_news:"Loading Malayalam news…", feed_loading_schedule:"Loading schedule…",
    feed_empty_news:"No Malayalam bulletins.", feed_empty_schedule:"No programmes.",
    feed_label_news:"Malayalam news", feed_label_schedule:"On the schedule",
    feed_stale:"Showing the last successful update."
  };
  return { view, target, translate:key=>messages[key]||key };
}
test("loading state is announced and marks the feed busy",()=>{
  const h=harness(); h.view.loading(h.target,"feed_loading_news",h.translate);
  assert.equal(h.target.attributes["aria-busy"],"true");
  assert.match(h.target.className,/is-loading/);
  assert.equal(h.target.children[0].attributes.role,"status");
  assert.equal(h.target.children[0].textContent,"Loading Malayalam news…");
});
test("news headlines are tagged Malayalam for assistive technology",()=>{
  const h=harness();
  h.view.render(h.target,[{title:"മലയാളം വാർത്ത",start_at:"2026-12-23T09:00:00+05:30"}],{
    kind:"news",emptyKey:"feed_empty_news",translate:h.translate,formatTime:()=>"Wed, 9:00 am IST"
  });
  const card=h.target.children[0];
  assert.equal(h.target.attributes["aria-busy"],"false");
  assert.equal(card.children[1].textContent,"Malayalam news");
  assert.equal(card.children[2].lang,"ml");
  assert.equal(card.children[2].textContent,"മലയാളം വാർത്ത");
});
test("schedule cards use the programme label and cap displayed items at forty",()=>{
  const h=harness(),items=Array.from({length:45},(_,i)=>({title:"Programme "+i,start_at:"2026-12-23T09:00:00+05:30"}));
  h.view.render(h.target,items,{kind:"schedule",emptyKey:"feed_empty_schedule",translate:h.translate,formatTime:()=>"Wed, 9:00 am IST"});
  assert.equal(h.target.children.length,40);
  assert.equal(h.target.children[0].children[1].textContent,"On the schedule");
});
test("empty feeds render an accessible empty state and clear busy styling",()=>{
  const h=harness(); h.view.loading(h.target,"feed_loading_news",h.translate);
  h.view.render(h.target,[],{kind:"news",emptyKey:"feed_empty_news",translate:h.translate,formatTime:() => ""});
  assert.equal(h.target.attributes["aria-busy"],"false");
  assert.equal(h.target.className,"");
  assert.equal(h.target.children[0].className,"feed-empty");
  assert.equal(h.target.children[0].textContent,"No Malayalam bulletins.");
});
test("stale content remains visible with a live warning",()=>{
  const h=harness();
  h.view.render(h.target,[{title:"മലയാളം വാർത്ത",start_at:"2026-12-23T09:00:00+05:30"}],{
    kind:"news",emptyKey:"feed_empty_news",stale:true,translate:h.translate,formatTime:()=>"Wed, 9:00 am IST"
  });
  assert.equal(h.target.children.length,2);
  assert.equal(h.target.children[1].attributes.role,"status");
  assert.equal(h.target.children[1].textContent,"Showing the last successful update.");
});
