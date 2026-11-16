import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface PublicationItem {
  id: number;
  titre: string;
  reference: string;
  category: string;
  etudiant_cible: string;
  degre_urgence: string;
  texte: string;
  piece_jointe: string | null;
  created_at: string;
  updated_at: string;
}

export interface Page<T> {
  current_page: number;
  last_page: number;
  total: number;
  data: T[];
}

@Injectable({ providedIn: 'root' })
export class PublicationService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  getAll(page = 1): Observable<Page<PublicationItem>> {
    const params = new HttpParams().set('page', page);
    return this.http.get<Page<PublicationItem>>(`${this.apiUrl}/publications`, { params });
  }

  getOne(id: number): Observable<PublicationItem> {
    return this.http.get<PublicationItem>(`${this.apiUrl}/publications/${id}`);
  }

  fileUrl(path: string): string {
    return `${environment.storageUrl}/${path}`;
  }

  fileName(path: string): string {
    return path.split('/').pop() ?? path;
  }
}