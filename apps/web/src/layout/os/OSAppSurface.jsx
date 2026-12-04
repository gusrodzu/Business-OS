import {useLayoutEffect,useState} from 'react';
import {OSActionSlotContext} from './primitives/OSAppActionBar';
import {LayoutDashboard, ClipboardList, ShoppingCart, Truck, Users, Package, Wallet, FileText, BarChart3, Settings, ArrowLeftRight, CalendarDays, History, Factory, CreditCard, Receipt, Boxes, Warehouse, Landmark, Banknote, ArrowDownLeft, ArrowUpRight, Calculator, BookOpen, UserRound, FolderOpen, Clock, Scale, ListChecks, PackageCheck, ClipboardCheck, ChartLine, Target} from 'lucide-react';
import {navigationGroups} from '../../data/navigation';
import {getActiveOSAppSection,getOSAppIdentity,getOSAppSections} from './workspaceAppIdentity';
import styles from './OSAppSurface.module.css';
import AppNavigationRail from './primitives/AppNavigationRail';

const routeIcons={
 '/ventas':LayoutDashboard,'/ventas/order-to-cash':ShoppingCart,'/ventas/operacion':Truck,'/ventas/devoluciones':ArrowLeftRight,'/ventas/cobranza':Wallet,
 '/compras':LayoutDashboard,'/compras/solicitudes':ClipboardList,'/compras/ordenes':ShoppingCart,'/compras/recepciones':PackageCheck,'/compras/proveedores':Users,
 '/inventario/productos':Package,'/inventario/existencias':Boxes,'/inventario/movimientos':History,'/inventario/operaciones':ArrowLeftRight,'/almacenes':Warehouse,
 '/crm':Target,'/terceros':Users,
 '/finanzas/cuentas-por-pagar':ArrowUpRight,'/finanzas/cuentas-por-cobrar':ArrowDownLeft,'/finanzas/tesoreria':Landmark,'/gastos':Receipt,'/finanzas/presupuestos':Calculator,'/finanzas/flujo-efectivo':ChartLine,'/finanzas/conciliacion-bancaria':Scale,'/activos-fijos':Boxes,'/finanzas/contabilidad':BookOpen,
 '/recursos-humanos':UserRound,'/recursos-humanos/operacion':Clock,'/recursos-humanos/expedientes':FolderOpen,'/recursos-humanos/prenomina':Banknote,
 '/reportes':BarChart3,'/inteligencia':ChartLine,
};
function sectionIcon(label,to){
 if(routeIcons[to])return routeIcons[to];
 const key=label.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const icons=[[/resumen|inicio|general/,LayoutDashboard],[/solicitud|tarea|orden/,ClipboardList],[/recepcion|entrega|envio/,Truck],[/proveedor|cliente|contacto|empleado|equipo/,Users],[/producto|catalogo/,Package],[/almacen|existencia/,Boxes],[/cobranza|tesoreria|presupuesto/,Wallet],[/pago|cobrar|caja/,CreditCard],[/factur|fiscal/,Receipt],[/reporte|indicador|inteligencia/,BarChart3],[/configuracion|preferencia/,Settings],[/devolucion|movimiento|transferencia/,ArrowLeftRight],[/agenda|calendario/,CalendarDays],[/historial|actividad/,History],[/produccion|manufactura/,Factory],[/compra|venta/,ShoppingCart]];
 return icons.find(([pattern])=>pattern.test(key))?.[1]||FileText;
}

/** App window canvas. The shared rail owns internal routes; the OS dock and
 * launcher own app switching. The native window bar owns the app identity.
 * No duplicated breadcrumb or section-selector header. */
export default function OSAppSurface({appKey,pathname,children}){
  const [actionSlot,setActionSlot]=useState(null);
  const [hasAction,setHasAction]=useState(false);
  useLayoutEffect(()=>{
    if(!actionSlot)return;
    const sync=()=>setHasAction(Boolean(actionSlot.querySelector('[data-os-action-bar="true"]')));
    sync();const observer=new MutationObserver(sync);observer.observe(actionSlot,{childList:true,subtree:true});return ()=>observer.disconnect();
  },[actionSlot]);
  useLayoutEffect(()=>{
    if(!actionSlot)return;
    const surface=actionSlot.parentElement;
    const measure=()=>surface?.style.setProperty('--os-action-height',`${actionSlot.offsetHeight}px`);
    measure();
    const observer=new ResizeObserver(measure);
    observer.observe(actionSlot);
    return ()=>{observer.disconnect();surface?.style.removeProperty('--os-action-height');};
  },[actionSlot]);
  const identity=getOSAppIdentity(appKey);
  const sections=getOSAppSections(appKey,navigationGroups);
  const active=getActiveOSAppSection(pathname,sections);
  const hasSections=sections.length>1;
  const railItems=hasSections?sections.map(section=>({id:section.to,to:section.to,label:section.label,Icon:sectionIcon(section.label,section.to)})):[];
  const designTokens={
    '--os-app-accent':identity.accent,
    '--os-app-tint':identity.tint,
    '--os-app-accent-ink':identity.accentInk,
  };
  return <section className={styles.surface} data-os-app-surface={identity.key}
    data-os-active-section={active?.to||pathname}
    data-os-surface-version="3"
    aria-label={`Espacio de ${identity.label}`} style={designTokens}>
    <div className={styles.appNavigationWorkspace} data-has-app-rail={hasSections?'true':'false'}>
      {hasSections?<AppNavigationRail items={railItems} active={active?.to} label={`Navegación de ${identity.label}`}/>:null}
      <div className={styles.body} data-os-app-page="true" data-messenger-workspace={pathname.split(/[?#]/)[0]==='/mensajes'?'true':undefined}>
        <OSActionSlotContext.Provider value={actionSlot}>{children}</OSActionSlotContext.Provider>
      </div>
    </div>
    <div ref={setActionSlot} className={styles.actionSlot} data-os-action-slot="true">
      {!hasAction?<footer className={styles.defaultActionStatus} aria-label="Estado de la aplicación">{active?.label||identity.label}</footer>:null}
    </div>
  </section>;
}
