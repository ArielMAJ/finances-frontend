import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';
import { Transaction, TransactionData } from './models';

@Injectable({ providedIn: 'root' })
export class TransactionService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/user/me/transactions`;

  list(): Observable<Transaction[]> {
    return this.http.get<Transaction[]>(this.url);
  }

  create(data: TransactionData): Observable<Transaction> {
    return this.http.post<Transaction>(this.url, data);
  }

  update(id: number, data: TransactionData): Observable<void> {
    return this.http.put<void>(`${this.url}/${id}`, data);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
