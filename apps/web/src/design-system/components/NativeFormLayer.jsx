import {useLayoutEffect,useRef} from 'react';
import {createPortal} from 'react-dom';
import styles from './NativeFormLayer.module.css';

// Keep existing form handlers and explicit close actions. Escape must not
// silently discard a legacy form. Native top layer provides modal isolation.
export default function NativeFormLayer({children,className,label}){
  const ref=useRef(null);
  useLayoutEffect(()=>{
    const node=ref.current;
    const previous=document.activeElement;
    node.showModal();
    return ()=>{
      if(node.open)node.close();
      if(previous?.isConnected)previous.focus?.();
    };
  },[]);
  return createPortal(
    <dialog ref={ref} className={[styles.layer,className].filter(Boolean).join(' ')} aria-label={label}
      data-haibu-modal-focus="true" data-ws-window-kind="form"
      onCancel={event=>event.preventDefault()}>
      {children}
    </dialog>,document.body);
}
