import {createContext,useContext} from 'react';
import {createPortal} from 'react-dom';
import styles from './OSAppActionBar.module.css';
export const OSActionSlotContext=createContext(null);
export default function OSAppActionBar({summary,action,label='Estado y acciones de la aplicación'}){
 const slot=useContext(OSActionSlotContext);
 if(!summary&&!action)return null;
 const bar=<footer className={styles.bar} aria-label={label} data-os-action-bar="true">
  {summary?<div className={styles.summary}>{summary}</div>:null}
  {action?<button type="button" className={styles.action} disabled={action.disabled} onClick={action.onClick}>{action.Icon?<action.Icon size={18} aria-hidden="true"/>:null}{action.label}</button>:null}
 </footer>;
 return slot?createPortal(bar,slot):bar;
}
