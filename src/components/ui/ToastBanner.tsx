import React from 'react';
import { useFindIt } from '../../store/findItStore';
import { NeoToast } from './NeoToast';

export const ToastBanner: React.FC = () => {
  const { toast, clearToast } = useFindIt();

  return (
    <NeoToast
      open={Boolean(toast)}
      message={toast?.message ?? ''}
      variant={toast?.variant ?? 'success'}
      onClose={clearToast}
    />
  );
};
