// src/app/services/scheme.service.ts
import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, throwError } from 'rxjs';
import { map, catchError, tap, switchMap } from 'rxjs/operators';
import { Scheme } from '../models/scheme.model';
import { ApiService } from './api.service';
import { ApiResponse, ImportResult } from '../models/api.model';

@Injectable({
  providedIn: 'root'
})
export class SchemeService {
  private schemesSubject = new BehaviorSubject<Scheme[]>([]);
  public schemes$ = this.schemesSubject.asObservable();
  
  private loadingSubject = new BehaviorSubject<boolean>(false);
  public loading$ = this.loadingSubject.asObservable();
  
  private errorSubject = new BehaviorSubject<string | null>(null);
  public error$ = this.errorSubject.asObservable();

  constructor(private apiService: ApiService) {
    this.loadInitialSchemes();
  }

  /**
   * Charge les schémas initiaux depuis le backend
   */
  private loadInitialSchemes(): void {
    this.loadingSubject.next(true);
    this.errorSubject.next(null);
    
    this.apiService.getAllSchemas().subscribe({
      next: (response) => {
        if (response.success) {
          const schemes = response.data.map((schema: any, index: number) => 
            this.mapToScheme(schema, index)
          );
          this.schemesSubject.next(schemes);
        } else {
          this.errorSubject.next(response.message);
        }
        this.loadingSubject.next(false);
      },
      error: (error) => {
        console.error('Erreur lors du chargement initial des schémas:', error);
        this.errorSubject.next('خطأ في الاتصال بالخادم');
        this.loadingSubject.next(false);
        this.schemesSubject.next([]);
      }
    });
  }

  /**
   * Mappe un schéma du backend vers notre modèle Scheme
   * Pour les schémas existants, on garde le nom tel qu'il est dans le backend
   */
  private mapToScheme(schema: any, index: number): Scheme {
    return {
      id: `scheme-${Date.now()}-${index}-${Math.random()}`,
      pattern: schema.id,           // L'id du backend est le pattern (ex: "فاعل")
      name: schema.description || this.getDefaultName(schema.id), // On garde la description du backend si elle existe, sinon nom par défaut
      createdAt: new Date()
    };
  }

  /**
   * Génère un nom par défaut basé sur le pattern (pour les nouveaux schémas uniquement)
   */
  private getDefaultName(pattern: string): string {
    const nameMap: { [key: string]: string } = {
      'فاعل': 'اسم الفاعل',
      'مفعول': 'اسم المفعول',
      'فعال': 'اسم الفعالية',
      'فعل': 'الفعل المجرد',
      'افتعل': 'الفعل المزيد'
    };
    return nameMap[pattern] || `وزن ${pattern}`;
  }

  /**
   * Rafraîchit la liste des schémas depuis le backend
   */
  refreshSchemes(): void {
    console.log('🔄 Rafraîchissement des schémas...');
    this.loadingSubject.next(true);
    
    this.apiService.getAllSchemas().subscribe({
      next: (response) => {
        console.log('✅ Schémas reçus:', response);
        if (response.success) {
          const schemes = response.data.map((schema: any, index: number) => 
            this.mapToScheme(schema, index)
          );
          this.schemesSubject.next(schemes);
          this.errorSubject.next(null);
        } else {
          this.errorSubject.next(response.message);
        }
        this.loadingSubject.next(false);
      },
      error: (error) => {
        console.error('❌ Erreur lors du rafraîchissement:', error);
        this.errorSubject.next('خطأ في الاتصال بالخادم');
        this.loadingSubject.next(false);
      }
    });
  }

  /**
   * Récupère tous les schémas (observable)
   */
  getSchemes(): Observable<Scheme[]> {
    return this.schemes$;
  }

  /**
   * Récupère tous les schémas (valeur directe)
   */
  getAllSchemesList(): Scheme[] {
    return this.schemesSubject.value;
  }

  /**
   * Récupère un schéma par son ID
   */
  getScheme(id: string): Scheme | undefined {
    return this.schemesSubject.value.find(s => s.id === id);
  }

  /**
   * Récupère un schéma par son pattern
   */
  getSchemeByPattern(pattern: string): Scheme | undefined {
    return this.schemesSubject.value.find(s => s.pattern === pattern);
  }

  /**
   * Gère les erreurs de façon centralisée
   */
  private handleError(error: any, operation: string): Observable<never> {
    console.error(`❌ Erreur ${operation}:`, error);
    
    let errorMessage = '';
    
    if (error.status === 400) {
      if (error.error && typeof error.error === 'string') {
        if (error.error.includes('exist') || error.error.includes('موجود')) {
          if (operation === 'ajout') {
            errorMessage = 'لا يمكن إضافة الوزن لأنه موجود بالفعل';
          } else {
            errorMessage = 'الوزن موجود بالفعل';
          }
        } else {
          errorMessage = error.error;
        }
      } else if (error.error && error.error.message) {
        if (error.error.message.includes('exist') || error.error.message.includes('موجود')) {
          if (operation === 'ajout') {
            errorMessage = 'لا يمكن إضافة الوزن لأنه موجود بالفعل';
          } else {
            errorMessage = 'الوزن موجود بالفعل';
          }
        } else {
          errorMessage = error.error.message;
        }
      } else {
        errorMessage = operation === 'ajout' 
          ? 'لا يمكن إضافة الوزن لأنه موجود بالفعل'
          : 'الوزن موجود بالفعل';
      }
    } else if (error.status === 0) {
      errorMessage = 'خطأ في الاتصال بالخادم';
    } else {
      errorMessage = error.message || 'حدث خطأ غير متوقع';
    }
    
    this.loadingSubject.next(false);
    this.errorSubject.next(errorMessage);
    return throwError(() => error);
  }

