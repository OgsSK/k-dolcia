// src/lib/store-reports.ts
// ⚠️ Ne PAS mettre 'use server' ici — ce fichier contient des valeurs runtime
// importables par les composants client (arrays, objets, types).

export const STORE_REPORT_CATEGORIES = [
  'arnaque',
  'contrefacon',
  'contenu',
  'comportement',
  'autre',
] as const

export type StoreReportCategory = (typeof STORE_REPORT_CATEGORIES)[number]

export const STORE_REPORT_CATEGORY_LABELS: Record<StoreReportCategory, string> = {
  arnaque: 'Arnaque / fraude suspectée',
  contrefacon: 'Produit contrefait',
  contenu: 'Contenu inapproprié',
  comportement: 'Comportement inapproprié',
  autre: 'Autre',
}

export type StoreReportState =
  | { error: string }
  | { success: true; reportId?: string }
  | null