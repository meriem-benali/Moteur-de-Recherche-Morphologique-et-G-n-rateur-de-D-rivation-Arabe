// src/app/services/morphology.service.ts
import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, throwError, lastValueFrom } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { DerivedWord, GenerateRequest } from '../models/derived-word.model';
import { ApiService } from './api.service';
import { RootService } from './root.service';
import { SchemeService } from './scheme.service';
import { ApiResponse } from '../models/api.model';
import { Scheme } from '../models/scheme.model';

@Injectable({
  providedIn: 'root'
})
export class MorphologyService {
  private generatedWordsSubject = new BehaviorSubject<DerivedWord[]>([]);
  public generatedWords$ = this.generatedWordsSubject.asObservable();
  
  private loadingSubject = new BehaviorSubject<boolean>(false);
  public loading$ = this.loadingSubject.asObservable();
  
  private errorSubject = new BehaviorSubject<string | null>(null);
  public error$ = this.errorSubject.asObservable();

  // Compteur pour suivre le nombre de requêtes terminées
  private completedRequests = 0;
  private totalRequests = 0;
  private allResults: DerivedWord[] = [];

  constructor(
    private apiService: ApiService,
    private rootService: RootService,
    private schemeService: SchemeService
  ) {}

  /**
   * Génère des mots dérivés à partir d'une racine et de plusieurs schèmes
   * Envoie une requête par schème au backend (version séquentielle)
   */
  generateWords(rootId: string, schemeIds: string[]): void {
    console.log('🔤 Génération de mots:', { rootId, schemeIds });
    
    // Récupérer la racine
    const root = this.rootService.getRoot(rootId);
    if (!root) {
      this.errorSubject.next('الرجاء اختيار جذر صحيح');
      return;
    }

    // Récupérer les schèmes sélectionnés
    const selectedSchemes = schemeIds
      .map(id => this.schemeService.getScheme(id))
      .filter((scheme): scheme is Scheme => scheme !== undefined);

    if (selectedSchemes.length === 0) {
      this.errorSubject.next('الرجاء اختيار وزن واحد على الأقل');
      return;
    }

    // Initialiser les états
    this.loadingSubject.next(true);
    this.errorSubject.next(null);
    this.generatedWordsSubject.next([]); // Vider les résultats précédents
    
    this.completedRequests = 0;
    this.totalRequests = selectedSchemes.length;
    this.allResults = [];

    console.log(`📡 Envoi de ${this.totalRequests} requête(s) au backend...`);

    // Pour chaque schème, envoyer une requête séparée
    selectedSchemes.forEach((scheme, index) => {
      const request = {
        root: root.letters,
        schemas: [scheme.pattern] // Le backend attend un tableau avec un seul élément
      };

      console.log(`📡 Requête ${index + 1}/${this.totalRequests}:`, scheme.pattern);

      this.apiService.generateWords(request).subscribe({
        next: (response: ApiResponse<any[]>) => {
          console.log(`✅ Réponse pour ${scheme.pattern}:`, response);
          
          // Mapper les résultats de cette requête
          const wordsFromThisRequest = this.mapResponseToDerivedWords(
            response, 
            root, 
            scheme,
            index
          );
          
          // Ajouter aux résultats globaux
          this.allResults = [...this.allResults, ...wordsFromThisRequest];
          
          // Mettre à jour le subject avec tous les résultats accumulés
          this.generatedWordsSubject.next([...this.allResults]);
          
          // Incrémenter le compteur de requêtes terminées
          this.completedRequests++;
          
          // Vérifier si toutes les requêtes sont terminées
          if (this.completedRequests === this.totalRequests) {
            console.log('✅ Toutes les requêtes sont terminées');
            this.loadingSubject.next(false);
            
            // Trier les résultats par ordre de sélection des schèmes
            this.sortResultsBySchemeOrder(selectedSchemes);
          }
        },
        error: (error) => {
          console.error(`❌ Erreur pour ${scheme.pattern}:`, error);
          
          // Créer une entrée d'erreur pour ce schème
          const errorWord = this.createErrorEntry(root, scheme, error, index);
          this.allResults.push(errorWord);
          
          // Mettre à jour le subject
          this.generatedWordsSubject.next([...this.allResults]);
          
          // Incrémenter le compteur même en cas d'erreur
          this.completedRequests++;
          
          // Vérifier si toutes les requêtes sont terminées
          if (this.completedRequests === this.totalRequests) {
            console.log('✅ Toutes les requêtes sont terminées (avec des erreurs)');
            this.loadingSubject.next(false);
            
            // Afficher un message d'erreur global si toutes ont échoué
            if (this.allResults.every(r => r.status === 'error')) {
              this.errorSubject.next('فشلت جميع محاولات التوليد');
            }
          }
        }
      });
    });
  }

