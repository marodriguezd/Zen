import { useCallback, useEffect, useState } from 'react';
import { type BreathingConfig, loadBreathingConfig, saveBreathingConfig } from './config';

export function useBreathingConfig() {
  const [config, setConfig] = useState<BreathingConfig>(loadBreathingConfig);

  useEffect(() => {
    saveBreathingConfig(config);
  }, [config]);

  const updateConfig = useCallback((updates: Partial<BreathingConfig>) => {
    setConfig((prev) => ({ ...prev, ...updates }));
  }, []);

  return { config, updateConfig };
}
