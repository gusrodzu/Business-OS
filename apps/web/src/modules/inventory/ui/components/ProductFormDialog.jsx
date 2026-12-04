import {useId} from 'react';
import {Dialog} from '../../../../design-system/components/Dialog';
import {Button} from '../../../../design-system/components';
import ProductFormFields from './ProductFormFields';
import styles from './ProductFormDialog.module.css';

// The page owns validation, persistence and product state; this component renders the form only.
export default function ProductFormDialog({form,setForm,categories,saving,onSubmit,onClose}){
  const formId = useId();
  if(!form)return null;
  return <Dialog open size="lg" title={form.id?'Editar producto':'Crear producto'} eyebrow={form.id?'Editar registro':'Nuevo registro'} onClose={()=>{if(!saving)onClose()}} actions={<><Button type="button" variant="ghost" disabled={saving} onClick={onClose}>Cancelar</Button><Button type="submit" form={formId} loading={saving}>Guardar producto</Button></>}><form id={formId} onSubmit={onSubmit}>
        <div className={styles.modalBody} data-ws-region="body"><ProductFormFields form={form} setForm={setForm} categories={categories}/></div>
        </form></Dialog>;
}
