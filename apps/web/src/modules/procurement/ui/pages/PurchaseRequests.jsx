import OSAppActionBar from '../../../../layout/os/primitives/OSAppActionBar';
import {useNotify} from '../../../../design-system/components/StatusNotifications';
import {CalendarDays, Check, CheckCircle2, ChevronRight, Clock3, FileText, Info, Package, Plus, Send, UserRound, Warehouse, X, XCircle} from 'lucide-react';
import {useEffect, useMemo, useRef, useState} from 'react';
import {useLocation, useNavigate} from 'react-router-dom';
import {procurementRequest as apiRequest} from '../../services/procurementApi';
import {Badge, Button, Card, FeedbackMessage, Input} from '../../../../design-system/components';
import styles from './PurchaseRequests.module.css';
import PurchaseRequestForm from '../components/PurchaseRequestForm';
import PurchaseRequestsMobile from '../components/PurchaseRequestsMobile';
import PurchaseRequestMetrics from '../components/PurchaseRequestMetrics';
import PurchaseRequestsOSWorkspace from '../components/PurchaseRequestsOSWorkspace';
import {filterPurchaseRequests} from '../utils/filterPurchaseRequests';

import {BulkActionsBar,FilterBar,NoResultsState,PageHeader,PageSkeleton,SavedViews,SmartTable} from '../../../../ux-foundation/UXFoundation';
const statusMap={DRAFT:['Borrador','neutral'],PENDING:['Pendiente','warning'],APPROVED:['Aprobada','success'],REJECTED:['Rechazada','danger'],ORDERED:['Ordenada','info'],CANCELLED:['Cancelada','neutral']};
const priorityMap={LOW:'Baja',NORMAL:'Normal',HIGH:'Alta',URGENT:'Urgente'};
const newForm=()=>({title:'',warehouseId:'',justification:'',priority:'NORMAL',requiredDate:'',items:[{productId:'',quantity:1,estimatedUnitCost:0,notes:''}]});
const money=(value)=>Number(value||0).toLocaleString('es-MX',{style:'currency',currency:'MXN'});
const dateTime=(value)=>value?new Date(value).toLocaleString('es-MX',{dateStyle:'medium',timeStyle:'short'}):'—';

