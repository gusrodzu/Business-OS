import {useEffect, useId, useRef} from 'react';
import {X} from 'lucide-react';
import {createPortal} from 'react-dom';
import styles from './Dialog.module.css';

const getFocusable = (node) => Array.from(node?.querySelectorAll(
  'button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex]:not([tabindex="-1"])',
) || []).filter((element) => element.getClientRects().length > 0 && window.getComputedStyle(element).visibility !== 'hidden');

export function Dialog({open,onClose,title,eyebrow,children,actions,size='md',ariaLabelledby}) {
  const ref = useRef(null);
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; }, [onClose]);
  const generatedTitleId = useId();
  const titleId = ariaLabelledby || generatedTitleId;

  useEffect(() => {
    if (!open) return undefined;
    const previousFocus = document.activeElement;
    const dialog = ref.current;
    (getFocusable(dialog)[0] || dialog)?.focus();

    function onKeyDown(event) {
      const activeModal=document.activeElement?.closest('dialog[open], [role="dialog"][aria-modal="true"]');
      if(activeModal&&activeModal!==dialog&&!dialog?.contains(activeModal))return;
      const layers=document.querySelectorAll('[data-os-dialog-layer="true"]');
      if(layers[layers.length-1]!==dialog?.parentElement)return;
      if (event.key === 'Escape') {
        if (dialog?.contains(document.activeElement)) { event.preventDefault(); closeRef.current?.(); }
        return;
      }
      if (event.key !== 'Tab') return;

      // Recalculate every time: actions can change after validation or API requests.
      const focusable = getFocusable(dialog);
      if (!focusable.length) {
        event.preventDefault();
        dialog?.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const outside = !dialog?.contains(document.activeElement);
      if (event.shiftKey && (outside || document.activeElement === first)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (outside || document.activeElement === last)) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      if (previousFocus?.isConnected) previousFocus.focus?.();
    };
  }, [open]);

  if (!open) return null;
  return createPortal(
    <div className={styles.layer} data-os-dialog-layer="true" data-haibu-modal-focus="true">
      <button className={styles.scrim} tabIndex={-1} type="button" aria-label="Cerrar diálogo" onClick={onClose}/>
      <section ref={ref} tabIndex={-1} className={`${styles.dialog} ${styles[size] || ''}`} data-os-elevation="3" data-ws-window-kind="form" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <header data-ws-region="header">
          <div>
            {eyebrow ? <span>{eyebrow}</span> : null}
            <h2 id={titleId}>{title}</h2>
          </div>
          <button className={styles.close} type="button" onClick={onClose} data-ws-close="true" aria-label="Cerrar"><X size={20} aria-hidden="true"/></button>
        </header>
        <div className={styles.body} data-ws-region="body">{children}</div>
        {actions ? <footer data-ws-region="footer">{actions}</footer> : null}
      </section>
    </div>,
    document.body,
  );
}
