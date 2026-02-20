// src/app/services/api.service.ts
import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiResponse, RootNodeDetails, GenerateRequest, GenerateResult, ValidationResult, LoadFileResult, Schema } from '../models/api.model';

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private baseUrl = 'http://localhost:8080/api'; // À ajuster selon votre configuration

  constructor(private http: HttpClient) {}

  /**
   * Récupère toutes les racines
   * GET /api/roots
   */
  getAllRoots(): Observable<ApiResponse<string[]>> {
    return this.http.get<ApiResponse<string[]>>(`${this.baseUrl}/roots`);
  }

  /**
   * Récupère les détails d'une racine spécifique
   * GET /api/root?q={root}
   */
  getRootDetails(root: string): Observable<ApiResponse<RootNodeDetails>> {
    const params = new HttpParams().set('q', root);
    return this.http.get<ApiResponse<RootNodeDetails>>(`${this.baseUrl}/root`, { params });
  }

  /**
   * Génère des mots dérivés à partir d'une racine et de schémas
   * POST /api/generate
   */
  generateWords(request: GenerateRequest): Observable<ApiResponse<GenerateResult[]>> {
    return this.http.post<ApiResponse<GenerateResult[]>>(`${this.baseUrl}/generate`, request);
  }

  /**
   * Récupère tous les schémas disponibles
   * GET /api/schemas
   */
  getAllSchemas(): Observable<ApiResponse<Schema[]>> {
    return this.http.get<ApiResponse<Schema[]>>(`${this.baseUrl}/schemas`);
  }

  /**
   * Ajoute une nouvelle racine
   * POST /api/add-root
   */
  addRoot(root: string): Observable<ApiResponse<string>> {
    return this.http.post<ApiResponse<string>>(`${this.baseUrl}/add-root`, { root });
  }

  /**
   * Ajoute un nouveau schéma
   * POST /api/add-schema
   */
  addSchema(id: string, description: string = ''): Observable<ApiResponse<string>> {
    return this.http.post<ApiResponse<string>>(`${this.baseUrl}/add-schema`, { id, description });
  }

  /**
   * Modifie une racine existante
   * POST /api/modify-root
   */
  modifyRoot(oldRoot: string, newRoot: string): Observable<ApiResponse<string>> {
    return this.http.post<ApiResponse<string>>(`${this.baseUrl}/modify-root`, { 
      old: oldRoot, 
      new: newRoot 
    });
  }

  /**
   * Supprime une racine
   * POST /api/remove-root
   */
  removeRoot(root: string): Observable<ApiResponse<string>> {
    return this.http.post<ApiResponse<string>>(`${this.baseUrl}/remove-root`, { root });
  }

  /**
   * Modifie la description d'un schéma
   * POST /api/modify-schema
   */
  modifySchema(id: string, description: string): Observable<ApiResponse<string>> {
    return this.http.post<ApiResponse<string>>(`${this.baseUrl}/modify-schema`, { 
      id, 
      description 
    });
  }

  /**
   * Supprime un schéma
   * POST /api/remove-schema
   */
  removeSchema(id: string): Observable<ApiResponse<string>> {
    return this.http.post<ApiResponse<string>>(`${this.baseUrl}/remove-schema`, { id });
  }

  /**
   * Valide si un mot appartient à une racine
   * POST /api/validate
   */
  validateWord(word: string, root: string): Observable<ApiResponse<ValidationResult>> {
    return this.http.post<ApiResponse<ValidationResult>>(`${this.baseUrl}/validate`, { 
      word, 
      root 
    });
  }

  /**
   * Charge des racines depuis un fichier
   * POST /api/load-roots-from-file
   */
  loadRootsFromFile(filename: string): Observable<ApiResponse<LoadFileResult>> {
    return this.http.post<ApiResponse<LoadFileResult>>(`${this.baseUrl}/load-roots-from-file`, { 
      filename 
    });
  }

  /**
   * Vérifie si le serveur est accessible
   */
  checkHealth(): Observable<any> {
    return this.http.get(`${this.baseUrl}/roots`, { observe: 'response' });
  }
}