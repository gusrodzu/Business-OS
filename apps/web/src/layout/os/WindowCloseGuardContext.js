import {createContext,useContext,useEffect} from 'react';

export const WindowCloseGuardContext=createContext(null);

// Opt-in for a window's form owner. No guard is registered outside a managed window.
export function useWindowCloseGuard(dirty){
  const context=useContext(WindowCloseGuardContext);
  const key=context?.windowKey;
  const register=context?.registerCloseGuard;
  useEffect(()=>{
    if(!register||!key)return undefined;
    return register(key,()=>Boolean(dirty));
  },[register,key,dirty]);
}
