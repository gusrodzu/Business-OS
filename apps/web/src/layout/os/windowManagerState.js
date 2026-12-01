// Workspace OS in-memory window lifecycle. Never persist a component tree or
// session/company-scoped route list in browser storage.
export function createWindowState(scope='anonymous') {
  return {scope,windows:[],activeKey:null,showDesktop:true,clock:0};
}

// Alternate the cascade around the center instead of drifting every new window right.
// The six-position cycle keeps initial titlebars discoverable while preserving user moves.
export function initialWindowPosition(index) {
  const slot=index%6;
  return {x:[0,-64,64,-32,32,0][slot],y:14+slot*34};
}

function foreground(windows) {
  return [...windows].filter(window=>!window.minimized)
    .sort((a,b)=>b.order-a.order)[0]||null;
}

export function windowManagerReducer(state,action) {
  if(action.type==='RESET_SCOPE') return createWindowState(action.scope);
  // Ignore delayed actions from a previous tenant instead of resetting to it.
  if(action.scope && action.scope!==state.scope) return state;
  if(action.type==='VISIT') {
    if(!action.app) return {...state,showDesktop:true,activeKey:null};
    const key=action.app.key;
    const order=state.clock+1;
    const found=state.windows.some(window=>window.key===key);
    const next=found
      ?state.windows.map(window=>window.key===key
        ?{...window,path:action.path,history:window.path===action.path?(window.history||[]):[...(window.history||[]),window.path].slice(-50),minimized:false,order}:window)
      :[...state.windows,{
        // Open as a generous floating workspace, matching the approved reference.
        // Stage CSS constrains it on smaller displays; maximize remains optional.
        key,path:action.path,history:[],minimized:false,maximized:false,order,width:1190,height:690,
        ...initialWindowPosition(state.windows.length),
      }];
    return {...state,windows:next,activeKey:key,showDesktop:false,clock:order};
  }
  if(action.type==='BACK') {
    const target=state.windows.find(window=>window.key===action.key&&!window.parentKey);
    if(!target||state.activeKey!==target.key||state.showDesktop||!target.history?.length)return state;
    const history=target.history.slice(0,-1);
    return {...state,windows:state.windows.map(window=>window.key===target.key
      ?{...window,path:target.history.at(-1),history}:window)};
  }
  if(action.type==='OPEN_CHILD') {
    // Child windows are tenant-scoped and must have an existing parent.
    // They reuse the parent's authorized route; no arbitrary URL is accepted.
    const parent=state.windows.find(window=>window.key===action.parentKey&&!window.parentKey);
    if(!parent||typeof action.childId!=='string'||!/^[-a-zA-Z0-9_]{1,64}$/.test(action.childId))return state;
    const key=parent.key+':'+action.childId;
    const order=state.clock+1;
    const existing=state.windows.find(window=>window.key===key);
    const next=existing
      ?state.windows.map(window=>window.key===key?{...window,minimized:false,order}:window)
      :[...state.windows,{key,parentKey:parent.key,childId:action.childId,
        path:parent.path,minimized:false,maximized:false,order,
        width:420,height:530,...initialWindowPosition(state.windows.length)}];
    return {...state,windows:next,activeKey:key,showDesktop:false,clock:order};
  }
  if(action.type==='FOCUS') {
    if(!state.windows.some(window=>window.key===action.key))return state;
    const order=state.clock+1;
    return {...state,clock:order,activeKey:action.key,showDesktop:false,
      windows:state.windows.map(window=>window.key===action.key
        ?{...window,minimized:false,order}:window)};
  }
  if(action.type==='SHOW_DESKTOP') return {...state,showDesktop:true,activeKey:null};
  if(action.type==='MAXIMIZE') return {...state,windows:state.windows.map(window=>window.key===action.key
    ?{...window,maximized:window.snap?true:!window.maximized,snap:null}:window)};
  if(action.type==='SNAP') return {...state,windows:state.windows.map(window=>window.key===action.key
    ?{...window,maximized:action.layout==='full',snap:action.layout==='full'||action.layout==='float'?null:action.layout}:window)};
  if(action.type==='RESIZE') return {...state,windows:state.windows.map(window=>window.key===action.key
    ?{...window,width:action.width,height:action.height}:window)};
  if(action.type==='MOVE') return {...state,windows:state.windows.map(window=>window.key===action.key
    ?{...window,x:action.x,y:action.y}:window)};
  if(action.type==='MINIMIZE'||action.type==='CLOSE') {
    const next=action.type==='CLOSE'
      ?state.windows.filter(window=>window.key!==action.key&&window.parentKey!==action.key)
      :state.windows.map(window=>window.key===action.key?{...window,minimized:true}:window);
    const active=state.activeKey===action.key?foreground(next):next.find(window=>window.key===state.activeKey&&!window.minimized)||foreground(next);
    // Closing or minimizing a background app must not steal focus from the
    // current workspace, and must not unexpectedly exit Show Desktop.
    const preserveDesktop=state.showDesktop&&state.activeKey===null;
    return {...state,windows:next,activeKey:preserveDesktop?null:active?.key||null,
      showDesktop:preserveDesktop||!active};
  }
  return state;
}
