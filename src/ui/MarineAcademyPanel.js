// Native DOM learning panel: keyboard, pointer, touch, and screen-reader status.
let panel=null;
let previousFocus=null;
let renderVersion=0;
export function hideMarineAcademyPanel(){
 if(!panel)return;
 renderVersion++;
 panel.style.display='none';
 const restore=previousFocus;
 previousFocus=null;
 if(restore?.isConnected&&typeof restore.focus==='function')restore.focus();
}
export function showMarineAcademyPanel(session,{answer,cancel}={}){
 if(!panel){
  panel=document.createElement('section');
  panel.id='zw-marine-academy';
  panel.setAttribute('role','dialog');
  panel.setAttribute('aria-label','Maritime Academy navigation lesson');
  panel.setAttribute('aria-modal','true');
  Object.assign(panel.style,{
   position:'fixed',top:'50%',left:'50%',transform:'translate(-50%,-50%)',
   width:'min(480px,94vw)',maxHeight:'90vh',overflowY:'auto',overscrollBehavior:'contain',boxSizing:'border-box',padding:'24px',zIndex:'186',
   border:'2px solid #87e2d3',borderRadius:'18px',background:'rgba(10,35,48,.97)',
   color:'#f3f8f5',fontFamily:'system-ui',boxShadow:'0 18px 48px #000a',
   textAlign:'center',pointerEvents:'auto',
  });
  document.body.appendChild(panel);
 }
 panel.setAttribute('aria-label','Maritime Academy navigation lesson');
 if(panel.style.display!=='block')previousFocus=document.activeElement;
 const version=++renderVersion;
 const active=()=>version===renderVersion&&panel.style.display==='block';
 panel.replaceChildren();panel.style.display='block';
 const heading=document.createElement('h2');
 heading.textContent='🎓 Maritime Academy';
 heading.style.cssText='font-size:21px;margin:0 0 6px';
 const progress=document.createElement('p');
 progress.setAttribute('aria-live','polite');
 progress.style.cssText='font-size:13px;color:#a9f1e6';
 progress.textContent='Water Safety & Navigation · '+(session.index+1)+' / '+session.questions.length+' · correct '+session.score;
 const question=document.createElement('p');
 question.style.cssText='background:#17495b;padding:16px;border-radius:11px;font-weight:600;line-height:1.45';
 question.textContent=session.questions[session.index].prompt;
 const hint=document.createElement('p');
 hint.style.cssText='font-size:12px;color:#c3d7dc';
 hint.textContent='Choose a response with 1, 2 or 3, or tap a button. Score at least 3/4 to earn a certificate.';
 panel.append(heading,progress,question,hint);
 session.questions[session.index].choices.forEach((choice,i)=>{
  const button=document.createElement('button');
  button.type='button';
  button.textContent=(i+1)+'. '+choice;
  button.style.cssText='display:block;width:100%;margin:9px 0;padding:12px;border:1px solid #87e2d3;border-radius:10px;background:#205a67;color:white;cursor:pointer;min-height:44px;text-align:left';
  button.addEventListener('click',()=>{if(active())answer?.(i);},{once:true});
  panel.append(button);
 });
 const exit=document.createElement('button');
 exit.type='button';exit.textContent='Leave lesson (no grade)';
 exit.style.cssText='border:none;background:transparent;color:#c1d8d7;text-decoration:underline;margin-top:8px;padding:10px;cursor:pointer';
 exit.addEventListener('click',()=>{if(active())cancel?.();},{once:true});
 panel.append(exit);
 // Keep keyboard navigation inside this active dialog; do not strand focus behind it.
 panel.onkeydown=(event)=>{
  if(!active())return;
  if(event.key==='Escape'){
   event.preventDefault();event.stopPropagation();cancel?.();return;
  }
  if(event.key!=='Tab')return;
  const buttons=Array.from(panel.querySelectorAll('button:not([disabled])'));
  if(!buttons.length)return;
  const first=buttons[0],last=buttons[buttons.length-1];
  if(event.shiftKey&&(document.activeElement===first||!panel.contains(document.activeElement))){
   event.preventDefault();first===last?first.focus():last.focus();
  }else if(!event.shiftKey&&(document.activeElement===last||!panel.contains(document.activeElement))){
   event.preventDefault();first.focus();
  }
 };
 panel.querySelector('button')?.focus();
}

