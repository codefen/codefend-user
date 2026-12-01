import { PanelInterior } from '@/app/views/pages/panel/layouts/PanelInterior';
import { useCallback, useEffect, useMemo, type FC } from 'react';
import { useSearchParams } from 'react-router-dom';
import SnPreviousSearches from './components/SnPreviousSearches.tsx';
import SnsCardTitle from './components/SnsCardTitle';
import SnsSearchAndData from './components/SnsSearchAndData.tsx';
import {
  DataleakEngineSwitch,
  type DataleakEngine,
} from './components/DataleakEngineSwitch';
import { useShowScreen } from '#commonHooks/useShowScreen.ts';
import { usePreviousSearch } from '@moduleHooks/usePreviousSearch.ts';
import { useGlobalFastFields } from '@/app/views/context/AppContextProvider.tsx';
import './Sns.scss';
import '../inx/inx.scss';
import { APP_EVENT_TYPE, USER_LOGGING_STATE } from '@interfaces/panel.ts';
import Navbar from '@/app/views/components/navbar/Navbar';
import { useMediaQuery } from 'usehooks-ts';
import { DataleakDropIcon } from '@icons';
import { InxSearchAndData } from '../inx/components/InxSearchAndData.tsx';
import { InxPreviousSearches } from '../inx/components/InxPreviousSearches.tsx';

const parseEngine = (value: string | null): DataleakEngine =>
  value === 'inx' ? 'inx' : 'sns';

const SnsPanel: FC = () => {
  const [showScreen, control, refresh] = useShowScreen();
  const [searchParams, setSearchParams] = useSearchParams();
  const engine = useMemo(() => parseEngine(searchParams.get('engine')), [searchParams]);
  const snsPrevious = usePreviousSearch('sns');
  const inxPrevious = usePreviousSearch('inx');
  const { company, appEvent, userLoggingState } = useGlobalFastFields([
    'company',
    'appEvent',
    'userLoggingState',
  ]);
  const isDesktop = useMediaQuery('(min-width: 1230px)');
  const isInx = engine === 'inx';
  const activePrevious = isInx ? inxPrevious : snsPrevious;

  useEffect(() => {
    if (userLoggingState.get !== USER_LOGGING_STATE.LOGGED_OUT) {
      activePrevious.refetch();
      appEvent.set(APP_EVENT_TYPE.DATALEAK_PAGE_CONDITION);
    }
  }, [control, engine]);

  const setEngine = useCallback(
    (next: DataleakEngine) => {
      const nextParams = new URLSearchParams(searchParams);
      if (next === 'sns') {
        nextParams.delete('engine');
      } else {
        nextParams.set('engine', next);
      }
      setSearchParams(nextParams, { replace: true });
    },
    [searchParams, setSearchParams]
  );

  return (
    <PanelInterior
      title="Dataleaks explorer"
      titleIcon={<DataleakDropIcon />}
      ready={showScreen}
      className={`sb ${!isDesktop ? 'sidebar-mobile-active' : ''}`}>
      <section className="left">
        <DataleakEngineSwitch value={engine} onChange={setEngine} />

        {!isInx ? (
          <>
            <div className="mobile-cards">
              <SnsCardTitle
                arrow="none"
                title="Dataleaks search"
                description="Protect your brand.Check our data breach databases to find out if your users or business information has been exposed."
              />
            </div>

            <SnsSearchAndData refetch={refresh} />

            <div className="mobile-bottom-card">
              <p className="sns-remaining-label">
                Remaining searches: {company.get.disponibles_sns}
              </p>
            </div>
          </>
        ) : (
          <InxSearchAndData refetch={inxPrevious.refetch} />
        )}
      </section>

      <section className="right">
        <Navbar />
        {!isInx ? (
          <>
            <div className="sns-side-block">
              <SnsCardTitle
                arrow="none"
                title="Dataleaks search"
                description="Protect your brand.Check our data breach databases to find out if your users or business information has been exposed."
              />
              <p className="sns-remaining-label">
                Remaining searches: {company.get.disponibles_sns}
              </p>
            </div>
            <SnPreviousSearches
              isLoading={snsPrevious.isLoading}
              previousSearches={snsPrevious.previousSearches || []}
            />
          </>
        ) : (
          <InxPreviousSearches
            isLoading={inxPrevious.isLoading}
            previousSearches={inxPrevious.previousSearches || []}
          />
        )}
      </section>
    </PanelInterior>
  );
};

export default SnsPanel;
