import {useLayoutEffect, useRef, useState} from 'react';
import OSAppWindow from './OSAppWindow';
import OSOpenWindows from './OSOpenWindows';
import {WindowCloseGuardContext} from './WindowCloseGuardContext';
import OSWindowRouteContent from './OSWindowRouteContent';
import OSAppSurface from './OSAppSurface';
import {getOSAppIdentity} from './workspaceAppIdentity';
import {resolveOSApplication} from './resolveOSApplication';
import styles from './OSWindowStage.module.css';
import {MessagesSquare} from 'lucide-react';
import {MessengerDemoProvider,demoContacts} from '../../modules/core/ui/pages/MessengerDemoContext';
import MessengerDemoChild from '../../modules/core/ui/pages/MessengerDemoChild';

/**
 * Multiple live ERP route trees share a single tenant-scoped workspace.
 * Minimized windows remain mounted (CSS hidden) so in-progress local forms
 * survive switching. Only the foreground URL is reflected in browser history.
 */
export default function OSWindowStage({
  windows,activeKey,showDesktop,pocket=false,onFocus,onHome,onMinimize,onClose,registerCloseGuard,onMaximize,onMove,onSnap,onResize,
}) {
  const stageRef=useRef(null);
  const [switcherOpen,setSwitcherOpen]=useState(false);
  const [topbarBottom,setTopbarBottom]=useState(null);
  const [splitRatio,setSplitRatio]=useState(50);
  const splitDragging=useRef(false);
  const splitWindows=windows.filter(item=>!item.minimized&&(item.snap==='left'||item.snap==='right'));
  const hasSplitPair=!pocket&&!showDesktop&&splitWindows.some(item=>item.snap==='left')&&splitWindows.some(item=>item.snap==='right');
  const [snapPreview,setSnapPreview]=useState(null);

  useLayoutEffect(()=>{
    const topbar=document.querySelector('[data-business-os-topbar="true"]');
    if(!topbar)return undefined;
    const measure=()=>setTopbarBottom(Math.max(0,Math.ceil(topbar.getBoundingClientRect().bottom)));
    measure();
    const observer=new ResizeObserver(measure);
    observer.observe(topbar);
    window.addEventListener('resize',measure);
    return ()=>{observer.disconnect();window.removeEventListener('resize',measure);};
  },[]);

  function snapZone(pointer,stage){
    const bounds=stage.getBoundingClientRect();
    if(pointer.clientX<bounds.left||pointer.clientX>bounds.right||pointer.clientY<bounds.top||pointer.clientY>bounds.bottom)return null;
    const edge=40;
    if(pointer.clientY<=bounds.top+edge)return 'full';
    if(pointer.clientX<=bounds.left+edge)return 'left';
    if(pointer.clientX>=bounds.right-edge)return 'right';
    return null;
  }

  function startDrag(event,window) {
    if(event.button!==0||event.target.closest('button, a, input, textarea, select, [role="button"], [contenteditable="true"], [data-os-no-drag]'))return;
    const stage=stageRef.current;
    const panel=event.currentTarget.closest('[data-os-window-slot]');
    if(!stage||!panel)return;
    event.preventDefault();
    onFocus(window.key);
    const sx=event.clientX,sy=event.clientY;
    const pointerId=event.pointerId;
    const wasDocked=Boolean(window.maximized||(window.snap&&window.snap!=='float'));
    const originalRect=panel.getBoundingClientRect();
    const stageRect=stage.getBoundingClientRect();
    const floatingWidth=Math.min(window.width||990,Math.max(320,stage.clientWidth-30));
    const floatingHeight=Math.min(window.height||720,Math.max(240,stage.clientHeight-32));
    const cursorFraction=Math.max(0.12,Math.min(0.88,(sx-originalRect.left)/Math.max(1,originalRect.width)));
    let started=false;
    let originX=window.x,originY=window.y;
    let dragStartX=sx,dragStartY=sy;
    setSnapPreview(null);
    function move(pointer) {
      if(pointer.pointerId!==pointerId)return;
      if(!started){
        if(Math.hypot(pointer.clientX-sx,pointer.clientY-sy)<5)return;
        started=true;
        if(wasDocked){
          // Restore a floating window under the pointer without jumping to
          // the old location or requiring a second drag gesture.
          const left=Math.max(0,Math.min(stage.clientWidth-floatingWidth,pointer.clientX-stageRect.left-floatingWidth*cursorFraction));
          const top=Math.max(0,Math.min(stage.clientHeight-floatingHeight,pointer.clientY-stageRect.top-28));
          originX=left+floatingWidth/2-stage.clientWidth/2;
          originY=top;
          dragStartX=pointer.clientX;
          dragStartY=pointer.clientY;
          onMove(window.key,Math.round(originX),Math.round(originY));
          if(window.maximized&&!window.snap)onMaximize(window.key);
          else onSnap(window.key,'float');
        }
      }
      const roomX=Math.max(0,(stage.clientWidth-floatingWidth)/2);
      const roomY=Math.max(0,stage.clientHeight-floatingHeight);
      const x=Math.max(-roomX,Math.min(roomX,originX+pointer.clientX-dragStartX));
      const y=Math.max(0,Math.min(roomY,originY+pointer.clientY-dragStartY));
      onMove(window.key,Math.round(x),Math.round(y));
      const zone=snapZone(pointer,stage);
      setSnapPreview(zone?{key:window.key,zone}:null);
    }
    function stop(pointer) {
      if(pointer.pointerId!==pointerId)return;
      globalThis.window.removeEventListener('pointermove',move);
      globalThis.window.removeEventListener('pointerup',stop);
      globalThis.window.removeEventListener('pointercancel',stop);
      setSnapPreview(null);
      if(started&&pointer.type==='pointerup'){
        const zone=snapZone(pointer,stage);
        if(zone)onSnap(window.key,zone);
      }
    }
    globalThis.window.addEventListener('pointermove',move);
    globalThis.window.addEventListener('pointerup',stop);
    globalThis.window.addEventListener('pointercancel',stop);
  }

  function startSplitResize(event){
    if(event.button!==0)return;
    const stage=stageRef.current;
    if(!stage)return;
    event.preventDefault();event.stopPropagation();
    splitDragging.current=true;
    const pointerId=event.pointerId;
    const update=pointer=>{
      if(pointer.pointerId!==pointerId)return;
      const rect=stage.getBoundingClientRect();
      const percent=(pointer.clientX-rect.left)/rect.width*100;
      setSplitRatio(Math.max(25,Math.min(75,Math.round(percent*10)/10)));
    };
    const stop=pointer=>{
      if(pointer.pointerId!==pointerId)return;
      splitDragging.current=false;
      globalThis.window.removeEventListener('pointermove',update);
      globalThis.window.removeEventListener('pointerup',stop);
      globalThis.window.removeEventListener('pointercancel',stop);
    };
    globalThis.window.addEventListener('pointermove',update);
    globalThis.window.addEventListener('pointerup',stop);
    globalThis.window.addEventListener('pointercancel',stop);
  }

  function startResize(event,window){
    if(event.button!==0||window.maximized||window.snap)return;
    const stage=stageRef.current;
    const panel=event.currentTarget.closest('[data-os-window-slot]');
    if(!stage||!panel)return;
    event.preventDefault();event.stopPropagation();onFocus(window.key);
    const pointerId=event.pointerId,sx=event.clientX,sy=event.clientY;
    const startWidth=panel.offsetWidth,startHeight=panel.offsetHeight;
    // offsetLeft is the centered anchor, not the rendered left edge of a translated window.
    const stageBounds=stage.getBoundingClientRect();
    const panelBounds=panel.getBoundingClientRect();
    const maxWidth=Math.max(320,stageBounds.right-panelBounds.left);
    const maxHeight=Math.max(240,stageBounds.bottom-panelBounds.top);
    function move(pointer){
      if(pointer.pointerId!==pointerId)return;
      onResize(window.key,Math.round(Math.max(320,Math.min(maxWidth,startWidth+pointer.clientX-sx))),
        Math.round(Math.max(240,Math.min(maxHeight,startHeight+pointer.clientY-sy))));
    }
    function stop(pointer){
      if(pointer.pointerId!==pointerId)return;
      globalThis.window.removeEventListener('pointermove',move);
      globalThis.window.removeEventListener('pointerup',stop);
      globalThis.window.removeEventListener('pointercancel',stop);
    }
    globalThis.window.addEventListener('pointermove',move);
    globalThis.window.addEventListener('pointerup',stop);
    globalThis.window.addEventListener('pointercancel',stop);
  }

  return <MessengerDemoProvider><div ref={stageRef} className={pocket?`${styles.stage} ${styles.pocketStage}`:styles.stage} style={{...(topbarBottom===null?{}:{top:topbarBottom+'px'}),'--os-split-ratio':splitRatio+'%'}} data-os-window-stage="true"
    data-os-cover-dock={!pocket&&!showDesktop&&windows.some(item=>item.key===activeKey&&!item.minimized&&item.maximized)?'true':'false'} data-os-window-count={windows.length} data-os-show-desktop={showDesktop?'true':'false'}>
    {snapPreview?<div className={styles.snapPreview} data-snap-preview={snapPreview.zone} aria-hidden="true"><span>{snapPreview.zone==='full'?'Pantalla completa':snapPreview.zone==='left'?'Mitad izquierda':'Mitad derecha'}</span></div>:null}
    {hasSplitPair?<div className={styles.splitDivider} role="separator" aria-label="Ajustar ancho de las ventanas" aria-orientation="vertical" aria-valuemin={25} aria-valuemax={75} aria-valuenow={Math.round(splitRatio)} tabIndex={0}
      onPointerDown={startSplitResize} onDoubleClick={()=>setSplitRatio(50)} onKeyDown={event=>{if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();setSplitRatio(value=>Math.max(25,Math.min(75,value+(event.key==='ArrowRight'?(event.shiftKey?10:5):-(event.shiftKey?10:5)))));}else if(event.key==='Home'){event.preventDefault();setSplitRatio(25);}else if(event.key==='End'){event.preventDefault();setSplitRatio(75);}else if(event.key==='Enter'||event.key===' '){event.preventDefault();setSplitRatio(50);}}}/>:null}
    {windows.map(window=>{
      const contact=window.parentKey==='messages'?demoContacts.find(item=>item.id===window.childId):null;
      const app=window.parentKey==='messages'
        ?{title:contact?.name||'Conversación',subtitle:'Messenger · Demostración local',Icon:MessagesSquare}
        :resolveOSApplication(window.path);
      if(!app)return null;
      const identity=getOSAppIdentity(window.key);
      const hidden=showDesktop||window.minimized||(pocket&&activeKey!==window.key);
      const selected=activeKey===window.key&&!hidden;
      const positioning={
        '--os-window-x':window.x+'px','--os-window-y':window.y+'px',
        '--os-window-width':(window.width||990)+'px','--os-window-height':(window.height||720)+'px',
        '--os-app-accent':identity.accent,
        '--os-app-tint':identity.tint,
        '--os-app-accent-ink':identity.accentInk,
        zIndex:window.order+1,
      };
      return <div key={window.key}
        className={[styles.slot,window.maximized?styles.maximized:'',window.snap?styles.snapped:'',hidden?styles.hidden:'',selected?styles.focused:''].filter(Boolean).join(' ')}
        style={positioning} data-os-window-slot={window.key} data-os-snap={window.snap||'none'}
        data-os-window-app={identity.key}
        data-os-window-minimized={window.minimized?'true':'false'}
        data-os-window-active={selected?'true':'false'}
        aria-hidden={hidden?'true':undefined}
        inert={hidden?true:undefined}
        onPointerDown={()=>{if(!selected&&!hidden)onFocus(window.key);}}
        onFocusCapture={()=>{if(!selected&&!hidden)onFocus(window.key);}}>
        <OSAppWindow title={app.title} subtitle={app.subtitle} Icon={app.Icon} appKey={window.key}
          maximized={pocket||window.maximized}
          onHeaderPointerDown={pocket?undefined:event=>startDrag(event,window)}
          onHeaderDoubleClick={pocket?undefined:event=>{if(!event.target.closest('button, a, input, textarea, select, [role="button"], [contenteditable="true"], [data-os-no-drag]'))onMaximize(window.key);}}
          onToggleMaximize={()=>onMaximize(window.key)}
          onSnap={pocket?undefined:layout=>onSnap(window.key,layout)}
          onHome={onHome}
          onOpenWindows={()=>setSwitcherOpen(true)}
          onMinimize={()=>onMinimize(window.key)}
          onClose={()=>onClose(window.key)}>
          <WindowCloseGuardContext.Provider value={{windowKey:window.key,registerCloseGuard}}>
          <OSAppSurface appKey={window.key} pathname={window.path}
            Icon={app.Icon} subtitle={app.subtitle}>
            {window.parentKey==='messages'
              ?<MessengerDemoChild contactId={window.childId}/>
              :<OSWindowRouteContent pathname={window.path}/> }
          </OSAppSurface>
          </WindowCloseGuardContext.Provider>
        </OSAppWindow>
        {!pocket&&!window.maximized&&!window.snap&&!hidden?<div className={styles.resizeHandle}
          role="separator" aria-label={'Redimensionar ventana de '+app.title+'. Usa las flechas del teclado'}
          aria-orientation="vertical" tabIndex={0}
          onKeyDown={event=>{
            if(!['ArrowRight','ArrowLeft','ArrowDown','ArrowUp'].includes(event.key))return;
            const stage=stageRef.current;
            const panel=event.currentTarget.closest('[data-os-window-slot]');
            if(!stage||!panel)return;
            event.preventDefault();event.stopPropagation();
            const step=event.shiftKey?50:20;
            const stageBounds=stage.getBoundingClientRect();
            const panelBounds=panel.getBoundingClientRect();
            const maxWidth=Math.max(320,stageBounds.right-panelBounds.left);
            const maxHeight=Math.max(240,stageBounds.bottom-panelBounds.top);
            const width=Math.max(320,Math.min(maxWidth,panel.offsetWidth+
              (event.key==='ArrowRight'?step:event.key==='ArrowLeft'?-step:0)));
            const height=Math.max(240,Math.min(maxHeight,panel.offsetHeight+
              (event.key==='ArrowDown'?step:event.key==='ArrowUp'?-step:0)));
            onResize(window.key,Math.round(width),Math.round(height));
          }}
          onPointerDown={event=>startResize(event,window)}/>:null}
      </div>;
    })}
    {switcherOpen?<OSOpenWindows windows={windows} activeKey={activeKey} onActivate={onFocus} onClose={onClose} onDismiss={()=>setSwitcherOpen(false)}/>:null}
  </div></MessengerDemoProvider>;
}