  /**
   * Version avec Promise.all pour envoyer toutes les requêtes en parallèle
   * Utilise lastValueFrom au lieu de toPromise() (recommandé pour RxJS 7+)
   */
  async generateWordsParallel(rootId: string, schemeIds: string[]): Promise<void> {
    console.log('🔤 Génération de mots (parallèle):', { rootId, schemeIds });
    
    const root = this.rootService.getRoot(rootId);
    if (!root) {
      this.errorSubject.next('الرجاء اختيار جذر صحيح');
      return;
    }

    const selectedSchemes = schemeIds
      .map(id => this.schemeService.getScheme(id))
      .filter((scheme): scheme is Scheme => scheme !== undefined);

    if (selectedSchemes.length === 0) {
      this.errorSubject.next('الرجاء اختيار وزن واحد على الأقل');
      return;
    }

    this.loadingSubject.next(true);
    this.errorSubject.next(null);
    this.generatedWordsSubject.next([]);
    this.allResults = [];
    this.totalRequests = selectedSchemes.length;
    this.completedRequests = 0;

    try {
      // Créer un tableau de promesses pour toutes les requêtes
      const promises = selectedSchemes.map(async (scheme, index) => {
        const request = {
          root: root.letters,
          schemas: [scheme.pattern]
        };

        try {
          // Utiliser lastValueFrom au lieu de toPromise() pour éviter les problèmes de type
          const response = await lastValueFrom(this.apiService.generateWords(request));
          
          // Vérifier que response n'est pas undefined
          if (response) {
            return this.mapResponseToDerivedWords(response, root, scheme, index);
          } else {
            console.warn(`⚠️ Réponse vide pour ${scheme.pattern}`);
            return [this.createErrorEntry(root, scheme, new Error('Réponse vide'), index)];
          }
        } catch (error) {
          console.error(`❌ Erreur pour ${scheme.pattern}:`, error);
          return [this.createErrorEntry(root, scheme, error, index)];
        }
      });

      // Attendre que toutes les requêtes soient terminées
      const resultsArrays = await Promise.all(promises);
      
      // Fusionner tous les résultats
      this.allResults = resultsArrays.flat();
      
      // Trier par ordre de sélection
      this.sortResultsBySchemeOrder(selectedSchemes);
      
      this.generatedWordsSubject.next([...this.allResults]);
      
    } catch (error) {
      console.error('❌ Erreur globale:', error);
      this.errorSubject.next('حدث خطأ أثناء التوليد');
    } finally {
      this.loadingSubject.next(false);
    }
  }

