import { PanelInterior } from '@/app/views/pages/panel/layouts/PanelInterior';
import { useEffect, useState, type FC } from 'react';
import { useShowScreen } from '#commonHooks/useShowScreen';
import '../admin.scss';
import { useUserData } from '#commonUserHooks/useUserData';
import { useGlobalFastFields } from '@/app/views/context/AppContextProvider';
import { APP_EVENT_TYPE, USER_LOGGING_STATE } from '@interfaces/panel';
import { Navbar } from '@/app/views/components';
import CompanyIndexView from '@/app/views/pages/panel/layouts/admin/layouts/components/CompanyIndexView';
import { CreateCompany } from '@/app/views/pages/panel/layouts/admin/components/CreateCompany';
import { CompanyWorldMap } from '@/app/views/components/CompanyWorldMap/CompanyWorldMap';
import { useGetCompany } from '@userHooks/admins/useGetCompany';
import { useMediaQuery } from 'usehooks-ts';
import { DeleteNeuroscans } from '@/app/views/pages/panel/layouts/admin/components/DeleteNeuroscans';
import { BackendEndpointCard } from '@/app/views/pages/panel/layouts/admin/components/BackendEndpointCard';
import { AdminOnboardingCard } from '@/app/views/pages/panel/layouts/admin/components/AdminOnboardingCard';
import { AdminQuickVariablesCard } from '@/app/views/pages/panel/layouts/admin/components/AdminQuickVariablesCard';

const AdminCompany: FC = () => {
  const [mapReady, setMapReady] = useState(false);
  const [showScreen] = useShowScreen();
  const { logout, getUserdata, isAuth } = useUserData();
  const { appEvent, userLoggingState } = useGlobalFastFields(['appEvent', 'userLoggingState']);
  const isDesktop = useMediaQuery('(min-width: 1230px)');
  const { data: companies, isLoading: companiesLoading } = useGetCompany({ refreshInterval: 30_000 });

  useEffect(() => {
    const isNotAuthenticated = !getUserdata() || !isAuth;
    if (isNotAuthenticated) {
      logout();
    }
    if (userLoggingState.get !== USER_LOGGING_STATE.LOGGED_OUT) {
      appEvent.set(APP_EVENT_TYPE.ADMIN_PAGE_CONDITION);
    }
  }, [getUserdata(), isAuth]);

  return (
    <PanelInterior
      title="Compañías"
      ready={showScreen}
      contentReady={!companiesLoading && mapReady}
      description="Últimas compañías, herramientas admin y endpoint del backend."
      actions={
        <a href="#company-tools" className="company-tools-link">
          Creación y herramientas ↓
        </a>
      }
      className={`company admin-company-page ${!isDesktop ? 'sidebar-mobile-active' : ''}`}>
      <section className="left" aria-label="Directorio de compañías">
        <CompanyIndexView limit={10} />
      </section>
      <section
        className="right"
        id="company-tools"
        aria-label="Creación y herramientas administrativas">
        <Navbar />
        <BackendEndpointCard />
        <CreateCompany compact />
        <AdminOnboardingCard />
        <AdminQuickVariablesCard />
        <DeleteNeuroscans />
        <CompanyWorldMap
          onLoadSettled={setMapReady}
          companies={companies || []}
          title="Distribución geográfica"
          isLoading={companiesLoading}
        />
      </section>
    </PanelInterior>
  );
};

export default AdminCompany;
