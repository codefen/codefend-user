import { type FC, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { PrimaryButton } from '@/app/views/components/buttons/primary/PrimaryButton';
import { useUserData } from '#commonUserHooks/useUserData';
import { APP_MESSAGE_TOAST } from '@/app/constants/app-toast-texts';
import { baseUrl } from '@utils/config';
import { deleteCustomBaseAPi, getCustomBaseAPi, setCustomBaseAPi } from '@utils/helper';

export const PRODUCTION_API_URL = 'https://api.codefend.com/index.php';
export const RESEARCH_API_URL = 'https://api-research.codefend.com/index.php';

const ENDPOINTS = [
  {
    id: 'production',
    label: 'Production',
    host: 'api.codefend.com',
    hint: 'Backend productivo detrás de Cloudflare.',
    url: PRODUCTION_API_URL,
  },
  {
    id: 'research',
    label: 'Research / local',
    host: 'api-research.codefend.com',
    hint: 'Apunta a la máquina de research / entorno local.',
    url: RESEARCH_API_URL,
  },
] as const;

const normalizeApiUrl = (url: string) => url.trim().replace(/\/+$/, '');

export const BackendEndpointCard: FC = () => {
  const { logout } = useUserData();
  const activeUrl = normalizeApiUrl(getCustomBaseAPi() || baseUrl);
  const [selected, setSelected] = useState(() => {
    const match = ENDPOINTS.find(endpoint => normalizeApiUrl(endpoint.url) === activeUrl);
    return match?.id ?? 'production';
  });
  const [isSaving, setIsSaving] = useState(false);

  const selectedEndpoint = useMemo(
    () => ENDPOINTS.find(endpoint => endpoint.id === selected) ?? ENDPOINTS[0],
    [selected]
  );

  const isAlreadyActive =
    normalizeApiUrl(selectedEndpoint.url) === activeUrl ||
    (selected === 'production' && !getCustomBaseAPi() && normalizeApiUrl(baseUrl) === PRODUCTION_API_URL);

  const applyEndpoint = () => {
    if (isAlreadyActive) {
      toast.info('Ese backend ya está activo.');
      return;
    }

    setIsSaving(true);
    if (selectedEndpoint.id === 'production' && normalizeApiUrl(baseUrl) === PRODUCTION_API_URL) {
      deleteCustomBaseAPi();
    } else {
      setCustomBaseAPi(selectedEndpoint.url);
    }
    toast.success(APP_MESSAGE_TOAST.SERVER_UPDATED);
    logout();
    window.location.reload();
  };

  return (
    <section className="card company-backend-endpoint">
      <h2>Backend endpoint</h2>
      <p>
        Elegí a qué API apunta el panel. Production usa <code>api.codefend.com</code>; research usa{' '}
        <code>api-research.codefend.com</code> (máquina local).
      </p>
      <div className="backend-endpoint-options" role="radiogroup" aria-label="Backend endpoint">
        {ENDPOINTS.map(endpoint => {
          const isActive = normalizeApiUrl(endpoint.url) === activeUrl;
          return (
            <label
              key={endpoint.id}
              className={`backend-endpoint-option${selected === endpoint.id ? ' is-selected' : ''}${isActive ? ' is-active' : ''}`}>
              <input
                type="radio"
                name="backend-endpoint"
                value={endpoint.id}
                checked={selected === endpoint.id}
                onChange={() => setSelected(endpoint.id)}
              />
              <span className="backend-endpoint-copy">
                <strong>
                  {endpoint.label}
                  {isActive ? ' · activo' : ''}
                </strong>
                <span>{endpoint.host}</span>
                <small>{endpoint.hint}</small>
              </span>
            </label>
          );
        })}
      </div>
      <PrimaryButton
        click={applyEndpoint}
        text={isSaving ? 'Cambiando…' : 'Usar este backend'}
        buttonStyle="send"
        className="form-button"
        isDisabled={isSaving || isAlreadyActive}
      />
    </section>
  );
};
