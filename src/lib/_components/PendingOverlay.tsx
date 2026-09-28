'use client';

import { motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import { useFormStatus } from 'react-dom';

/**
 * Véu com spinner enquanto o formulário que o contém espera o servidor. Cobre o ancestral
 * posicionado mais próximo e só aparece depois de 150ms, para não piscar em respostas rápidas.
 */
export function PendingOverlay() {
  const { pending } = useFormStatus();
  if (!pending) return null;
  return (
    <motion.div
      data-pending-overlay
      role="status"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 0.15, duration: 0.2 }}
      className="bg-card/70 absolute inset-0 z-20 flex items-center justify-center"
    >
      <Loader2 aria-hidden="true" className="text-brand h-8 w-8 animate-spin" />
      <span className="sr-only">Carregando</span>
    </motion.div>
  );
}
