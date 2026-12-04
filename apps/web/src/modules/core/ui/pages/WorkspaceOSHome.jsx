import {ArrowRight, Layers3} from 'lucide-react';
import styles from './WorkspaceOSHome.module.css';

/**
 * This desktop surface is for actionable widgets, not the app library.
 * The tenant-scoped app catalog is opened from the first dock launcher.
 */
export default function WorkspaceOSHome({
  firstName, companyName, offlineDemo, onOpenWallpaper,
}) {

  return (
    <div className={styles.home} data-business-os-desktop-home="true">
      <header className={styles.welcome}>
        <div className={styles.welcomeCopy}>
          <h1>Hola, {firstName || 'bienvenido'}</h1>
          <p>{companyName || 'Empresa activa'}{offlineDemo ? ' · Modo demostración' : ''}</p>
        </div>
        <button type="button" className={styles.workspacePill} onClick={onOpenWallpaper}>
          <Layers3 size={17} aria-hidden="true"/> Personalizar escritorio <ArrowRight size={16} aria-hidden="true"/>
        </button>
      </header>

      {/* Widget board temporarily paused; implementation and saved layout retained. */}

    </div>
  );
}
