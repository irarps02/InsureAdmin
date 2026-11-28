import { HttpClient, HttpParams } from '@angular/common/http';
import { inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

/** Query parameters accepted by list endpoints; empty values are skipped. */
export type QueryParams = Record<string, string | number | boolean | null | undefined>;

/**
 * Base class that centralises HttpClient calls for a REST resource.
 * Each concrete service exposes typed GET / POST / PUT / DELETE methods.
 */
export abstract class CrudService<T, TRequest> {
  protected readonly http = inject(HttpClient);
  protected readonly baseUrl: string;

  protected constructor(resourcePath: string) {
    this.baseUrl = `${environment.apiUrl}/${resourcePath}`;
  }

  list(params: QueryParams = {}): Observable<T[]> {
    return this.http.get<T[]>(this.baseUrl, { params: toHttpParams(params) });
  }

  get(id: number): Observable<T> {
    return this.http.get<T>(`${this.baseUrl}/${id}`);
  }

  create(body: TRequest): Observable<T> {
    return this.http.post<T>(this.baseUrl, body);
  }

  update(id: number, body: TRequest): Observable<T> {
    return this.http.put<T>(`${this.baseUrl}/${id}`, body);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}

export function toHttpParams(params: QueryParams): HttpParams {
  let httpParams = new HttpParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== null && value !== undefined && value !== '') {
      httpParams = httpParams.set(key, String(value));
    }
  }
  return httpParams;
}
