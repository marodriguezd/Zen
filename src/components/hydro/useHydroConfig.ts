import { useCallback, useEffect, useState } from 'react';
import { type HydroConfig, loadHydroConfig, saveHydroConfig } from './config';

export function useHydroConfig() {
  const [config, setConfig] = useState<HydroConfig>(loadHydroConfig);

  useEffect(() => {
    saveHydroConfig(config);
  }, [config]);

  const updateConfig = useCallback((updates: Partial<HydroConfig>) => {
    setConfig((prev) => ({ ...prev, ...updates }));
  }, []);

  return { config, updateConfig };
}
