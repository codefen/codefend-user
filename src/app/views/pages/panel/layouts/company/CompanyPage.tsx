import { useEffect } from 'react';
import { useMediaQuery } from 'usehooks-ts';
import { PanelInterior } from '@/app/views/pages/panel/layouts/PanelInterior';
import { useShowScreen } from '#commonHooks/useShowScreen';
import { useDashboard } from '@panelHooks/index';
import { useNewPreference } from '@panelHooks/preference/usePreferenceNew';
import { useGlobalFastFields } from '@/app/views/context/AppContextProvider';
import { APP_EVENT_TYPE, USER_LOGGING_STATE } from '@interfaces/panel';
import { CompanyIcon } from '@icons';
import { DashboardAddCollaborators } from '../dashboard/components/DashboardAddCollaborators/DashboardAddCollaborators';
import { UserPassword } from '../user-profile/component/UserPassword';
import { UserQr } from '../user-profile/component/UserQr';
import SettingOrderAndBilling from '../preferences/components/SettingOrderAndBilling';
import { ProviderScope } from '@modals/order-scope/OrderScope';
import { CancelSuscriptionModal } from '@modals/cancel-susceiption/CancelSuscriptionModal';
import { CompanyDetailsCard } from './CompanyDetailsCard';
import '../team-members/teammembers.scss';
import '../orders-payments/orderspayments.scss';
import './company.scss';

export const CompanyPage = () => {
  const [showScreen] = useShowScreen();
  const { isLoading, data } = useDashboard();
  const { data: preference, isLoading: isLoadingPreference } = useNewPreference();
  const { appEvent, userLoggingState } = useGlobalFastFields(['appEvent', 'userLoggingState']);
  const isDesktop = useMediaQuery('(min-width: 1230px)');

  useEffect(() => {
    if (userLoggingState.get !== USER_LOGGING_STATE.LOGGED_OUT) {
      appEvent.set(APP_EVENT_TYPE.TEAM_PAGE_CONDITION);
    }
  }, []);

  return (
    <PanelInterior
      title="Company"
      titleIcon={<CompanyIcon />}
      ready={showScreen}
      description="Account access, business details, team and orders."
      className={`company${!isDesktop ? ' sidebar-mobile-active' : ''}`}>
      <ProviderScope />
      <CancelSuscriptionModal />
      <section className="left">
        <div className="company-columns">
          <div className="company-stack">
            <UserPassword />
            <UserQr />
          </div>
          <div className="company-stack">
            <CompanyDetailsCard company={data?.company} />
            <DashboardAddCollaborators isLoading={isLoading} data={data} />
          </div>
        </div>
        <div className="company-orders">
          <SettingOrderAndBilling
            isLoading={isLoadingPreference}
            orders={preference.company_orders}
          />
        </div>
      </section>
    </PanelInterior>
  );
};
