import OSAppActionBar from '../../../../layout/os/primitives/OSAppActionBar';
import {useNotify,StatusMessage} from '../../../../design-system/components/StatusNotifications';
import {useEffect,useState} from 'react';
import {CheckCircle2,Clock3,FileCheck2,History,Inbox,Settings2,XCircle,Search,RefreshCw} from 'lucide-react';
import {operationsRequest as apiRequest} from '../../services/operationsApi';
import {Textarea} from '../../../../design-system/components/Textarea';
import {useWindowCloseGuard} from '../../../../layout/os/WindowCloseGuardContext';
import {Badge,Button,Card} from '../../../../design-system/components';
import styles from './Approvals.module.css';
import AppNavigationRail from '../../../../layout/os/primitives/AppNavigationRail';

const types={PURCHASE_REQUEST:'Solicitud de compra',PURCHASE_ORDER:'Orden de compra',EXPENSE:'Gasto',PAYMENT:'Pago',INVOICE:'Factura'};
const statuses={PENDING:'Pendiente',APPROVED:'Aprobada',REJECTED:'Rechazada',CANCELLED:'Cancelada',COMPLETED:'Completada'};
const tabNames={inbox:'Mi bandeja',mine:'Mis solicitudes',history:'Historial',workflows:'Flujos'};
const normalize=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('es');
const money=(v,c='MXN')=>new Intl.NumberFormat('es-MX',{style:'currency',currency:c,maximumFractionDigits:0}).format(Number(v||0));
const date=v=>v?new Intl.DateTimeFormat('es-MX',{dateStyle:'medium',timeStyle:'short'}).format(new Date(v)):'—';

