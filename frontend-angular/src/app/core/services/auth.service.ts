import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap } from 'rxjs/operators';
import { Observable } from 'rxjs';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  access_token: string;
  refresh_token?: string;
  expires_in?: number;
}

@Injectable({ providedIn: 'root' })
export class AuthService {

  private api = 'http://localhost:4000/api/oauth'; // CHANGE to your backend

  constructor(private http: HttpClient) {}

  login(body: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.api}/login`, body).pipe(
      tap((res) => this.storeTokens(res))
    );
  }

  storeTokens(res: LoginResponse) {
    localStorage.setItem('accessToken', res.access_token);

    if (res.refresh_token) {
      localStorage.setItem('refreshToken', res.refresh_token);
    }
  }

  logout() {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
  }

  get token() {
    return localStorage.getItem('accessToken');
  }

  isLoggedIn(): boolean {
    return !!this.token;
  }
}
