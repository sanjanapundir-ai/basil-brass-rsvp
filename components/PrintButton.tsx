'use client';

import { IconPrinter } from './Icons';

export default function PrintButton() {
  return <button type="button" onClick={() => window.print()}><IconPrinter /> Print or save as PDF</button>;
}
