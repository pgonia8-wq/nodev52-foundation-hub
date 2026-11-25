export type ProgramCode = 'basic' | 'intermediate_1' | 'intermediate_2' | 'intensive_1' | 'intensive_2' | 'intensive_3';
export interface CommercialTariff { id: string; country: string; currency: string; program_code: string; amount_minor: number; available: boolean; effective_at: string }
export interface QuoteLine { studentId: string; subjectKey: string; tariff: CommercialTariff }
export interface CommercialQuote { currency: string; totalMinor: number; lines: QuoteLine[] }
