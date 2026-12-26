import { Routes } from '@angular/router';
import { Login } from './pages/login/login';
import { Publication } from './pages/publication/publication';
import { NouvellePublication } from './pages/nouvelle-publication/nouvelle-publication';
import { AdminLayout } from './Layout/admin-layout';
import { Dashboard } from './pages/dashboard/dashboard';
import { PublicationAdm } from './pages/publication-adm/publication-adm';
import { adminGuard } from './guards/admin-guard';
import { authGuard } from './guards/auth-guard';
import { Register } from './pages/register/register';
import { NouveauCommentaire } from './pages/nouveau-commentaire/nouveau-commentaire';

export const routes: Routes = [
  { path: '', component: Login, pathMatch: 'full' },
  { path: 'register', component: Register },
  { path: 'valves', component: Publication, canActivate: [authGuard] },
  { path: 'valves/:id/commentaires', component: NouveauCommentaire, canActivate: [authGuard] },

  {
    path: 'admin',
    component: AdminLayout,
    canActivate: [adminGuard],
    children: [
      { path: '', component: Dashboard },
      { path: 'publications', component: PublicationAdm },
      { path: 'nouvelle-publication', component: NouvellePublication },
    ],
  },

  { path: '**', redirectTo: '' },
];