import { type FC, useState, useEffect, useRef, type MouseEvent } from 'react';
import type { Device } from '@interfaces/panel.ts';
import { ThreeDotsVerticalIcon, OutlineLinkIcon } from '@icons';
import './network-cards.scss';

interface NetworkDevice extends Device {
  all_found_domains?: string;
  all_found_domains_value?: string;
  server_pais?: string;
  server_pais_code?: string;
  server_pais_provincia?: string;
  server_pais_ciudad?: string;
  device_class?: string;
  neuroscan_id?: string;
  neuroscan_main_domain?: string;
  source?: string;
}

interface NetworkResourceCardProps {
  resource: NetworkDevice;
  onViewReport: (resource: NetworkDevice) => void;
  onViewCredentials: (resource: NetworkDevice) => void;
  onDelete: (resource: NetworkDevice) => void;
  onAddIssue: (resource: NetworkDevice) => void;
  onAddSubNetwork: (resource: NetworkDevice) => void;
  canDelete: boolean;
  canAddIssue: boolean;
  canAddSubNetwork: boolean;
  hasIssues: boolean;
  onThreeDotsClick: (event: MouseEvent, resource: NetworkDevice) => void;
}

const parseDomains = (domainsString: string): string[] => {
  try {
    return JSON.parse(domainsString || '[]');
  } catch {
    return [];
  }
};

const hasValidCountryCode = (countryCode: string | undefined): boolean =>
  Boolean(countryCode && countryCode.length === 2);

export const NetworkResourceCard: FC<NetworkResourceCardProps> = ({
  resource,
  onThreeDotsClick,
}) => {
  const [showActions, setShowActions] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const domains = parseDomains(resource.all_found_domains || '');
  const hasSubNetwork = !!resource.resource_lan_dad;
  const serverIp = resource.device_ex_address || resource.device_in_address || 'N/A';
  const location = [resource.server_pais, resource.server_pais_provincia, resource.server_pais_ciudad]
    .filter(part => part && part !== '-')
    .join(', ');

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent | globalThis.MouseEvent) => {
      if (cardRef.current && !cardRef.current.contains(event.target as Node)) {
        setShowActions(false);
      }
    };

    if (showActions) {
      document.addEventListener('mousedown', handleClickOutside as EventListener);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside as EventListener);
    };
  }, [showActions]);

  return (
    <article
      ref={cardRef}
      className={`network-resource-card${hasSubNetwork ? ' is-subnetwork' : ''}${showActions ? ' is-actions-visible' : ''}`}
      onContextMenu={event => {
        event.preventDefault();
        setShowActions(current => !current);
      }}>
      <header className="network-resource-card__header">
        <div className="network-resource-card__title-wrap">
          <h3 className="network-resource-card__title" title={serverIp}>
            {serverIp}
          </h3>
          <span className="network-resource-card__id">ID {resource.id}</span>
        </div>
        <button
          type="button"
          className="network-resource-card__menu"
          aria-label="Network actions"
          onClick={event => onThreeDotsClick(event, resource)}>
          <ThreeDotsVerticalIcon />
        </button>
      </header>

      <div className="network-resource-card__body">
        <div className="network-resource-card__row" title={location || 'Unknown location'}>
          <span className="network-resource-card__label">Location</span>
          <span className="network-resource-card__value">
            {hasValidCountryCode(resource.server_pais_code) ? (
              <span
                className={`flag flag-${resource.server_pais_code?.toLowerCase?.()}`}
                aria-hidden="true"
              />
            ) : null}
            <span>{location || 'Unknown location'}</span>
          </span>
        </div>

        {hasSubNetwork ? (
          <div className="network-resource-card__row is-child" title={`child of ${resource.resource_lan_dad}`}>
            <span className="network-resource-card__label">Parent</span>
            <span className="network-resource-card__value">
              <OutlineLinkIcon />
              <span>child of {resource.resource_lan_dad}</span>
            </span>
          </div>
        ) : null}

        <div className="network-resource-card__row">
          <span className="network-resource-card__label">Domains</span>
          <span className="network-resource-card__value">
            {resource.all_found_domains_value || domains.length || 0}
          </span>
        </div>

        {domains.length > 0 ? (
          <ul className="network-resource-card__domains">
            {domains.map((domain, index) => (
              <li key={`${resource.id}-${domain}-${index}`} className="network-resource-card__domain" title={domain}>
                <span className="network-resource-card__dot" aria-hidden="true" />
                <span className="network-resource-card__domain-text">{domain}</span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="network-resource-card__empty">No web applications found</div>
        )}
      </div>
    </article>
  );
};
