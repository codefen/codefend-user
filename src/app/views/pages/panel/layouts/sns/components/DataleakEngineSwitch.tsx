import { type FC, type ReactNode } from 'react';
import { DataleakDropIcon, InxIcon } from '@icons';
import './DataleakEngineSwitch.scss';

export type DataleakEngine = 'sns' | 'inx';

interface DataleakEngineSwitchProps {
  value: DataleakEngine;
  onChange: (engine: DataleakEngine) => void;
}

const ENGINES: { id: DataleakEngine; label: string; hint: string; icon: ReactNode }[] = [
  {
    id: 'sns',
    label: 'Breach DB',
    hint: 'Credential and identity leaks',
    icon: <DataleakDropIcon />,
  },
  {
    id: 'inx',
    label: 'Intelligence',
    hint: 'IntelX open-source intelligence',
    icon: <InxIcon />,
  },
];

export const DataleakEngineSwitch: FC<DataleakEngineSwitchProps> = ({ value, onChange }) => (
  <div className="dataleak-engine-switch" role="tablist" aria-label="Search engine">
    {ENGINES.map(engine => {
      const isActive = value === engine.id;
      return (
        <button
          key={engine.id}
          type="button"
          role="tab"
          aria-selected={isActive}
          className={`dataleak-engine-option${isActive ? ' is-active' : ''}`}
          onClick={() => onChange(engine.id)}
          title={engine.hint}>
          <span className="dataleak-engine-icon" aria-hidden>
            {engine.icon}
          </span>
          <span className="dataleak-engine-copy">
            <span className="dataleak-engine-label">{engine.label}</span>
            <span className="dataleak-engine-hint">{engine.hint}</span>
          </span>
        </button>
      );
    })}
  </div>
);
