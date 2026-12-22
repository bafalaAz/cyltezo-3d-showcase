import React from 'react';
import { ShowcaseProvider, useShowcase } from './context/ShowcaseContext';
import { HeaderShell } from './components/HeaderShell';
import { HexWallView } from './pages/HexWallView';
import { StepExplainerView } from './pages/StepExplainerView';
import { BioprocessLabPage } from './pages/BioprocessLabPage';
import { AutoinjectorStudioPage } from './pages/AutoinjectorStudioPage';
import { BatchMonitorPage } from './pages/BatchMonitorPage';
import { FacilityOpsPage } from './pages/FacilityOpsPage';

const ActiveModule: React.FC = () => {
  const { activeTab } = useShowcase();
  switch (activeTab) {
    case 'hex-wall':
      return <HexWallView />;
    case 'step-explainer':
      return <StepExplainerView />;
    case 'facility-3d':
      return <FacilityOpsPage />;
    case 'bioprocess-3d':
      return <BioprocessLabPage />;
    case 'autoinjector-3d':
      return <AutoinjectorStudioPage />;
    case 'batch-monitor':
      return <BatchMonitorPage />;
    default:
      return <HexWallView />;
  }
};

export const App: React.FC = () => (
  <ShowcaseProvider>
    <HeaderShell>
      <ActiveModule />
    </HeaderShell>
  </ShowcaseProvider>
);

export default App;
