import {createPortal} from 'react-dom';
import {X} from 'lucide-react';
import {useEffect,useRef,useState} from 'react';
import {getOSAppIdentity} from './workspaceAppIdentity';
import {resolveOSApplication} from './resolveOSApplication';
import OSSystemAppIcon from './OSSystemAppIcon';
import styles from './OSOpenWindows.module.css';

// Read-only projection of the tenant-scoped manager. Switching is delegated
// to its existing focus action; no second registry or simulated previews.
export default function OSOpenWindows({windows,activeKey,onActivate,onClose,onDismiss}){
  const dialog=useRef(null);
  const [closing,setClosing]=useState(false);
  useEffect(()=>{
    const node=dialog.current;
    node.showModal();
    return ()=>{if(node.open)node.close();};
  },[]);
  const entries=[...windows].sort((a,b)=>b.order-a.order);
  return createPortal(<dialog ref={dialog} className={styles.dialog} aria-labelledby="os-open-windows-title"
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
        return <div key={item.key} className={styles.card}><button type="button" className={styles.entry} disabled={closing}
          aria-current={activeKey===item.key?'true':undefined}
          onClick={()=>{onActivate(item.key);onDismiss();}}>
          <OSSystemAppIcon appKey={identity.key} size={36} fallback={app?.Icon}/>
          <span><strong>{title}</strong><small>{activeKey===item.key?'Activa':item.minimized?'Minimizada':'Abierta'}</small></span>
        </button>{onClose?<button type="button" className={styles.closeEntry} disabled={closing} aria-label={'Cerrar '+title} title={'Cerrar '+title} onClick={async()=>{setClosing(true);try{await onClose(item.key);}finally{setClosing(false);}}}><X size={18} aria-hidden="true"/></button>:null}</div>;
      })}
    </div>
  </dialog>,document.body);
}