export default function Approvals(){
  const {notify}=useNotify();
  const [data,setData]=useState({workflows:[],requests:[],inbox:[],requestedByMe:[],summary:{}});
  const [tab,setTab]=useState('inbox');
  const [error,setError]=useState('');
  const [saving,setSaving]=useState(false);
  const [comment,setComment]=useState({});
  const [query,setQuery]=useState('');
  const [selectedId,setSelectedId]=useState(null);
  const [loading,setLoading]=useState(true);
  useWindowCloseGuard(saving);

  async function load(){
    setLoading(true);setError('');
    try{setData(await apiRequest('/approvals/dashboard'))}
    catch(e){setError(e.message||'No fue posible completar la operación')}
    finally{setLoading(false)}
  }
  useEffect(()=>{load()},[]);

  async function decide(id,action){
    if(saving)return;
    setSaving(true);setError('');
    try{
      await apiRequest(`/approvals/requests/${id}/${action}`,{method:'POST',body:{comment:comment[id]||null}});
      notify({type:'success',title:action==='approve'?'Solicitud aprobada':'Solicitud rechazada'});
      setSelectedId(null);
      await load();
    }catch(e){setError(e.message||'No fue posible completar la operación')}
    finally{setSaving(false)}
  }

  const sourceRows=tab==='inbox'?data.inbox:tab==='mine'?data.requestedByMe:data.requests;
  const q=normalize(query).trim();
  const matches=(...values)=>!q||normalize(values.join(' ')).includes(q);
  const rows=(sourceRows||[]).filter(r=>matches(r.entityFolio,r.entityType,types[r.entityType],r.title,r.description,r.workflow?.name,statuses[r.status],r.status));
  const workflows=(data.workflows||[]).filter(w=>matches(w.name,w.description,w.entityType,types[w.entityType]));

  const selected=tab==='workflows'?null:rows.find(r=>r.id===selectedId);
  const canDecide=tab==='inbox'&&selected?.status==='PENDING';
  return <div className={styles.page}>
    <header className={styles.header}><h1>Aprobaciones</h1><p>Decisiones, autorizaciones y trazabilidad.</p></header>
    {error?<StatusMessage type="error" title="No se pudo completar la operación" message={error} onDismiss={()=>setError('')}/>:null}
    <div className={styles.navigationWorkspace}>
      <AppNavigationRail label="Navegación interna de Aprobaciones" active={tab} onChange={id=>{if(saving)return;setTab(id);setQuery('');setSelectedId(null)}} items={[['inbox',Inbox],['mine',FileCheck2],['history',History],['workflows',Settings2]].map(([id,Icon])=>({id,label:tabNames[id],Icon,count:id==='inbox'?(data.summary?.myInbox||0):undefined}))}/>
      <div className={styles.navigationContent}><div className={styles.approvalLayout}>
      <aside className={styles.sidebar} aria-label="Resumen de aprobaciones">
        <h2>Centro de decisiones</h2>
        <div className={styles.summary} aria-label="Resumen de la empresa">
          <h2>Resumen</h2>
          {[[Clock3,'Pendientes','pending'],[CheckCircle2,'Aprobadas','approved'],[XCircle,'Rechazadas','rejected']].map(([Icon,label,key])=><div key={key} className={styles[key]}><Icon size={16} aria-hidden="true"/><span>{label}</span><strong>{data.summary?.[key]||0}</strong></div>)}
        </div>
      </aside>
      <section className={styles.workspace} aria-label={tabNames[tab]}>
        <header className={styles.toolbar}><div><h2>{tabNames[tab]}</h2><p>{loading?'Actualizando…':tab==='workflows'?`${workflows.length} flujos`:`${rows.length} solicitudes`}</p></div><Button variant="secondary" icon={RefreshCw} disabled={loading||saving} onClick={load}>Actualizar</Button></header>
        <label className={styles.search}><Search size={18} aria-hidden="true"/><input type="search" aria-label={tab==='workflows'?'Buscar flujos':'Buscar solicitudes'} placeholder={tab==='workflows'?'Buscar flujos…':'Buscar por folio, concepto o estado…'} disabled={saving} value={query} onChange={e=>setQuery(e.target.value)}/></label>
        {loading?<p className={styles.empty} role="status">Cargando solicitudes…</p>:null}
    {tab==='workflows'?<div className={styles.workflowGrid}>{workflows.map(w=><Card key={w.id} className={styles.workflow}><div className={styles.workflowHead}><div><span>{types[w.entityType]||w.entityType}</span><h3>{w.name}</h3></div><Badge tone={w.active?'success':'neutral'}>{w.active?'Activo':'Inactivo'}</Badge></div><p>{w.description||'Sin descripción'}</p><div className={styles.steps}>{w.rules.map(r=><div key={r.id}><b>{r.sequence}</b><span>{r.name}</span><small>{r.actorType}{r.permissionKey?` · ${r.permissionKey}`:''}</small></div>)}</div></Card>)}</div>:<>
      <div className={styles.decisionGrid}>
        {!rows.length&&!loading?<div className={styles.empty}>No hay solicitudes para mostrar.</div>:rows.map(r=><button type="button" key={r.id} className={styles.decisionCard} disabled={saving} aria-pressed={selectedId===r.id} onClick={()=>setSelectedId(r.id)}>
          <div className={styles.cardHeading}><FileCheck2 size={24} aria-hidden="true"/><Badge tone={r.status==='APPROVED'?'success':r.status==='REJECTED'?'danger':r.status==='PENDING'?'warning':'neutral'}>{statuses[r.status]||r.status}</Badge></div>
          <small>{types[r.entityType]||r.entityType}</small><strong>{r.title}</strong><span>{r.description||r.workflow?.name}</span>
          {r.amount!=null?<b className={styles.amount}>{money(r.amount,r.currency)}</b>:null}
          <small>{date(r.requestedAt)}</small><span className={styles.cardLink}>Ver solicitud</span>
        </button>)}
      </div>
      {selected?<Card className={styles.detailPanel}><div role="status" aria-live="polite">{saving?"Procesando decisión…":null}</div>
        <div className={styles.requestTop}><div><span>{types[selected.entityType]||selected.entityType} · {selected.entityFolio}</span><h3>{selected.title}</h3><p>{selected.description||selected.workflow?.name}</p></div><Button variant="secondary" disabled={saving} onClick={()=>setSelectedId(null)}>Cerrar detalle</Button></div>
        <dl className={styles.requestSummary}><div><dt>Estado</dt><dd>{statuses[selected.status]||selected.status}</dd></div><div><dt>Fecha de solicitud</dt><dd>{date(selected.requestedAt)}</dd></div>{selected.amount!=null?<div className={styles.requestAmount}><dt>Importe</dt><dd>{money(selected.amount,selected.currency)}</dd></div>:null}</dl><h4 className={styles.stepsTitle}>Flujo de autorización</h4><div className={styles.steps}>{selected.steps?.map((s,i)=><div key={s.id||i}><b>{i+1}</b><span>{s.name} · {statuses[s.status]||s.status}</span><small>{s.permissionKey||s.role?.name||s.approverUser?.name||'Aprobador autorizado'}</small></div>)}</div>
        {canDecide?<Textarea label="Comentario opcional" rows={3} disabled={saving} value={comment[selected.id]||''} onChange={e=>setComment(v=>({...v,[selected.id]:e.target.value}))}/>:null}
      </Card>:null}
      {canDecide?<OSAppActionBar summary={<Button variant="secondary" disabled={saving||loading} onClick={()=>decide(selected.id,'reject')}>Rechazar</Button>} action={{label:'Aprobar',Icon:CheckCircle2,disabled:saving||loading,onClick:()=>decide(selected.id,'approve')}}/>:null}
    </>}
      </section>
    </div></div></div>
  </div>
}
