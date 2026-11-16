import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Page } from './publication-service';

export interface CommentaireItem {
  id: number;
  id_etudiant: number;
  id_publication: number;
  message: string;
  created_at: string;
  etudiant?: { id: number; name: string; first_name: string; promotion: string };
}

@Injectable({ providedIn: 'root' })
export class NouveauCommentaireService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  list(idPublication: number, page = 1): Observable<Page<CommentaireItem>> {
    const params = new HttpParams().set('id_publication', idPublication).set('page', page);
    return this.http.get<Page<CommentaireItem>>(`${this.apiUrl}/commentaires`, { params });
  }

  add(idPublication: number, message: string): Observable<CommentaireItem> {
    return this.http.post<CommentaireItem>(`${this.apiUrl}/commentaires`, {
      id_publication: idPublication,
      message,
    });
  }

  remove(id: number): Observable<unknown> {
    return this.http.delete(`${this.apiUrl}/commentaires/${id}`);
  }
}