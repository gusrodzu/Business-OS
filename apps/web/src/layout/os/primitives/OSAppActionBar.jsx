import styles from './OSAppActionBar.module.css';
export default function OSAppActionBar({summary,action,label='Estado y acciones de la aplicación'}){
 if(!summary&&!action)return null;
 return <footer className={styles.bar} aria-label={label} data-os-action-bar="true">
  {summary?<div className={styles.summary}>{summary}</div>:null}
  {action?<button type="button" className={styles.action} disabled={action.disabled} onClick={action.onClick}>{action.Icon?<action.Icon size={18} aria-hidden="true"/>:null}{action.label}</button>:null}
 </footer>;
}
