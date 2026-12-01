import OSAppWindow from './OSAppWindow';
import OSAppSurface from './OSAppSurface';
import OSWindowRouteContent from './OSWindowRouteContent';
import {resolveOSApplication} from './resolveOSApplication';

// Keep registered root route trees mounted while switching or showing home.
// The outer authenticated shell must key this stage by tenant scope.
export default function OSPocketWindowStage({windows,activeKey,showDesktop,onHome,onOpenWindows,onClose}){
  return <div data-os-pocket-stage="true" hidden={showDesktop}>
    {windows.filter(item=>!item.parentKey).map(item=>{
      const app=resolveOSApplication(item.path);
      if(!app)return null;
      const visible=!showDesktop&&!item.minimized&&item.key===activeKey;
      return <div key={item.key} hidden={!visible} inert={!visible?true:undefined}
        data-os-pocket-window={item.key} data-os-window-active={visible?'true':'false'}>
        <OSAppWindow title={app.title} subtitle={app.subtitle} Icon={app.Icon} appKey={item.key}
          maximized onHome={onHome} onOpenWindows={onOpenWindows}
          onToggleMaximize={()=>{}} onClose={()=>onClose(item.key)}>
          <OSAppSurface appKey={item.key} pathname={item.path} Icon={app.Icon} subtitle={app.subtitle}>
            <OSWindowRouteContent pathname={item.path}/>
          </OSAppSurface>
        </OSAppWindow>
      </div>;
    })}
  </div>;
}
