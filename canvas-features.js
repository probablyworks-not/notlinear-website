/* Uses the local design library's GSAP runtime (license retained in vendor/).
 * De-slop review: Unslop by Damir Sokolovsky, CC BY 4.0, https://heydamir.design/unslop
 */
(() => {
  const demo=document.querySelector('.ci-demo');
  if(!demo)return;
  const select=s=>demo.querySelector(s);
  const caption=select('.ci-caption');
  const pause=select('[data-ci-pause]');
  const replay=select('[data-ci-replay]');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const first=select('.ci-branch-one'),second=select('.ci-branch-two'),nested=select('.ci-nested'),toolbar=select('.ci-mini-toolbar');
  const links=[...demo.querySelectorAll('.ci-lines path')];
  let timeline,userPaused=false,inView=false;
  function connect(){
    const stage=select('.ci-stage');
    const documentCard=select('.ci-document');
    if(innerWidth<=700){
      first.style.top=`${documentCard.offsetTop+documentCard.offsetHeight+24}px`;
      second.style.top=`${first.offsetTop+first.offsetHeight+24}px`;
      nested.style.top=second.style.top;
    }else{
      first.style.top='44px';
      second.style.top=`${Math.max(344,first.offsetTop+first.offsetHeight+24)}px`;
      nested.style.top='232px';
    }
    const minimum=innerWidth<=700?960:660;
    stage.style.height=`${Math.max(minimum,...[documentCard,first,second,nested].map(c=>c.offsetTop+c.offsetHeight+24))}px`;
    const svg=select('.ci-lines');
    svg.setAttribute('viewBox',`0 0 ${stage.clientWidth} ${stage.clientHeight}`);
    const join=(from,to,line,source)=>{
      const a={x:from.offsetLeft+from.offsetWidth,y:from.offsetTop+from.offsetHeight*.6};
      const b={x:to.offsetLeft,y:to.offsetTop+to.offsetHeight*.45};
      if(source){const r=source.getClientRects();const rect=r[r.length-1];const origin=stage.getBoundingClientRect();a.x=rect.right-origin.left;a.y=rect.top-origin.top+rect.height/2;}
      if(innerWidth<=700&&to===nested){a.x=from.offsetLeft+from.offsetWidth/2;a.y=from.offsetTop+from.offsetHeight;b.x=to.offsetLeft+to.offsetWidth/2;b.y=to.offsetTop;line.setAttribute('d',`M${a.x} ${a.y} C${a.x} ${a.y+25} ${b.x} ${b.y-25} ${b.x} ${b.y}`);}
      else line.setAttribute('d',`M${a.x} ${a.y} C${a.x+20} ${a.y} ${b.x-20} ${b.y} ${b.x} ${b.y}`);
    };
    join(select('.ci-document'),first,links[0],select('.ci-source span'));join(select('.ci-document'),second,links[1],select('.ci-source-secondary'));join(first,nested,links[2],select('.ci-nested-source')); 
    const source=select('.ci-source').getBoundingClientRect(),bounds=stage.getBoundingClientRect();
    toolbar.style.top=`${source.top-bounds.top-toolbar.offsetHeight-8}px`;
    toolbar.style.left=`${Math.max(8,source.left-bounds.left+24)}px`;
  }
  function text(value){caption.textContent=value;}
  function sync(){timeline?.paused(userPaused||!inView||document.hidden||motion.matches);pause.setAttribute('aria-label',userPaused?'Play Canvas animation':'Pause Canvas animation');pause.innerHTML=`<i class="ti ti-player-${userPaused?'play':'pause'}" aria-hidden="true"></i>`;}
  const prompt=select('.ci-compose-prompt');
  const answer=select('.ci-nested-source mark');
  const reply=select('.ci-nested-source');
  const question=first.querySelector('.ci-user').textContent;
  const answerText=answer.textContent;
  function initialize(){
    timeline?.kill();
    answer.textContent=answerText;
    reply.style.minHeight='';
    reply.style.minHeight=`${reply.offsetHeight}px`;
    connect();
    if(motion.matches||!globalThis.gsap){
      [first,second,nested,reply,...links].forEach(el=>{el.style.opacity='1';el.style.visibility='visible';el.style.transform='none';});
      toolbar.style.opacity='0';prompt.textContent=question;prompt.dataset.typing='false';
      text('Rich answers. Connected branches. Room to go deeper.');return;
    }
    const writing={question:0,answer:0};
    const reset=()=>{
      demo.dataset.highlight='false';demo.dataset.second='false';demo.dataset.sending='false';
      prompt.textContent='';prompt.dataset.typing='false';answer.textContent='';
      writing.question=0;writing.answer=0;
      text('Start with a document on your canvas.');
    };
    timeline=gsap.timeline({paused:true,repeat:-1,repeatDelay:.8});
    timeline.set([first,second,nested,toolbar,reply,...links],{autoAlpha:0}).set([first,second,nested],{y:8})
      .call(reset)
      .call(()=>{demo.dataset.highlight='true';text('Highlight the passage you want to ask about.');},[],1)
      .to(toolbar,{autoAlpha:1,duration:.25},2.1)
      .call(()=>{prompt.dataset.typing='true';text('Type a question for the AI about your selection.');},[],2.5)
      .fromTo(writing,{question:0},{question:question.length,duration:2,ease:'none',immediateRender:false,onUpdate:()=>{prompt.textContent=question.slice(0,Math.floor(writing.question));}},2.6)
      .call(()=>{prompt.dataset.typing='false';},[],4.6)
      .call(()=>{demo.dataset.sending='true';text('Send your question. The selected passage goes with it.');},[],5.3)
      .to(toolbar,{autoAlpha:0,duration:.2},5.7)
      .to(links[0],{autoAlpha:.55,duration:.35},6)
      .to(first,{autoAlpha:1,y:0,duration:.4,ease:'power2.out'},6)
      .to(reply,{autoAlpha:1,duration:.15},6.5)
      .call(()=>text('The AI replies in a branch beside the source.'),[],6.5)
      .fromTo(writing,{answer:0},{answer:answerText.length,duration:2.6,ease:'none',immediateRender:false,onUpdate:()=>{answer.textContent=answerText.slice(0,Math.floor(writing.answer));}},6.6)
      .call(()=>{demo.dataset.second='true';text('Ask about another passage. Keep both conversations in view.');},[],11)
      .to(links[1],{autoAlpha:.55,duration:.35},11)
      .to(second,{autoAlpha:1,y:0,duration:.4,ease:'power2.out'},11)
      .to(links[2],{autoAlpha:.55,duration:.35},14)
      .to(nested,{autoAlpha:1,y:0,duration:.4,ease:'power2.out'},14)
      .call(()=>text('Branch from a branch. Every idea stays connected.'),[],14)
      .to({}, {duration:4},14.4)
      .to([first,second,nested,...links],{autoAlpha:0,duration:.3},18.4);
    sync();
  }
  pause.addEventListener('click',()=>{userPaused=!userPaused;sync();});
  replay.addEventListener('click',()=>{userPaused=false;timeline?.restart();sync();});
  new IntersectionObserver(es=>{inView=es[0].isIntersecting;sync();},{threshold:.2}).observe(demo);
  new ResizeObserver(connect).observe(select('.ci-stage'));
  document.addEventListener('visibilitychange',sync);motion.addEventListener('change',initialize);
  document.fonts?.ready.then(connect);
  initialize();
})();
