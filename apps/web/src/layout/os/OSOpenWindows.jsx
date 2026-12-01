import {useEffect,useRef} from 'react';
import {getOSAppIdentity} from './workspaceAppIdentity';
import {resolveOSApplication} from './resolveOSApplication';
import OSSystemAppIcon from './OSSystemAppIcon';
import styles from './OSOpenWindows.module.css';

// Read-only projection of the tenant-scoped manager. Switching is delegated
// to its existing focus action; no second registry or simulated previews.
export default function OSOpenWindows({windows,activeKey,onActivate,onDismiss}){
  const dialog=useRef(null);
  useEffect(()=>{
    const node=dialog.current;
    node.showModal();
    return ()=>{if(node.open)node.close();};
  },[]);
  const entries=[...windows].sort((a,b)=>b.order-a.order);
  return <dialog ref={dialog} className={styles.dialog} aria-labelledby="os-open-windows-title"
    onCancel={event=>{event.preventDefault();onDismiss();}}>
    <header className={styles.header}>
      <h2 id="os-open-windows-title">Ventanas abiertas</h2>
      <button type="button" onClick={onDismiss} aria-label="Cerrar selector">×</button>
    </header>
    <div className={styles.list}>
      {entries.length===0?<p>No hay ventanas abiertas.</p>:entries.map(item=>{
        const app=resolveOSApplication(item.path);
        const identity=getOSAppIdentity(item.key);
        const title=item.parentKey?'Conversación':app?.title;
        if(!title)return null;
        return <button type="button" key={item.key} className={styles.entry}
          aria-current={activeKey===item.key?'true':undefined}
          onClick={()=>{onActivate(item.key);onDismiss();}}>
          <OSSystemAppIcon appKey={identity.key} size={36} fallback={app?.Icon}/>
          <span><strong>{title}</strong><small>{activeKey===item.key?'Activa':item.minimized?'Minimizada':'Abierta'}</small></span>
        </button>;
      })}
    </div>
  </dialog>;
}
