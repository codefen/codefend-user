import { type FC } from 'react';
import { PrimaryButton } from '@/app/views/components/buttons/primary/PrimaryButton';
import { useGlobalFastField } from '@/app/views/context/AppContextProvider.tsx';

export const AdminQuickVariablesCard: FC = () => {
  const isOpenNetworkSetting = useGlobalFastField('isOpenNetworkSetting');

  return (
    <section className="card company-admin-tool">
      <h2>Quick variables</h2>
      <p>Configuración rápida de variables y ajustes del sistema.</p>
      <PrimaryButton
        click={() => isOpenNetworkSetting.set(true)}
        text="Abrir variables"
        buttonStyle="send"
        className="form-button"
      />
    </section>
  );
};