  /**
   * Version alternative avec forkJoin pour les observables
   */
  generateWordsWithForkJoin(rootId: string, schemeIds: string[]): void {
    console.log('🔤 Génération de mots (forkJoin):', { rootId, schemeIds });
    
    const root = this.rootService.getRoot(rootId);
    if (!root) {
      this.errorSubject.next('الرجاء اختيار جذر صحيح');
      return;
    }

    const selectedSchemes = schemeIds
      .map(id => this.schemeService.getScheme(id))
      .filter((scheme): scheme is Scheme => scheme !== undefined);

    if (selectedSchemes.length === 0) {
      this.errorSubject.next('الرجاء اختيار وزن واحد على الأقل');
      return;
    }

    this.loadingSubject.next(true);
    this.errorSubject.next(null);
    this.generatedWordsSubject.next([]);
    this.allResults = [];
    this.totalRequests = selectedSchemes.length;
    this.completedRequests = 0;

    // Créer un tableau d'observables
    const observables = selectedSchemes.map((scheme, index) => {
      const request = {
        root: root.letters,
        schemas: [scheme.pattern]
      };

      return this.apiService.generateWords(request).pipe(
        catchError(error => {
          console.error(`❌ Erreur pour ${scheme.pattern}:`, error);
          // Retourner une réponse d'erreur simulée
          return [{
            success: false,
            message: error.message || 'Erreur inconnue',
            data: []
          }];
        })
      );
    });

    // Utiliser forkJoin pour attendre toutes les requêtes
    import('rxjs').then(({ forkJoin }) => {
      forkJoin(observables).subscribe({
        next: (responses: ApiResponse<any[]>[]) => {
          responses.forEach((response, index) => {
            const scheme = selectedSchemes[index];
            const wordsFromThisRequest = this.mapResponseToDerivedWords(
              response, 
              root, 
              scheme,
              index
            );
            this.allResults = [...this.allResults, ...wordsFromThisRequest];
          });

          this.sortResultsBySchemeOrder(selectedSchemes);
          this.generatedWordsSubject.next([...this.allResults]);
          this.loadingSubject.next(false);
        },
        error: (error) => {
          console.error('❌ Erreur forkJoin:', error);
          this.errorSubject.next('حدث خطأ أثناء التوليد');
          this.loadingSubject.next(false);
        }
      });
    });
  }

  /**
   * Mappe la réponse API vers notre modèle DerivedWord
   */
  private mapResponseToDerivedWords(
    response: ApiResponse<any[]>, 
    root: any, 
    scheme: any,
    requestIndex: number
  ): DerivedWord[] {
    const words: DerivedWord[] = [];

    // Vérifier que response et response.data existent
    if (response && response.success && response.data && response.data.length > 0) {
      response.data.forEach((item, idx) => {
        const status: 'success' | 'error' = item?.status === 'success' ? 'success' : 'error';
        
        if (status === 'success' && item?.generatedWord) {
          words.push({
            id: `word-${Date.now()}-${requestIndex}-${idx}-${Math.random()}`,
            word: item.generatedWord,
            root: root.letters,
            rootId: root.id,
            scheme: item?.schema || scheme.pattern,
            schemeId: scheme.id,
            schemeName: scheme.name,
            status: 'success',
            message: item?.message,
            createdAt: new Date()
          });
        } else {
          // Même en cas d'échec, on enregistre l'information
          words.push({
            id: `word-${Date.now()}-${requestIndex}-${idx}-${Math.random()}`,
            word: '',
            root: root.letters,
            rootId: root.id,
            scheme: item?.schema || scheme.pattern,
            schemeId: scheme.id,
            schemeName: scheme.name,
            status: 'error',
            message: item?.message || 'فشل في توليد الكلمة',
            createdAt: new Date()
          });
        }
      });
    } else {
      // Cas où la réponse est un succès mais sans données
      words.push({
        id: `word-${Date.now()}-${requestIndex}-0-${Math.random()}`,
        word: '',
        root: root.letters,
        rootId: root.id,
        scheme: scheme.pattern,
        schemeId: scheme.id,
        schemeName: scheme.name,
        status: 'error',
        message: response?.message || 'لم يتم توليد أي كلمات',
        createdAt: new Date()
      });
    }

    return words;
  }

