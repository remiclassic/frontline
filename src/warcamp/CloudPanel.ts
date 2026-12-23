import { gameDialog } from '../ui/ScreenExit';
import {badgePanel} from './CampBadges';
import { captainSlots } from '../core/Captain';
import { checkpointSummary } from '../core/CloudSnapshot';
import { cloud,download,history,linked,sync } from '../core/Cloud';
import { heads,resume,resolveConflict,recoveryKey,recoverVersion,type Result } from '../core/CloudHandoff';

export function openCloud(play?:(slot:string)=>void,start?:()=>Promise<Result>,offlineSlot?:string){
  // With no roster to return to, authentication is the entire entry screen.
  const required=!play;
  function enter(slot:string){
    if(!box.open)return;
    box.close();
    play?.(slot);
  }
  async function proceed(result:Result){
    const c=result.conflict;
    if(!c){enter(result.slot);return;}
    body.replaceChildren();
    status.textContent=c.head.name+' · Both saves changed';
    label('This device','h3');
    label(checkpointSummary(c.local,c.head.captain,c.remote));
    label('Cloud v'+c.head.revision+' · '+new Date(c.head.saved_at).toLocaleString(),'h3');
    label(checkpointSummary(c.remote,c.head.captain,c.local));
    label('Choose the progress to continue. The other version stays in cloud history or as the last device backup.');
    button('Use this device',async()=>enter((await resolveConflict(c,true)).slot));
    button('Use cloud save',async()=>enter((await resolveConflict(c,false)).slot));
    button('Back without changes',()=>render());
  }
  const box=gameDialog(required ? 'account-entry' : 'cloud-panel');
  box.innerHTML='<header><h2>Account</h2><button>Close</button></header><p role="status"></p><section></section>';
  const body=box.querySelector('section')!,status=box.querySelector('p')!;
  box.querySelector('button')!.onclick=()=>box.close();
  const title=box.querySelector('h2')!;
  if(required){

    const panel=document.createElement('div');
    panel.className='entry-panel';
    panel.append(title,status,body);
    box.replaceChildren(panel);
    box.insertAdjacentHTML('afterbegin','<div class="entry-logo" role="img" aria-label="Frontline Ascendant"></div>');
    title.id='account-title';
    box.setAttribute('aria-labelledby',title.id);

    box.setAttribute('closedby','none');
    box.oncancel=e=>e.preventDefault();
    box.onkeydown=e=>{
      if(e.key==='Escape')e.preventDefault();
      if(e.key==='Enter'&&e.target instanceof HTMLInputElement&&!e.isComposing){
        e.preventDefault();
        body.querySelector('button')?.click();
      }
    };
  }
  document.body.append(box);
  box.showModal();
  async function run(task:()=>Promise<void>){
    body.inert=true;
    status.textContent='Connecting…';
    try{await task();}catch(e){
      status.textContent=e instanceof Error?e.message:'Connection failed. Retry.';
      if(start&&!body.childElementCount){
        button('Retry',async()=>proceed(await start()));
        if(offlineSlot!==undefined)button('Play offline',async()=>enter(offlineSlot));
      }
    }
    finally{body.inert=false;if(required&&!body.contains(document.activeElement))body.querySelector<HTMLElement>('input,button')?.focus();if(status.textContent==='Connecting…')status.textContent='';}
  }
  function label(text:string,tag='p'){
    const el=document.createElement(tag);
    el.textContent=text;
    body.append(el);
  }
  function button(text:string,task:()=>Promise<void>){
    const btn=document.createElement('button');
    btn.textContent=text;
    if(required)btn.setAttribute('aria-label',text);
    btn.onclick=()=>void run(task);
    body.append(btn);
  }
  function input(type:string,placeholder:string){
    const el=document.createElement('input');
    el.type=type;
    el.placeholder=placeholder;
    el.setAttribute('aria-label',placeholder);
    body.append(el);
    return el;
  }
  async function render(message='',afterLogin=false,mode?:'login'|'create'){
    body.replaceChildren();
    const user=(await cloud.auth.getSession()).data.session?.user;
    status.textContent=message;
    if(!user){
      if(required&&!mode){
        title.innerHTML='<span>Welcome to</span>Frontline';
        status.textContent='You’re signed out.';
        label('Log in to choose your Captain or create a new account to begin.');
        button('Log in',()=>render('',false,'login'));
        button('Create new account',()=>render('',false,'create'));
        return;
      }
      if(mode){
        title.textContent=mode==='login'?'Log in':'Create new account';
        label(mode==='login'?'Enter your account email to receive a login code.':'We’ll send a code to verify your email. No password needed.');
      }else label('Sign in or create an account. Email codes also recover your account on another device. Captains save automatically while you play.');
      const email=input('email','Email address');
      email.autocomplete='email';
      button('Email me a code',async()=>{
        const address=email.value.trim();
        if(!address||!email.checkValidity())throw Error('Enter a valid email address.');
        const {error}=await cloud.auth.signInWithOtp({email:address,options:{shouldCreateUser:mode!=='login'}});
        if(error)throw error;
        body.replaceChildren();
        status.textContent='Enter the code sent to '+address;
        const code=input('text','Sign-in code');
        code.autocomplete='one-time-code';
        code.inputMode='numeric';
        button('Verify code',async()=>{
          const {error}=await cloud.auth.verifyOtp({email:address,token:code.value.trim(),type:'email'});
          if(error)throw error;
          await render('',true);
        });
        button('Start over',()=>render());
      });
      if(mode!=='create')button('Use an existing password',async()=>{
        body.replaceChildren();
        label('For accounts that already have a password. You can also sign in with an email code.');
        const address=input('email','Email address');address.autocomplete='username';address.value=email.value.trim();
        const password=input('password','Password');password.autocomplete='current-password';
        button('Sign in',async()=>{
          if(!address.value.trim()||!address.checkValidity()||!password.value)throw Error('Enter your email and password.');
          const {error}=await cloud.auth.signInWithPassword({email:address.value.trim(),password:password.value});
          password.value='';
          if(error)throw Error('Sign-in failed. Check your details or use an email code.');
          await render('',true);
        });
        button('Use email code',()=>render('',false,mode));
      });
      if(required)button('Back',()=>render());
      return;
    }
    if(required){location.reload();return;}
    const owner=user.id;
    label(user.is_anonymous?'Guest account':user.email??'Signed in');
    if(user.is_anonymous){
      label('Secure your account to play on another device or recover your Captains after clearing browser data.');
      button('Secure my account · Add email',async()=>{
        body.replaceChildren();
        label('Add a new email to this guest account. Keep this browser signed in until you confirm the change.');
        const address=input('email','Email address');
        address.autocomplete='email';
        button('Send confirmation',async()=>{
          const email=address.value.trim();
          if(!email||!address.checkValidity())throw Error('Enter a valid email address.');
          if((await cloud.auth.getSession()).data.session?.user.id!==owner)throw Error('Account changed.');
          const {error}=await cloud.auth.updateUser({email});
          if(error)throw error;
          body.replaceChildren();
          label('Check your email. Enter the code here or follow the confirmation link, then check your account.');
          const code=input('text','Confirmation code');code.autocomplete='one-time-code';
          button('Verify code',async()=>{
            if((await cloud.auth.getSession()).data.session?.user.id!==owner)throw Error('Account changed.');
            const {data,error}=await cloud.auth.verifyOtp({type:'email_change',email,token:code.value.trim()});
            if(error||data.user?.id!==owner||data.user.is_anonymous)throw Error('Unable to verify this change. Check the confirmation email.');
            await render('Account secured.');
          });
          button('Check confirmation',async()=>{
            const {data,error}=await cloud.auth.refreshSession();
            if(error||data.user?.id!==owner||data.user.is_anonymous||data.user.email!==email.toLowerCase())
              throw Error('Waiting for confirmation. Check your email.');
            await render('Account secured.');
          });
          button('Back',()=>render());
        });
        button('Back',()=>render());
      });
    }
    button(user.is_anonymous?'Sign out · Use an existing account':'Sign out',async()=>{
      if(user.is_anonymous&&!confirm('This guest account cannot be recovered after sign-out. Secure it first to keep online access to these Captains. Sign out anyway?'))return;
      const {error}=await cloud.auth.signOut({scope:'local'});
      if(error)throw error;
      // The session listener reloads into the account screen.
    });
    button('Refresh',()=>render());
    const versions=await history(owner);
    const roster=heads(versions);
    if(afterLogin&&roster.length){
      await proceed(await resume(owner,roster[0].captain));
      return;
    }
    badgePanel(body,owner);
    button('Check account purchases',async()=>{
      const current=async()=>(await cloud.auth.getSession()).data.session?.user.id;
      if(await current()!==owner)throw Error('Account changed. Reopen cloud saves.');
      const {data,error}=await cloud.rpc('owned_products');
      if(error||!Array.isArray(data))throw Error('Could not verify purchases. Try again when online.');
      if(await current()!==owner)throw Error('Account changed. Reopen cloud saves.');
      const items=data.map(row=>String(row.item)).sort();
      status.textContent=items.length?'Owned on this account · '+items.join(' · '):'No purchases on this account.';
    });
    label('Account Captains','h3');
    if(!roster.length)label('Choose a Captain and play to start saving automatically.');
    for(const head of roster){
      const source=head.captain;
      button('Continue '+head.name,async()=>proceed(await resume(owner,source)));
      label('v'+head.revision+' · '+new Date(head.saved_at).toLocaleString());
      const list=versions.filter(v=>v.captain===source&&v.revision!==head.revision);
      const backup=localStorage.getItem(recoveryKey(owner,source));
      if(!list.length&&!backup)continue;
      const section=document.createElement('details');
      section.innerHTML='<summary>Recover earlier progress</summary><p>Recovery replaces current progress in the same slot. The next sync saves it as a new version.</p>';
      body.append(section);
      const select=document.createElement('select');
      select.setAttribute('aria-label','Earlier checkpoint for '+head.name);
      for(const v of list)select.add(new Option('v'+v.revision+' · '+new Date(v.saved_at).toLocaleString()));
      if(backup)select.add(new Option('Last device backup'));
      section.append(select);
      const btn=document.createElement('button');
      btn.textContent='Recover and play';
      btn.onclick=()=>void run(async()=>{
        const version=list[select.selectedIndex];
        const raw=version?await download(owner,version):backup!;
        enter((await recoverVersion(owner,head,raw)).slot);
      });
      section.append(btn);
    }
    label('On this device','h3');
    label('Captains save automatically. Wait for ✓ Saved before switching devices.');
    for(const {id,identity} of captainSlots()){
      if(!identity){label('Register your original Captain before linking.');continue;}
      const link=linked(id);
      if(link){
        label(identity.captain.name+(link.owner===owner?' · Linked v'+link.revision:' · Linked to another account'));
        continue;
      }
      button('Link '+identity.captain.name,async()=>{
        const source=identity.captainId!;
        if(roster.some(h=>h.captain===source)){
          await proceed(await resume(owner,source,id));
          return;
        }
        if(!navigator.locks)throw Error('Use HTTPS in a browser with Web Locks.');
        await navigator.locks.request('frontline-playing-'+id,{ifAvailable:true},async lock=>{
          if(!lock)throw Error('Close other tabs playing this Captain first.');
          await sync(id,owner,true);
        });
        await render('Verified cloud save for '+identity.captain.name);
      });
    }
  }
  if(start){
    void run(async()=>proceed(await start()));
  }else void run(()=>render());
}
