import {createPortal} from 'react-dom';
import {X,ArrowUpRight,Layers} from 'lucide-react';
import {useEffect,useId,useRef,useState} from 'react';
import {getOSAppIdentity} from './workspaceAppIdentity';
import {resolveOSApplication} from './resolveOSApplication';
import OSSystemAppIcon from './OSSystemAppIcon';
import styles from './OSOpenWindows.module.css';

export default function OSOpenWindows({windows,activeKey,onActivate,onClose,onDismiss}){
  const dialog=useRef(null), titleId=useId();
  const [closing,setClosing]=useState(null);
  useEffect(()=>{
    const node=dialog.current;
    node.showModal();
    return ()=>{if(node.open)node.close();};
  },[]);
  const entries=[...windows].sort((a,b)=>b.order-a.order).map(item=>{
    const app=resolveOSApplication(item.path);
    return {item,app,title:item.parentKey?'Conversación':app?.title};
  }).filter(entry=>entry.title);
  const active=entries.find(({item})=>item.key===activeKey);
  const background=entries.filter(({item})=>item.key!==activeKey);
  function card({item,app,title},current=false){
    const identity=getOSAppIdentity(item.key);
    return <div key={item.key} className={styles.card} data-current={current}>
      <button type="button" className={styles.entry} disabled={closing!==null}
        aria-current={current?'true':undefined} onClick={()=>{onActivate(item.key);onDismiss();}}>
        <OSSystemAppIcon appKey={identity.key} size={current?48:40} fallback={app?.Icon}/>
        <span className={styles.copy}><strong>{title}</strong>
          {app?.subtitle?<small>{app.subtitle}</small>:null}
          <small className={styles.status}>{current?<><i aria-hidden="true"/>En uso</>:item.minimized?'Minimizada':'Volver a la app'}</small>
        </span>
        {!current?<ArrowUpRight size={14} aria-hidden="true"/>:null}
      </button>
      {onClose?<button type="button" className={styles.closeEntry} disabled={closing!==null}
        aria-label={'Cerrar '+title} title={'Cerrar '+title}
        onClick={async()=>{setClosing(item.key);try{await onClose(item.key);}finally{setClosing(null);}}}><X size={18} aria-hidden="true"/></button>:null}
    </div>;
  }
  return createPortal(<dialog ref={dialog} className={styles.dialog} aria-labelledby={titleId}
    onCancel={event=>{event.preventDefault();onDismiss();}}>
    <header className={styles.header}>
      <div><h2 id={titleId}>Ventanas abiertas</h2><p>{entries.length} {entries.length===1?'aplicación abierta':'aplicaciones abiertas'}</p></div>
      <button type="button" onClick={onDismiss} aria-label="Cerrar selector"><X size={21} aria-hidden="true"/></button>
    </header>
    {active?<section className={styles.group} aria-label="Aplicación actual"><h3>Aplicación actual</h3>{card(active,true)}</section>:null}
    {background.length?<section className={styles.group} aria-label="En segundo plano"><h3>En segundo plano</h3><div className={styles.list}>{background.map(entry=>card(entry))}</div></section>:null}
    {!entries.length?<div className={styles.empty}><Layers size={32} aria-hidden="true"/><strong>Tu espacio está libre</strong><p>No tienes aplicaciones abiertas.</p></div>:null}
    <footer className={styles.footer}><span>HaibuOS · Workspace</span><button type="button" onClick={onDismiss}>Continuar <ArrowUpRight size={15} aria-hidden="true"/></button></footer>
  </dialog>,document.body);
}
