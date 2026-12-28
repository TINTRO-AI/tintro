import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { EditorStore } from './EditorStore';
import { VideoStore } from './VideoStore';
import { WorkspaceStore } from './WorkspaceStore';

export interface RootStore {
  editorStore: EditorStore;
  workspaceStore: WorkspaceStore;
  videoStore: VideoStore;
}

const RootStoreContext = createContext<RootStore | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const stores = useMemo<RootStore>(
    () => ({
      editorStore: new EditorStore(),
      workspaceStore: new WorkspaceStore(),
      videoStore: new VideoStore(),
    }),
    [],
  );

  useEffect(() => {
    return () => {
      stores.editorStore.dispose();
    };
  }, [stores]);

  return (
    <RootStoreContext.Provider value={stores}>
      {children}
    </RootStoreContext.Provider>
  );
}

export function useStores(): RootStore {
  const ctx = useContext(RootStoreContext);
  if (!ctx) {
    throw new Error('useStores must be used inside <StoreProvider>');
  }
  return ctx;
}