export function showMarineAcademyHubPanel({certified=false,upgrade,lesson,simulator,cancel}={}){
 if(!panel){
  panel=document.createElement('section');
  panel.id='zw-marine-academy';
  panel.setAttribute('role','dialog');
  panel.setAttribute('aria-label','Maritime Academy options');
  panel.setAttribute('aria-modal','true');
  Object.assign(panel.style,{
   position:'fixed',top:'50%',left:'50%',transform:'translate(-50%,-50%)',
   width:'min(480px,94vw)',maxHeight:'90vh',overflowY:'auto',overscrollBehavior:'contain',boxSizing:'border-box',padding:'24px',zIndex:'186',
   border:'2px solid #87e2d3',borderRadius:'18px',background:'rgba(10,35,48,.97)',
   color:'#f3f8f5',fontFamily:'system-ui',boxShadow:'0 18px 48px #000a',
   textAlign:'center',pointerEvents:'auto',
  });
  document.body.appendChild(panel);
 }
 panel.setAttribute('aria-label','Maritime Academy options');
 if(panel.style.display!=='block')previousFocus=document.activeElement;
 const version=++renderVersion;
 const active=()=>version===renderVersion&&panel.style.display==='block';
 panel.replaceChildren();panel.style.display='block';
 const heading=document.createElement('h2');
 heading.textContent='🎓 Maritime Academy';
 heading.style.cssText='font-size:21px;margin:0 0 6px';
 const intro=document.createElement('p');
 intro.textContent=certified
  ?'Choose your next waterfront training activity.'
  :'Complete the Water Safety & Navigation lesson to unlock the advanced helm simulator.';
 intro.style.cssText='font-size:13px;color:#c3d7dc;line-height:1.45;margin:6px 0 14px';
 const makeButton=(label,callback,{disabled=false,quiet=false}={})=>{
  const item=document.createElement('button');
  item.type='button';item.textContent=label;item.disabled=disabled;
  item.style.cssText='display:block;width:100%;margin:9px 0;padding:12px;border:1px solid #87e2d3;border-radius:10px;background:'+
   (quiet?'transparent':'#205a67')+';color:white;cursor:'+(disabled?'not-allowed':'pointer')+
   ';min-height:44px;text-align:center;opacity:'+(disabled?'.55':'1');
  item.addEventListener('click',()=>{if(active()&&!disabled)callback?.();},{once:true});
  panel.append(item);return item;
 };
 panel.append(heading,intro);
 makeButton('Upgrade fishing rod',upgrade);
 makeButton('Water Safety & Navigation lesson',lesson);
 makeButton(certified?'Advanced Helm Simulator':'Advanced Helm Simulator · certificate required',simulator,{disabled:!certified});
 makeButton('Close Academy',cancel,{quiet:true});
 panel.onkeydown=(event)=>{
  if(!active())return;
  if(event.key==='Escape'){event.preventDefault();event.stopPropagation();cancel?.();return;}
  if(event.key!=='Tab')return;
  const buttons=Array.from(panel.querySelectorAll('button:not([disabled])'));
  if(!buttons.length)return;
  const first=buttons[0],last=buttons[buttons.length-1];
  if(event.shiftKey&&(document.activeElement===first||!panel.contains(document.activeElement))){
   event.preventDefault();first===last?first.focus():last.focus();
  }else if(!event.shiftKey&&(document.activeElement===last||!panel.contains(document.activeElement))){
   event.preventDefault();first.focus();
  }
 };
 panel.querySelector('button:not([disabled])')?.focus();
}
