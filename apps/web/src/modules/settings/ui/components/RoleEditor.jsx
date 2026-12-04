import {Dialog} from '../../../../design-system/components/Dialog';
import {Button, Input} from '../../../../design-system/components';
import styles from '../pages/UsersAccess.module.css';

// Controlled editor; persistence, permission checks and requests stay in UsersAccess.
export default function RoleEditor({roleForm, setRoleForm, permissions, saving, error, onSave, onClose}) {
  if (!roleForm) return null;
  const togglePermission = (id) => setRoleForm((current) => ({
    ...current,
    permissionIds: current.permissionIds.includes(id)
      ? current.permissionIds.filter((value) => value !== id)
      : [...current.permissionIds, id],
  }));
  return (
    <Dialog open size="lg" title={roleForm.id?'Editar rol':'Nuevo rol'} eyebrow="Control de permisos" onClose={()=>{if(!saving)onClose()}} actions={<><Button type="button" variant="ghost" disabled={saving} onClick={onClose}>Cancelar</Button><Button type="submit" form="admin-role-form" disabled={saving} loading={saving}>Guardar rol</Button></>}><form id="admin-role-form" aria-busy={saving} onSubmit={onSave}>
      {error?<div className={`${styles.message} ${styles.error}`} role="alert">{error}</div>:null}
        <div className={styles.formGrid}>
          <Input label="Nombre del rol" value={roleForm.name} onChange={(e) => setRoleForm({...roleForm, name: e.target.value})} required />
          <Input label="Descripción" value={roleForm.description} onChange={(e) => setRoleForm({...roleForm, description: e.target.value})} />
        </div>
        <div className={styles.selector}><strong>Permisos</strong><div className={styles.checkGrid}>{permissions.map((permission) => <label key={permission.id}><input type="checkbox" checked={roleForm.permissionIds.includes(permission.id)} onChange={() => togglePermission(permission.id)}/><span><b>{permission.name}</b><small>{permission.key}</small></span></label>)}</div></div>
      </form></Dialog>
  );
}
