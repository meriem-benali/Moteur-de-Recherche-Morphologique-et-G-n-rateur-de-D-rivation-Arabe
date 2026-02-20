// src/app/models/derived-word.model.ts
import { GenerateResult } from './api.model';

export interface DerivedWord {
  id: string;
  word: string;
  root: string;
  rootId?: string;        // ID du root dans notre système
  scheme: string;
  schemeId?: string;      // ID du scheme dans notre système
  schemeName?: string;    // Nom du schème pour l'affichage
  status: 'success' | 'error';
  message?: string;
  createdAt: Date;
}

// Interface pour la requête de génération
export interface GenerateRequest {
  root: string;           // Les lettres de la racine
  schemas: string[];      // Les patterns des schèmes
}

// Réexportation du type API
export { GenerateResult };