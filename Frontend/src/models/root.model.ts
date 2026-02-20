// src/app/models/root.model.ts
import { GenerateResult, ValidationResult, LoadFileResult } from './api.model';

export interface Root {
  id: string;
  letters: string;
  meaning: string;
  createdAt: Date;
}

// Réexportation des types API pour faciliter l'import
export { GenerateResult, ValidationResult, LoadFileResult };