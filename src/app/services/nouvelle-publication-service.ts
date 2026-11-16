import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { PublicationItem } from './publication-service';

export interface NouvellePublicationData {
  titre: string;
  reference: string;
  category: string;
  etudiant_cible: string;
  degre_urgence: string;
  texte: string;
}

@Injectable({ providedIn: 'root' })
export class NouvellePublicationService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  /** Envoi en multipart/form-data (nécessaire pour la pièce jointe). */
  publier(data: NouvellePublicationData, fichier: File | null): Observable<PublicationItem> {
    const body = new FormData();
    (Object.keys(data) as (keyof NouvellePublicationData)[]).forEach((key) =>
      body.append(key, data[key])
    );
    if (fichier) {
      body.append('piece_jointe', fichier);
    }
    // Ne pas définir Content-Type : le navigateur ajoute le bon "boundary".
    return this.http.post<PublicationItem>(`${this.apiUrl}/publications`, body);
  }
}