  /**
   * Ajoute un nouveau schéma
   */
  addScheme(schemeData: { pattern: string, name: string }): Observable<ApiResponse<string>> {
    console.log('📝 Ajout de schéma:', schemeData);
    this.loadingSubject.next(true);
    this.errorSubject.next(null);
    
    // Le backend attend { id, description }
    // On envoie le nom comme description
    return this.apiService.addSchema(schemeData.pattern, schemeData.name).pipe(
      tap(response => {
        console.log('✅ Réponse ajout:', response);
        if (response.success) {
          setTimeout(() => {
            this.refreshSchemes();
          }, 100);
        }
        this.loadingSubject.next(false);
      }),
      catchError(error => this.handleError(error, 'ajout'))
    );
  }

  /**
   * Modifie un schéma (seulement le nom est modifiable)
   */
  updateScheme(id: string, schemeData: { name: string }): Observable<ApiResponse<string>> {
    console.log('📝 Modification schéma:', id, '→ nouveau nom:', schemeData.name);
    this.loadingSubject.next(true);
    this.errorSubject.next(null);
    
    const scheme = this.getScheme(id);
    if (!scheme) {
      this.loadingSubject.next(false);
      this.errorSubject.next('الوزن غير موجود');
      return throwError(() => new Error('Scheme not found'));
    }
    
    // Le backend attend { id, description } - on met à jour la description avec le nouveau nom
    return this.apiService.modifySchema(scheme.pattern, schemeData.name).pipe(
      tap(response => {
        console.log('✅ Réponse modification:', response);
        if (response.success) {
          setTimeout(() => {
            this.refreshSchemes();
          }, 100);
        }
        this.loadingSubject.next(false);
      }),
      catchError(error => this.handleError(error, 'modification'))
    );
  }

  /**
   * Supprime un schéma
   */
  deleteScheme(pattern: string): Observable<ApiResponse<string>> {
    console.log('📝 Suppression schéma:', pattern);
    this.loadingSubject.next(true);
    this.errorSubject.next(null);
    
    return this.apiService.removeSchema(pattern).pipe(
      tap(response => {
        console.log('✅ Réponse suppression:', response);
        if (response.success) {
          setTimeout(() => {
            this.refreshSchemes();
          }, 100);
        }
        this.loadingSubject.next(false);
      }),
      catchError(error => this.handleError(error, 'suppression'))
    );
  }

  /**
   * Importe des schémas depuis un fichier
   */
  importSchemes(lines: string[]): ImportResult {
    console.log('📝 Import de schémas:', lines.length, 'lignes');
    
    const result: ImportResult = {
      title: 'نتائج الاستيراد',
      message: '',
      successful: 0,
      duplicates: 0,
      errors: 0,
      invalid: []
    };

    const validLines = lines.filter(line => line.trim().length > 0);
    const existingSchemesSet = new Set(this.schemesSubject.value.map(s => s.pattern));
    const newSchemes: Array<{pattern: string, name: string}> = [];

    validLines.forEach((line, index) => {
      const trimmed = line.trim();
      
      // Format attendu: pattern|name ou juste pattern
      const parts = trimmed.split('|');
      const pattern = parts[0].trim();

      if (!pattern) return;

      // Validation simple : le pattern ne devrait pas être trop long
      if (pattern.length > 20) {
        result.errors++;
        result.invalid.push({
          line: index + 1,
          text: trimmed,
          reason: 'الوزن طويل جداً'
        });
        return;
      }

      if (existingSchemesSet.has(pattern)) {
        result.duplicates++;
        return;
      }

      // Si un nom est fourni dans le fichier, on l'utilise, sinon on génère un nom par défaut
      const name = parts.length > 1 ? parts[1].trim() : this.getDefaultName(pattern);

      newSchemes.push({ pattern, name });
      existingSchemesSet.add(pattern);
      result.successful++;
    });

    result.message = `تم معالجة ${validLines.length} سطر من الملف`;

    // Ajouter les nouveaux schémas
    if (result.successful > 0) {
      this.addMultipleSchemes(newSchemes).subscribe({
        next: () => {
          console.log('✅ Import terminé, rafraîchissement...');
          this.refreshSchemes();
        },
        error: (err) => {
          console.error('❌ Erreur import:', err);
          result.errors = newSchemes.length;
          result.successful = 0;
          result.message = 'فشل استيراد الأوزان';
        }
      });
    }

    return result;
  }

  /**
   * Ajoute plusieurs schémas (utilisé par import)
   */
  private addMultipleSchemes(schemes: Array<{pattern: string, name: string}>): Observable<any> {
    if (schemes.length === 0) {
      return new Observable<any>(observer => {
        observer.next(null);
        observer.complete();
      });
    }
    
    this.loadingSubject.next(true);
    
    let sequence = this.apiService.addSchema(schemes[0].pattern, schemes[0].name);
    
    for (let i = 1; i < schemes.length; i++) {
      const scheme = schemes[i];
      sequence = sequence.pipe(
        switchMap(() => this.apiService.addSchema(scheme.pattern, scheme.name))
      );
    }
    
    return sequence.pipe(
      tap(() => {
        console.log(`✅ ${schemes.length} schémas ajoutés avec succès`);
        this.loadingSubject.next(false);
      }),
      catchError(error => {
        console.error('❌ Erreur lors de l\'ajout multiple:', error);
        this.loadingSubject.next(false);
        this.errorSubject.next(error.message);
        return throwError(() => error);
      })
    );
  }

  /**
   * Réinitialise l'erreur
   */
  clearError(): void {
    this.errorSubject.next(null);
  }
}