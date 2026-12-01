import {useEffect,useLayoutEffect,useReducer,useRef} from 'react';
import {createWindowState,windowManagerReducer} from './windowManagerState';

export default function useOSWindowManager({scope,desktop,trackWindows=desktop,pathname,app,navigate,confirmClose}) {
  const [stored,dispatch]=useReducer(windowManagerReducer,scope,createWindowState);
  // Closing/minimizing dispatches state and navigates in the same React event.
  // An older route effect must not resurrect the just-closed window.
  const suppressVisitPathRef=useRef(null);
  const closeGuardsRef=useRef(new Map());
  const latestRef=useRef(null);
  const pendingCloseRef=useRef(null);
  // A company switch must remove all previously mounted tenant pages before
  // effects run; never briefly render another company's window tree.
  const state=stored.scope===scope?stored:createWindowState(scope);
  latestRef.current={scope,state,exit};
  useEffect(()=>{
    if(stored.scope!==scope){
      suppressVisitPathRef.current=null;
      closeGuardsRef.current.clear();
      dispatch({type:'RESET_SCOPE',scope});
    }
  },[stored.scope,scope]);
  useLayoutEffect(()=>{
    if(!trackWindows||stored.scope!==scope)return;
    if(suppressVisitPathRef.current===pathname)return;
    suppressVisitPathRef.current=null;
    dispatch({type:'VISIT',scope,app:app||null,path:pathname});
  },[trackWindows,stored.scope,scope,app,pathname]);

  // Ctrl+backtick or Ctrl+Tab cycles live windows without unmounting app trees.
  // Avoid hijacking typing inside form controls or editable content.
  useEffect(()=>{
    if(!desktop||stored.scope!==scope)return undefined;
    const onKeyDown=event=>{
      // Ctrl+Tab is a discoverable alternative to Ctrl+backtick for cycling apps.
      // Never intercept plain Tab: native keyboard focus must remain intact.
      const backquote=event.key==='Backquote'||event.code==='Backquote';
      const tab=event.key==='Tab';
      if(!backquote&&!tab)return;
      if(!event.ctrlKey||event.altKey||event.metaKey||event.repeat)return;
      const target=event.target;
      if(target?.closest?.('input,textarea,select,[contenteditable="true"]'))return;
      // Cycle in stable launch order: sorting by z-index here would bounce
      // between the two most recent apps after each FOCUS reorder.
      const available=state.windows.filter(item=>!item.minimized);
      if(available.length<2)return;
      event.preventDefault();
      const current=available.findIndex(item=>item.key===state.activeKey);
      const direction=event.shiftKey?-1:1;
      const next=available[(current+direction+available.length)%available.length];
      if(next)focus(next.key);
    };
    globalThis.window.addEventListener('keydown',onKeyDown);
    return ()=>globalThis.window.removeEventListener('keydown',onKeyDown);
  });

  function focus(key) {
    const window=state.windows.find(row=>row.key===key);
    if(!window)return;
    // Navigation may trigger VISIT in a layout effect; suppress it for this
    // focus operation so it cannot reorder or remount another window.
    if(pathname!==window.path){
      suppressVisitPathRef.current=window.path;
      navigate(window.path);
    }
    dispatch({type:'FOCUS',scope,key});
  }
  function goHome() {
    if(stored.scope!==scope)return;
    suppressVisitPathRef.current='/';
    dispatch({type:'SHOW_DESKTOP',scope});
    if(pathname!=='/')navigate('/');
  }
  function exit(key,type) {
    const target=state.windows.find(row=>row.key===key);
    if(!target)return;
    const next=state.windows.filter(row=>row.key!==key&&row.parentKey!==key&&!row.minimized)
      .sort((a,b)=>b.order-a.order)[0];
    // Closing a child must not navigate away from its still-open parent.
    const leavingForeground=state.activeKey===key||(!target.parentKey&&pathname===target.path);
    if(leavingForeground)suppressVisitPathRef.current=pathname;
    dispatch({type,scope,key});
    if(leavingForeground){
      const parent=target.parentKey?state.windows.find(row=>row.key===target.parentKey):null;
      navigate(next?.path||parent?.path||'/');
    }
  }
  function openChild(parentKey,childId){
    dispatch({type:'OPEN_CHILD',scope,parentKey,childId});
  }
  function minimize(key){exit(key,'MINIMIZE');}
  // Register a synchronous predicate returning true when work would be lost.
  // Registration is scoped and cleanup cannot remove a newer registration.
  function registerCloseGuard(key,isDirty){
    const entry={scope,isDirty};
    closeGuardsRef.current.set(key,entry);
    return ()=>{if(closeGuardsRef.current.get(key)===entry)closeGuardsRef.current.delete(key);};
  }
  async function close(key){
    if(stored.scope!==scope)return;
    const keys=state.windows.filter(row=>row.key===key||row.parentKey===key).map(row=>row.key);
    const dirty=keys.some(id=>{const guard=closeGuardsRef.current.get(id);if(guard?.scope!==scope)return false;try{return Boolean(guard.isDirty());}catch{return true;}});
    if(!dirty){exit(key,'CLOSE');return;}
    if(!confirmClose||pendingCloseRef.current)return;
    const target=state.windows.find(row=>row.key===key);
    if(!target)return;
    const request={scope,key,target};
    pendingCloseRef.current=request;
    try{
      const accepted=await confirmClose({type:'warning',title:'Cambios sin guardar',message:'Tienes información pendiente de guardar. ¿Deseas descartar los cambios y cerrar?',cancelLabel:'Continuar editando',confirmLabel:'Descartar y cerrar'});
      const current=latestRef.current;
      if(accepted&&current?.scope===scope&&current.state.windows.includes(target))current.exit(key,'CLOSE');
    }finally{if(pendingCloseRef.current===request)pendingCloseRef.current=null;}
  }
  // The browser cannot kill server-side jobs; force-close immediately unmounts
  // this app's React window and removes it from the local window manager.
  function forceClose(key){exit(key,'CLOSE');}
  function maximize(key){dispatch({type:'MAXIMIZE',scope,key});}
  function move(key,x,y){dispatch({type:'MOVE',scope,key,x,y});}
  function snap(key,layout){dispatch({type:'SNAP',scope,key,layout});}
  function resize(key,width,height){dispatch({type:'RESIZE',scope,key,width,height});}

  return {...state,focus,goHome,openChild,minimize,close,registerCloseGuard,forceClose,maximize,move,snap,resize};
}