  /**
   * Crée une entrée d'erreur pour un schème qui a échoué
   */
  private createErrorEntry(root: any, scheme: any, error: any, requestIndex: number): DerivedWord {
    let errorMessage = '';
    
    if (error?.error && typeof error.error === 'string') {
      errorMessage = error.error;
    } else if (error?.error?.message) {
      errorMessage = error.error.message;
    } else if (error?.message) {
      errorMessage = error.message;
    } else {
      errorMessage = 'فشل في توليد الكلمة';
    }

    return {
      id: `error-${Date.now()}-${requestIndex}-${Math.random()}`,
      word: '',
      root: root.letters,
      rootId: root.id,
      scheme: scheme.pattern,
      schemeId: scheme.id,
      schemeName: scheme.name,
      status: 'error',
      message: errorMessage,
      createdAt: new Date()
    };
  }

  /**
   * Trie les résultats selon l'ordre des schèmes sélectionnés
   */
  private sortResultsBySchemeOrder(selectedSchemes: any[]): void {
    const currentResults = this.generatedWordsSubject.value;
    
    // Créer un map pour regrouper les résultats par schème
    const resultsByScheme = new Map();
    currentResults.forEach(result => {
      const key = result.scheme;
      if (!resultsByScheme.has(key)) {
        resultsByScheme.set(key, []);
      }
      resultsByScheme.get(key).push(result);
    });

    // Réorganiser selon l'ordre des schèmes sélectionnés
    const sortedResults: DerivedWord[] = [];
    selectedSchemes.forEach(scheme => {
      const schemeResults = resultsByScheme.get(scheme.pattern) || [];
      sortedResults.push(...schemeResults);
    });

    this.generatedWordsSubject.next(sortedResults);
  }

  /**
   * Récupère les mots générés (observable)
   */
  getGeneratedWords(): Observable<DerivedWord[]> {
    return this.generatedWords$;
  }

  /**
   * Récupère les mots générés (valeur directe)
   */
  getAllGeneratedWords(): DerivedWord[] {
    return this.generatedWordsSubject.value;
  }

  /**
   * Réinitialise la liste des mots générés
   */
  clearGeneratedWords(): void {
    this.generatedWordsSubject.next([]);
    this.completedRequests = 0;
    this.totalRequests = 0;
    this.allResults = [];
  }

  /**
   * Gère les erreurs de façon centralisée
   */
  private handleError(error: any, operation: string): void {
    console.error(`❌ Erreur ${operation}:`, error);
    
    let errorMessage = '';
    
    if (error?.status === 400) {
      if (error.error && typeof error.error === 'string') {
        errorMessage = error.error;
      } else if (error.error && error.error.message) {
        errorMessage = error.error.message;
      } else {
        errorMessage = 'بيانات غير صحيحة';
      }
    } else if (error?.status === 0) {
      errorMessage = 'خطأ في الاتصال بالخادم';
    } else {
      errorMessage = error?.message || 'حدث خطأ غير متوقع';
    }
    
    this.errorSubject.next(errorMessage);
  }

  /**
   * Réinitialise l'erreur
   */
  clearError(): void {
    this.errorSubject.next(null);
  }

  /**
   * Valide si un mot appartient à une racine
   */
  validateWord(word: string, rootLetters: string): Observable<ApiResponse<any>> {
    console.log('✅ Validation de mot:', { word, root: rootLetters });
    this.loadingSubject.next(true);
    this.errorSubject.next(null);
    
    return this.apiService.validateWord(word, rootLetters).pipe(
      tap(response => {
        console.log('✅ Réponse validation:', response);
        this.loadingSubject.next(false);
      }),
      catchError(error => {
        console.error('❌ Erreur validation:', error);
        this.handleError(error, 'validation');
        this.loadingSubject.next(false);
        return throwError(() => error);
      })
    );
  }

  /**
   * Récupère la progression (nombre de requêtes terminées / total)
   */
  getProgress(): { completed: number, total: number } {
    return {
      completed: this.completedRequests,
      total: this.totalRequests
    };
  }
}