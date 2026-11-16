import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { PublicationItem } from './publication-service';

export interface PageResult<T> {
  current_page: number;
  last_page: number;
  per_page: number;
  from: number | null;
  to: number | null;
  total: number;
  data: T[];
}

export interface PublicationFilters {
  page: number;
  perPage: number;
  search: string;
  category: string;
  urgence: string;
}

@Injectable({ providedIn: 'root' })
export class PublicationAdmService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  list(f: PublicationFilters): Observable<PageResult<PublicationItem>> {
    let params = new HttpParams().set('page', f.page).set('per_page', f.perPage);
    if (f.search.trim()) params = params.set('search', f.search.trim());
    if (f.category) params = params.set('category', f.category);
    if (f.urgence) params = params.set('degre_urgence', f.urgence);

    return this.http.get<PageResult<PublicationItem>>(`${this.apiUrl}/publications`, { params });
  }
}