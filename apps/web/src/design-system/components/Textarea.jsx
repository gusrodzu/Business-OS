import {useId} from 'react';
import styles from './Textarea.module.css';
export function Textarea({label,hint,error,id,className='',...props}) {
  const generatedId=useId();
  const controlId=id||generatedId;
  const guidanceId=error||hint?`${controlId}-guidance`:undefined;
  const describedBy=[props['aria-describedby'],guidanceId].filter(Boolean).join(' ')||undefined;
  return <label className={`${styles.field} ${className}`.trim()} htmlFor={controlId} data-bb-textarea-field>
    {label?<span className={styles.label}>{label}</span>:null}
    <textarea id={controlId} className={`${styles.control} ${error?styles.hasError:''}`.trim()} {...props} aria-invalid={props['aria-invalid']??(error?true:undefined)} aria-describedby={describedBy}/>
    {error?<span id={guidanceId} role="alert" className={styles.error}>{error}</span>:hint?<span id={guidanceId} className={styles.hint}>{hint}</span>:null}
  </label>;
}
