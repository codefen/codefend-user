import { PanelInterior } from '@/app/views/pages/panel/layouts/PanelInterior';
import { useShowScreen } from '#commonHooks/useShowScreen';
import { useDashboard } from '@panelHooks/index';
import { VulnerabilitiesStatus } from '@/app/views/components/VulnerabilitiesStatus/VulnerabilitiesStatus';
import { VulnerabilityRisk } from '@/app/views/components/VulnerabilityRisk/VulnerabilityRisk';
import { AddCollaboratorAction } from './components/TeamMemberPageHeader';
import { DashboardAddCollaborators } from '../dashboard/components/DashboardAddCollaborators/DashboardAddCollaborators';
import { DashboardScanStart } from '@/app/views/components/DashboardScanStart/DashboardScanStart';
import './teammembers.scss';
import { APP_EVENT_TYPE, USER_LOGGING_STATE } from '@interfaces/panel';
import { useGlobalFastFields } from '@/app/views/context/AppContextProvider';
import { useEffect } from 'react';
import Navbar from '@/app/views/components/navbar/Navbar';
import { useMediaQuery } from 'usehooks-ts';
import { UsersGroupOutline } from '@icons';
import { CompanyDetailsCard } from '../company/CompanyDetailsCard';

export const TeamMembersPage = () => {
  const [showScreen] = useShowScreen();
  const { isLoading, data } = useDashboard();
  const { appEvent, userLoggingState } = useGlobalFastFields(['appEvent', 'userLoggingState']);
  const isDesktop = useMediaQuery('(min-width: 1230px)');

  useEffect(() => {
    if (userLoggingState.get !== USER_LOGGING_STATE.LOGGED_OUT) {
      appEvent.set(APP_EVENT_TYPE.TEAM_PAGE_CONDITION);
    }
  }, []);

  return (
    <PanelInterior
      title="Team members"
      titleIcon={<UsersGroupOutline />}
      ready={showScreen}
      actions={<AddCollaboratorAction />}
      className={`team-members` + `${!isDesktop ? ' sidebar-mobile-active' : ''}`}>
      <section className="left">
        <div className="team-members-two-columns">
          <div className="left-column">
            <CompanyDetailsCard company={data?.company} />
          </div>
          <div className="right-column">
            <DashboardAddCollaborators isLoading={isLoading} data={data} />
          </div>
        </div>
      </section>
      <section className="right">
        <Navbar />
        <DashboardScanStart />
        <VulnerabilitiesStatus
          isLoading={isLoading}
          vulnerabilityByShare={data?.issues_condicion || {}}
        />
        <VulnerabilityRisk vulnerabilityByRisk={data?.issues_share || {}} isLoading={isLoading} />
      </section>
    </PanelInterior>
  );
};