export default function PurchaseRequests(){
  const {prompt}=useNotify();
  const location=useLocation();
  const navigate=useNavigate();
  const osView=location.pathname==='/compras/solicitudes';
  const [requests,setRequests]=useState([]),[warehouses,setWarehouses]=useState([]),[products,setProducts]=useState([]),[loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[query,setQuery]=useState(''),[form,setForm]=useState(null),[detail,setDetail]=useState(null),[drawerTab,setDrawerTab]=useState('summary'),[message,setMessage]=useState(null);
  const [view,setView]=useState('all'),[statusFilter,setStatusFilter]=useState(''),[priorityFilter,setPriorityFilter]=useState(''),[selectedIds,setSelectedIds]=useState([]);
  const detailDialogRef=useRef(null);
  const detailOpenerRef=useRef(null);
  function openDetail(request){
    detailOpenerRef.current=document.activeElement;
    setDetail(request);
    setDrawerTab('summary');
  }
  useEffect(()=>{
    if(!detail)return;
    const dialog=detailDialogRef.current;
    const previousFocus=detailOpenerRef.current;
    const focusableSelector='button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
    dialog?.querySelector('button[aria-label="Cerrar"]')?.focus();
    function onKeyDown(event){
      if(event.key==='Escape'){
        event.preventDefault();
        setDetail(null);
        return;
      }
      if(event.key!=='Tab'||!dialog)return;
      const elements=Array.from(dialog.querySelectorAll(focusableSelector)).filter(node=>node.getClientRects().length>0);
      if(!elements.length){event.preventDefault();dialog.focus();return;}
      const first=elements[0],last=elements[elements.length-1];
      if(event.shiftKey&&(document.activeElement===first||!dialog.contains(document.activeElement))){event.preventDefault();last.focus();}
      else if(!event.shiftKey&&(document.activeElement===last||!dialog.contains(document.activeElement))){event.preventDefault();first.focus();}
    }
    document.addEventListener('keydown',onKeyDown);
    return ()=>{
      document.removeEventListener('keydown',onKeyDown);
      if(previousFocus?.isConnected)previousFocus.focus();
    };
  },[detail]);
  async function load(){setLoading(true);try{const data=await apiRequest('/purchase-requests');setRequests(data.requests||[]);setWarehouses(data.warehouses||[]);setProducts(data.products||[]);}catch(error){setMessage({type:'error',text:error.message});}finally{setLoading(false);}}
  useEffect(()=>{load();},[]);
  const filtered=useMemo(()=>filterPurchaseRequests(requests,{query,view,statusFilter,priorityFilter}),[requests,query,view,statusFilter,priorityFilter]);
  const metrics={total:requests.length,pending:requests.filter(r=>r.status==='PENDING').length,approved:requests.filter(r=>r.status==='APPROVED').length,value:requests.reduce((sum,r)=>sum+r.items.reduce((a,i)=>a+Number(i.quantity)*Number(i.estimatedUnitCost),0),0)};
  function openCreate(){const draft=newForm();draft.warehouseId=warehouses[0]?.id||'';setForm(draft);}
  function addItem(){setForm(v=>({...v,items:[...v.items,{productId:'',quantity:1,estimatedUnitCost:0,notes:''}]}));}
  function updateItem(index,key,value){setForm(v=>({...v,items:v.items.map((item,i)=>i===index?{...item,[key]:value}:item)}));}
  function selectProduct(index,id){const product=products.find(p=>p.id===id);setForm(v=>({...v,items:v.items.map((item,i)=>i===index?{...item,productId:id,estimatedUnitCost:product?Number(product.cost):0}:item)}));}
  function removeItem(index){setForm(v=>({...v,items:v.items.filter((_,i)=>i!==index)}));}
  async function save(event){event.preventDefault();setSaving(true);try{const payload={...form,items:form.items.map(i=>({...i,quantity:Number(i.quantity),estimatedUnitCost:Number(i.estimatedUnitCost)}))};await apiRequest('/purchase-requests',{method:'POST',body:payload});setForm(null);await load();setMessage({type:'success',text:'Solicitud guardada como borrador.'});}catch(error){setMessage({type:'error',text:error.message});}finally{setSaving(false);}}
  async function action(id,path,body){try{await apiRequest(`/purchase-requests/${id}/${path}`,{method:'POST',body});setDetail(null);await load();setMessage({type:'success',text:path==='submit'?'Solicitud enviada a aprobación.':body.decision==='APPROVED'?'Solicitud aprobada.':'Solicitud rechazada.'});}catch(error){setMessage({type:'error',text:error.message});}}
  if(loading)return <div className={styles.page}><PageSkeleton rows={6}/></div>;
  return <div className={styles.page}>
    {message?<FeedbackMessage tone={message.type} className={`${styles.message} ${styles[message.type]}`}>{message.text}</FeedbackMessage>:null}
    {osView ? (
      <PurchaseRequestsOSWorkspace
        requests={requests} records={filtered} metrics={metrics}
        view={view} onViewChange={setView}
        query={query} onQueryChange={setQuery}
        statusFilter={statusFilter} onStatusChange={setStatusFilter}
        priorityFilter={priorityFilter} onPriorityChange={setPriorityFilter}
        onClearFilters={()=>{setQuery('');setStatusFilter('');setPriorityFilter('');setView('all');}}
        onCreate={openCreate} onOpenFullDetail={openDetail}
        onSubmitDraft={(id)=>action(id,'submit')}
        onOpenOrders={()=>navigate('/compras/ordenes')}
        onOpenSuppliers={()=>navigate('/compras/proveedores')}
        statusMap={statusMap} priorityMap={priorityMap}
        money={money} dateTime={dateTime}
      />
    ) : (
      <>
    <PageHeader
      breadcrumbs={['Compras','Solicitudes']}
      title="Solicitudes de compra"
      description="Captura necesidades internas, envíalas a aprobación y mantén trazabilidad de cada partida."
      favorite={{path:'/compras/solicitudes',label:'Solicitudes de compra'}}
      
    />
<OSAppActionBar action={{label:'Nueva solicitud',Icon:Plus,onClick:openCreate}}/>
    <PurchaseRequestMetrics metrics={metrics}/>
    <section className={styles.v19List} data-ux-v19="purchase-request-list">
      <div className={styles.v19ListHead}>
        <div><h2>Flujo de solicitudes</h2><p>{filtered.length} de {requests.length} registros visibles</p></div>
        <SavedViews active={view} onChange={setView} items={[
          {id:'all',label:'Todas',count:requests.length},
          {id:'pending',label:'Pendientes',count:metrics.pending},
          {id:'approved',label:'Aprobadas',count:metrics.approved},
          {id:'draft',label:'Borradores',count:requests.filter(r=>r.status==='DRAFT').length},
        ]}/>
      </div>
      <FilterBar
        query={query}
        onQueryChange={setQuery}
        placeholder="Buscar folio, título, solicitante o almacén…"
        chips={[
          {id:'status',label:`Estado: ${(statusMap[statusFilter]||[statusFilter])[0]||''}`,active:Boolean(statusFilter),onRemove:()=>setStatusFilter('')},
          {id:'priority',label:`Prioridad: ${priorityMap[priorityFilter]||''}`,active:Boolean(priorityFilter),onRemove:()=>setPriorityFilter('')},
        ]}
        onClear={()=>{setStatusFilter('');setPriorityFilter('');setQuery('');setView('all')}}
      >
        <select value={statusFilter} onChange={e=>setStatusFilter(e.target.value)} aria-label="Filtrar por estado"><option value="">Todos los estados</option>{Object.entries(statusMap).map(([key,value])=><option key={key} value={key}>{value[0]}</option>)}</select>
        <select value={priorityFilter} onChange={e=>setPriorityFilter(e.target.value)} aria-label="Filtrar por prioridad"><option value="">Todas las prioridades</option>{Object.entries(priorityMap).map(([key,value])=><option key={key} value={key}>{value}</option>)}</select>
      </FilterBar>
      <BulkActionsBar count={selectedIds.length} onClear={()=>setSelectedIds([])}><button type="button" onClick={()=>setSelectedIds([])}>Exportar selección</button></BulkActionsBar>
      <PurchaseRequestsMobile requests={filtered} statusMap={statusMap} priorityMap={priorityMap} money={money} onOpen={openDetail} onResetFilters={()=>{setQuery('');setStatusFilter('');setPriorityFilter('');setView('all')}}/>
      <div className={styles.desktopRequestsTable}>
      <SmartTable ariaLabel="Solicitudes de compra" empty={!filtered.length && !query && !statusFilter && !priorityFilter ? 'No hay solicitudes registradas.' : null} footer={<><span>Mostrando {filtered.length} registros</span><span>Vista guardable · UX v19</span></>}>
        {filtered.length ? <table><thead><tr><th className={styles.checkCol}><input type="checkbox" aria-label="Seleccionar todos" checked={Boolean(filtered.length)&&filtered.every(r=>selectedIds.includes(r.id))} onChange={e=>setSelectedIds(e.target.checked?filtered.map(r=>r.id):[])}/></th><th>Folio</th><th>Solicitud</th><th>Solicitante</th><th>Almacén</th><th>Partidas</th><th>Estimado</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>{filtered.map(r=>{const status=statusMap[r.status]||[r.status,'neutral'];const total=r.items.reduce((s,i)=>s+Number(i.quantity)*Number(i.estimatedUnitCost),0);return <tr key={r.id} className={styles.clickableRow} onClick={()=>openDetail(r)}><td className={styles.checkCol} onClick={e=>e.stopPropagation()}><input type="checkbox" aria-label={`Seleccionar solicitud ${r.folio}`} checked={selectedIds.includes(r.id)} onChange={e=>setSelectedIds(ids=>e.target.checked?[...new Set([...ids,r.id])]:ids.filter(id=>id!==r.id))}/></td><td><strong>{r.folio}</strong><small>{new Date(r.createdAt).toLocaleDateString('es-MX')}</small></td><td><strong>{r.title}</strong><small>{priorityMap[r.priority]}</small></td><td>{r.requestedBy?.firstName} {r.requestedBy?.lastName}</td><td>{r.warehouse?.name}<small>{r.warehouse?.branch?.name}</small></td><td>{r.items.length}</td><td>{money(total)}</td><td><Badge tone={status[1]}>{status[0]}</Badge></td><td onClick={e=>e.stopPropagation()}><button type="button" className={styles.detailButton} aria-label={`Ver detalle de solicitud ${r.folio}`} onClick={()=>openDetail(r)}>Ver <ChevronRight size={16} aria-hidden="true"/></button></td></tr>})}</tbody></table> : <NoResultsState query={query || statusFilter || priorityFilter} onClear={()=>{setQuery('');setStatusFilter('');setPriorityFilter('');setView('all')}}/>}
      </SmartTable>
      </div>
    </section>
      </>
    )}
    {form?<PurchaseRequestForm form={form} warehouses={warehouses} products={products} saving={saving} onChange={setForm} onAddItem={addItem} onUpdateItem={updateItem} onSelectProduct={selectProduct} onRemoveItem={removeItem} onClose={()=>setForm(null)} onSubmit={save}/>:null}
    {detail?<div className={styles.recordOverlay} role="presentation">
      <button type="button" className={styles.recordBackdrop} aria-label="Cerrar detalle" onClick={()=>setDetail(null)}/>
      <section ref={detailDialogRef} tabIndex={-1} className={styles.recordModal} role="dialog" aria-modal="true" aria-labelledby="purchase-request-modal-title">
        <header className={styles.recordHero}>
          <div className={styles.recordIdentity}>
            <div className={styles.recordIcon}><FileText size={28}/></div>
            <div>
              <h2 id="purchase-request-modal-title">{detail.folio}</h2>
              <p>{detail.title}</p>
              <div className={styles.recordMeta}>
                <span><CalendarDays size={15}/> Creada {dateTime(detail.createdAt)}</span>
                <span><UserRound size={15}/> {detail.requestedBy?.firstName} {detail.requestedBy?.lastName}</span>
                <span><Warehouse size={15}/> {detail.warehouse?.name}</span>
              </div>
            </div>
          </div>
          <div className={styles.recordHeroActions}>
            <div className={`${styles.heroStatus} ${styles[`heroStatus_${detail.status}`]||''}`}>
              {detail.status==='APPROVED'?<CheckCircle2 size={18}/>:detail.status==='REJECTED'?<XCircle size={18}/>:<Clock3 size={18}/>}
              <strong>{(statusMap[detail.status]||[detail.status])[0]}</strong>
              <small>Prioridad {priorityMap[detail.priority]?.toLowerCase()}</small>
            </div>
            <button type="button" className={styles.recordClose} onClick={()=>setDetail(null)} aria-label="Cerrar"><X size={20}/></button>
          </div>
        </header>

        <nav className={styles.recordTabs} aria-label="Detalle de solicitud">
          <button type="button" className={drawerTab==='summary'?styles.recordTabActive:styles.recordTab} onClick={()=>setDrawerTab('summary')}><Info size={16}/>Resumen</button>
          <button type="button" className={drawerTab==='items'?styles.recordTabActive:styles.recordTab} onClick={()=>setDrawerTab('items')}><Package size={16}/>Partidas <span>{detail.items.length}</span></button>
          <button type="button" className={drawerTab==='approvals'?styles.recordTabActive:styles.recordTab} onClick={()=>setDrawerTab('approvals')}><CheckCircle2 size={16}/>Aprobaciones</button>
        </nav>

        <div className={styles.recordBody}>
          {drawerTab==='summary'?<>
            <div className={styles.recordSummaryGrid}>
              <section className={styles.infoCard}>
                <div className={styles.cardTitle}><Info size={18}/><h3>Información general</h3></div>
                <dl className={styles.infoList}>
                  <div><dt>Estado</dt><dd><Badge tone={(statusMap[detail.status]||[])[1]}>{(statusMap[detail.status]||[])[0]}</Badge></dd></div>
                  <div><dt>Prioridad</dt><dd><strong>{priorityMap[detail.priority]}</strong></dd></div>
                  <div><dt>Solicitante</dt><dd>{detail.requestedBy?.firstName} {detail.requestedBy?.lastName}</dd></div>
                  <div><dt>Almacén</dt><dd>{detail.warehouse?.name}</dd></div>
                  <div><dt>Sucursal</dt><dd>{detail.warehouse?.branch?.name||'—'}</dd></div>
                  <div><dt>Fecha de creación</dt><dd>{dateTime(detail.createdAt)}</dd></div>
                  <div><dt>Fecha requerida</dt><dd>{dateTime(detail.requiredDate)}</dd></div>
                </dl>
              </section>

              <div className={styles.summaryStack}>
                <section className={styles.infoCard}>
                  <div className={styles.cardTitle}><FileText size={18}/><h3>Justificación</h3></div>
                  <div className={styles.noteBox}>{detail.justification||'Sin justificación adicional.'}</div>
                </section>

                <section className={styles.infoCard}>
                  <div className={styles.cardTitle}><CheckCircle2 size={18}/><h3>Resolución</h3></div>
                  {detail.resolutionNote?
                    <div className={`${styles.resolutionBox} ${detail.status==='REJECTED'?styles.resolutionRejected:styles.resolutionApproved}`}>
                      {detail.status==='REJECTED'?<XCircle size={19}/>:<CheckCircle2 size={19}/>}
                      <div><strong>{detail.resolutionNote}</strong>{detail.resolvedAt?<small>{dateTime(detail.resolvedAt)}</small>:null}</div>
                    </div>
                  :<div className={styles.noteBox}>{detail.status==='PENDING'?'La solicitud está en proceso de aprobación.':'Aún no existe una resolución registrada.'}</div>}
                </section>
              </div>
            </div>

            <section className={styles.flowCard}>
              <div className={styles.cardTitle}><CheckCircle2 size={18}/><h3>Flujo de aprobación</h3></div>
              <div className={styles.flowTimeline}>
                <div className={`${styles.flowStep} ${styles.flowDone}`}>
                  <span><Check size={16}/></span>
                  <strong>Solicitada</strong>
                  <small>{dateTime(detail.createdAt)}</small>
                </div>
                <div className={`${styles.flowLine} ${detail.status!=='DRAFT'?styles.flowLineDone:''}`}/>
                <div className={`${styles.flowStep} ${detail.status!=='DRAFT'?styles.flowDone:''}`}>
                  <span>{detail.status!=='DRAFT'?<Check size={16}/>:<Clock3 size={15}/>}</span>
                  <strong>En revisión</strong>
                  <small>{detail.submittedAt?dateTime(detail.submittedAt):'Pendiente de envío'}</small>
                </div>
                <div className={`${styles.flowLine} ${['APPROVED','REJECTED','ORDERED'].includes(detail.status)?styles.flowLineDone:''}`}/>
                <div className={`${styles.flowStep} ${['APPROVED','ORDERED'].includes(detail.status)?styles.flowDone:detail.status==='REJECTED'?styles.flowRejected:''}`}>
                  <span>{detail.status==='REJECTED'?<X size={16}/>:['APPROVED','ORDERED'].includes(detail.status)?<Check size={16}/>:<Clock3 size={15}/>}</span>
                  <strong>{detail.status==='REJECTED'?'Rechazada':'Aprobada'}</strong>
                  <small>{detail.resolvedAt?dateTime(detail.resolvedAt):'Pendiente'}</small>
                </div>
              </div>
            </section>
          </>:null}

          {drawerTab==='items'?<section className={styles.infoCard}>
            <div className={styles.cardTitle}><Package size={18}/><h3>Partidas solicitadas</h3><span className={styles.cardCount}>{detail.items.length}</span></div>
            <div className={styles.itemsTable}>
              <div className={styles.itemsTableHead}><span>Producto</span><span>Cantidad</span><span>Costo estimado</span><span>Subtotal</span></div>
              {detail.items.map(i=><div className={styles.itemsTableRow} key={i.id}>
                <div><strong>{i.product?.name}</strong><small>{i.product?.sku}</small></div>
                <span>{i.quantity} {i.product?.unit}</span>
                <span>{money(i.estimatedUnitCost)}</span>
                <strong>{money(Number(i.quantity)*Number(i.estimatedUnitCost))}</strong>
              </div>)}
              <div className={styles.itemsTotal}><span>Total estimado</span><strong>{money(detail.items.reduce((sum,i)=>sum+Number(i.quantity)*Number(i.estimatedUnitCost),0))}</strong></div>
            </div>
          </section>:null}

          {drawerTab==='approvals'?<section className={styles.infoCard}>
            <div className={styles.cardTitle}><CheckCircle2 size={18}/><h3>Estado de aprobación</h3></div>
            <div className={styles.approvalState}>
              <div className={`${styles.approvalStateIcon} ${detail.status==='REJECTED'?styles.approvalStateRejected:''}`}>
                {detail.status==='REJECTED'?<XCircle size={24}/>:<CheckCircle2 size={24}/>}
              </div>
              <div>
                <strong>{detail.status==='PENDING'?'Pendiente de decisión':detail.status==='APPROVED'?'Solicitud aprobada':detail.status==='REJECTED'?'Solicitud rechazada':detail.status==='ORDERED'?'Solicitud convertida en orden':'Aún no enviada a aprobación'}</strong>
                <p>{detail.resolutionNote||'La trazabilidad mostrada corresponde al estado actual de la solicitud.'}</p>
              </div>
            </div>
            <div className={styles.approvalAudit}>
              <div><span>Creación</span><strong>{dateTime(detail.createdAt)}</strong></div>
              <div><span>Envío</span><strong>{dateTime(detail.submittedAt)}</strong></div>
              <div><span>Resolución</span><strong>{dateTime(detail.resolvedAt)}</strong></div>
            </div>
          </section>:null}
        </div>

        <footer className={styles.recordFooter}>
          <Button type="button" variant="ghost" onClick={()=>setDetail(null)}>Cerrar</Button>
          {detail.status==='DRAFT'?<Button icon={Send} onClick={()=>action(detail.id,'submit')}>Enviar a aprobación</Button>:null}
          {detail.status==='PENDING'?<>
            <Button variant="danger" icon={XCircle} onClick={async()=>{const note=await prompt({type:'warning',title:'Motivo del rechazo',inputLabel:'Motivo',required:true,confirmLabel:'Rechazar solicitud'});if(note?.trim())action(detail.id,'resolve',{decision:'REJECTED',note:note.trim()});}}>Rechazar</Button>
            <Button icon={Check} onClick={()=>action(detail.id,'resolve',{decision:'APPROVED',note:''})}>Aprobar</Button>
          </>:null}
        </footer>
      </section>
    </div>:null}
  </div>;
}
