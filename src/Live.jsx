import React from 'react';
import { Navigation } from 'lucide-react';

export function DriverDesk({ t }) {
  return (
    <section className="panel empty">
      <Navigation size={38} />
      <h2>{t('Ride bookings are not available yet')}</h2>
      <p>
        {t('Real ride dispatch will open only after secure server-side booking, driver and vehicle verification, safety operations, and required approvals are in place.')}
      </p>
    </section>
  );
}
