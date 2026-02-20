// src/app/models/scheme.model.ts
import { Schema } from './api.model';

export interface Scheme {
  id: string;
  pattern: string;      // correspond à l'id du schéma (ex: "فاعل") - NON MODIFIABLE
  name: string;          // nom du schéma (ex: "اسم الفاعل") - MODIFIABLE
  createdAt?: Date;
}

// Réexportation des types API si nécessaire
export interface ApiSchema extends Schema {}