'use client';

import React from 'react';

/**
 * Simple passthrough wrapper kept for layout compatibility now that auth uses
 * open 1-step Email + Password without an invite-key gate.
 */
export default function AccessGate({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
