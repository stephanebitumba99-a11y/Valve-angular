import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, forkJoin, map, of } from 'rxjs';
import { environment } from '../../environments/environment';
import { PublicationItem } from './publication-service';

export interface DashboardData {
  totalEtudiants: number;
  totalPublications: number;
  recentes: PublicationItem[];
}

/** Réponse paginée de Laravel, ou simple tableau selon la route */
type Reponse<T> = { total?: number; data?: T[] } | T[] | null | undefined;

function compter<T>(res: Reponse<T>): number {
  if (!res) return 0;
  if (Array.isArray(res)) return res.length;
  return res.total ?? res.data?.length ?? 0;
}

function liste<T>(res: Reponse<T>): T[] {
  if (!res) return [];
  return Array.isArray(res) ? res : (res.data ?? []);
}

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  load(): Observable<DashboardData> {
    return forkJoin({
      // Si les étudiants sont inaccessibles, on affiche 0 au lieu de tout bloquer
      etudiants: this.http
        .get<Reponse<unknown>>(`${this.apiUrl}/etudiants`)
        .pipe(catchError(() => of(null))),
      publications: this.http.get<Reponse<PublicationItem>>(`${this.apiUrl}/publications`),
    }).pipe(
      map(({ etudiants, publications }) => ({
        totalEtudiants: compter(etudiants),
        totalPublications: compter(publications),
        recentes: liste(publications),
      }))
    );
  }
}