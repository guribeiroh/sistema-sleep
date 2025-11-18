/**
 * Lazy loading de componentes pesados para melhorar performance inicial
 * Componentes são carregados apenas quando necessários (code splitting)
 */

import { lazy } from 'react';

// Formulários pesados
export const PacienteFormLazy = lazy(() =>
  import('@/components/forms/PacienteForm').then(mod => ({ default: mod.PacienteForm }))
);

export const PrescricaoFormLazy = lazy(() =>
  import('@/components/forms/PrescricaoForm').then(mod => ({ default: mod.PrescricaoForm }))
);

export const MedicamentoFormLazy = lazy(() =>
  import('@/components/forms/MedicamentoForm').then(mod => ({ default: mod.MedicamentoForm }))
);

export const LoteFormLazy = lazy(() =>
  import('@/components/forms/LoteForm').then(mod => ({ default: mod.LoteForm }))
);

// Dialogs pesados
export const IniciarAplicacaoDialogLazy = lazy(() =>
  import('@/components/dialogs/IniciarAplicacaoDialog').then(mod => ({ default: mod.IniciarAplicacaoDialog }))
);

// Componentes de calendário
export const AgendamentosCalendarLazy = lazy(() =>
  import('@/components/AgendamentosCalendar').then(mod => ({ default: mod.AgendamentosCalendar }))
);

export const CalendarioSimplesLazy = lazy(() =>
  import('@/components/CalendarioSimples').then(mod => ({ default: mod.CalendarioSimples }))
);
