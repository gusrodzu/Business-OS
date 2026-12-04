import OSAppActionBar from '../../../../layout/os/primitives/OSAppActionBar';
import {useEffect, useRef, useState} from 'react';
import {useSearchParams} from 'react-router-dom';
import {Gauge, LayoutDashboard, MonitorCog, Save} from 'lucide-react';
import {settingsRequest as apiRequest} from '../../services/settingsApi';
import {useAuth} from '../../../../auth/AuthContext';
import {useTheme} from '../../../../framework/ThemeContext';
import {Card, Switch} from '../../../../design-system/components';
import MobileAccountNav from '../components/MobileAccountNav';
import styles from './PersonalSettings.module.css';

const DEFAULTS = {
  theme:'system',
  density:'comfortable',
  reducedMotion:false,
  defaultLandingPage:'/',
};

const landingOptions = [
  ['/', 'Inicio'],
  ['/agenda', 'Agenda'],
  ['/ventas', 'Ventas'],
  ['/compras', 'Compras'],
  ['/inventario/existencias', 'Inventario'],
  ['/finanzas/flujo-efectivo', 'Flujo de efectivo'],
  ['/pos', 'Punto de venta'],
];

export default function Preferences() {
  const {user, refreshUser} = useAuth();
  const [searchParams] = useSearchParams();
  const targetSection=searchParams.get('ajuste');
  useEffect(()=>{if(['movimiento','inicio','barra','texto'].includes(targetSection)){const id=targetSection==='movimiento'?'ajuste-movimiento':targetSection==='inicio'?'ajuste-inicio':targetSection==='barra'?'ajuste-barra':'ajuste-texto';requestAnimationFrame(()=>document.getElementById(id)?.scrollIntoView({block:'start',behavior:'instant'}));}},[targetSection]);
  const scope=String(user?.id||'guest')+':'+String(user?.companyId||user?.company?.id||'none');
  const localKey='business-os-display:'+scope;
  const [displayState,setDisplayState]=useState({scope:null,dock:'normal',text:'normal'});
  const display=displayState.scope===scope?displayState:{scope,dock:'normal',text:'normal'};
  useEffect(()=>{
    let saved={};
    try{saved=JSON.parse(localStorage.getItem(localKey)||'{}')||{};}catch{/* Invalid or unavailable stored settings: use defaults. */}
    const next={scope,dock:saved.dock==='compact'?'compact':'normal',text:saved.text==='large'?'large':'normal'};
    setDisplayState(next);
  },[scope,localKey]);
  useEffect(()=>{
    if(displayState.scope!==scope)return;
    document.documentElement.dataset.osDockSize=displayState.dock;
    document.documentElement.dataset.osTextSize=displayState.text;
  },[displayState,scope]);
  function updateDisplay(key,value){
    if(displayState.scope!==scope)return;
    const next={...displayState,[key]:value};
    try{localStorage.setItem(localKey,JSON.stringify({dock:next.dock,text:next.text}));}
    catch{setMessage({type:'error',text:'No se pudo guardar esta preferencia en el navegador.'});return;}
    setDisplayState(next);
    setMessage({type:'success',text:'Preferencia de este navegador guardada.'});
  }
  const {theme, density, reducedMotion, setTheme, setDensity, setReducedMotion} = useTheme();
  const [preferences, setPreferences] = useState(DEFAULTS);
  const [saving, setSaving] = useState(false);
  const saveLock = useRef(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    const saved = {...DEFAULTS, ...(user?.preferences || {})};
    setPreferences({...saved, theme: saved.theme || theme, density: saved.density || density, reducedMotion: Boolean(saved.reducedMotion ?? reducedMotion)});
  }, [user]);

  function apply(next) {
    setPreferences(next);
    setTheme(next.theme);
    setDensity(next.density);
    setReducedMotion(Boolean(next.reducedMotion));
  }

  async function savePreferences(event) {
    event.preventDefault();
    if (saveLock.current) return;
    saveLock.current = true;
    setSaving(true);
    setMessage(null);
    try {
      const result = await apiRequest('/auth/preferences', {method:'PATCH', body:preferences});
      apply({...DEFAULTS, ...(result.preferences || preferences)});
      await refreshUser(result.user);
      setMessage({type:'success', text:'Tus preferencias se guardaron correctamente.'});
    } catch (error) {
      setMessage({type:'error', text:error.message});
    } finally {
      saveLock.current = false;
      setSaving(false);
    }
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <span className={styles.eyebrow}>Experiencia personal</span>
          <h1>Preferencias</h1>
          <p>Personaliza cómo se ve y se comporta BuzzBee para tu cuenta.</p>
        </div>
        <OSAppActionBar action={{label:saving?'Guardando…':'Guardar preferencias',Icon:Save,disabled:saving,onClick:()=>document.getElementById('preferences-settings-form')?.requestSubmit()}}/>
      </header>

      <MobileAccountNav/>

      {message ? <div className={`${styles.message} ${styles[message.type]}`} role={message.type === 'error' ? 'alert' : 'status'}>{message.text}</div> : null}

      <form id="preferences-settings-form" aria-busy={saving} className={styles.preferencesGrid} onSubmit={savePreferences}>
        <Card className={styles.sectionCard}>
          <div className={styles.sectionHeading}><div><h2>Apariencia</h2><p>Selecciona el tema visual que prefieres.</p></div><MonitorCog size={20}/></div>
          <div className={styles.choiceGrid}>
            {[
              ['system','Sistema','Sigue la configuración de Windows o del navegador'],
              ['light','Claro','Interfaz clara y luminosa'],
              ['dark','Oscuro','Interfaz oscura para ambientes de poca luz'],
            ].map(([value,label,description])=>(
              <button type="button" key={value} className={`${styles.choice} ${preferences.theme===value?styles.choiceActive:''}`} aria-pressed={preferences.theme===value} onClick={()=>apply({...preferences,theme:value})}>
                <strong>{label}</strong><span>{description}</span>
              </button>
            ))}
          </div>
        </Card>

        <Card className={styles.sectionCard} id="ajuste-movimiento">
          <div className={styles.sectionHeading}><div><h2>Densidad y movimiento</h2><p>Ajusta la cantidad de información visible y las animaciones.</p></div><Gauge size={20}/></div>
          <div className={styles.choiceGrid}>
            {[
              ['comfortable','Cómoda','Más aire entre controles y filas'],
              ['compact','Compacta','Más información visible en pantalla'],
            ].map(([value,label,description])=>(
              <button type="button" key={value} className={`${styles.choice} ${preferences.density===value?styles.choiceActive:''}`} aria-pressed={preferences.density===value} onClick={()=>apply({...preferences,density:value})}>
                <strong>{label}</strong><span>{description}</span>
              </button>
            ))}
          </div>
          <div className={styles.switchRow}>
            <Switch checked={preferences.reducedMotion} onChange={(value)=>apply({...preferences,reducedMotion:value})} label="Reducir movimiento" description="Minimiza transiciones y animaciones decorativas."/>
          </div>
        </Card>

        <Card className={styles.sectionCard} id="ajuste-inicio">
          <div className={styles.sectionHeading}><div><h2>Página inicial</h2><p>Define qué módulo quieres abrir al iniciar sesión.</p></div><LayoutDashboard size={20}/></div>
          <label className={styles.selectField}>
            <span>Página de inicio predeterminada</span>
            <select value={preferences.defaultLandingPage} onChange={(event)=>setPreferences((current)=>({...current,defaultLandingPage:event.target.value}))}>
              {landingOptions.map(([value,label])=><option value={value} key={value}>{label}</option>)}
            </select>
            <small>Si entras desde un enlace específico, BuzzBee respetará ese destino.</small>
          </label>
        </Card>
      </form>
      <section className={styles.preferencesGrid} aria-label="Personalización local del dispositivo">
        <Card className={styles.sectionCard} id="ajuste-barra">
          <div className={styles.sectionHeading}><div><h2>Barra de tareas</h2><p>Ajusta el tamaño del dock en este navegador.</p></div></div>
          <div className={styles.choiceGrid}>{[['normal','Normal'],['compact','Compacta']].map(([value,label])=><button key={value} type="button" className={`${styles.choice} ${display.dock===value?styles.choiceActive:''}`} aria-pressed={display.dock===value} onClick={()=>updateDisplay('dock',value)}><strong>{label}</strong></button>)}</div>
        </Card>
        <Card className={styles.sectionCard} id="ajuste-texto">
          <div className={styles.sectionHeading}><div><h2>Entrada de texto y lectura</h2><p>Ajusta el tamaño de lectura de la interfaz en este navegador.</p></div></div>
          <div className={styles.choiceGrid}>{[['normal','Normal'],['large','Texto grande']].map(([value,label])=><button key={value} type="button" className={`${styles.choice} ${display.text===value?styles.choiceActive:''}`} aria-pressed={display.text===value} onClick={()=>updateDisplay('text',value)}><strong>{label}</strong></button>)}</div>
        </Card>
      </section>
    </div>
  );
}
