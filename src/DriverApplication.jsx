import React from 'react';
import { CarFront, ShieldCheck } from 'lucide-react';

export default function DriverApplication({ t }) {
  return (
    <section className="panel empty">
      <CarFront size={38} />
      <h2>{t('Driver onboarding is not available yet')}</h2>
      <p>
        {t('Do not submit driver, licence, vehicle, insurance, or identity information until secure verification, privacy controls, and an authorized review process are ready.')}
      </p>
      <ShieldCheck size={20} aria-hidden="true" />
    </section>
  );
}
