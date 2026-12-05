import { type FC } from 'react';
import { MODAL_KEY_OPEN } from '@/app/constants/app-texts.ts';
import useModalStore from '@stores/modal.store.ts';
import { useGlobalFastField } from '@/app/views/context/AppContextProvider.tsx';

export const AdminOnboardingCard: FC = () => {
  const { setIsOpen, setModalId } = useModalStore();
  const isProgressStarted = useGlobalFastField('isProgressStarted');
  const progress = useGlobalFastField('scanProgress');

  const handleOnboarding = () => {
    setModalId(MODAL_KEY_OPEN.USER_WELCOME_DOMAIN);
    setIsOpen(true);
    isProgressStarted.set(false);
    progress.set(0);
  };

  return (
    <section className="card company-admin-tool">
      <h2>Onboard</h2>
      <p>
        Inicia el proceso de bienvenida y configuración inicial del sistema.{' '}
        <button type="button" className="company-inline-link" onClick={handleOnboarding}>
          abrir onboard
        </button>
      </p>
    </section>
  );
};
