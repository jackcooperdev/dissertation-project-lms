import {Injectable} from '@angular/core';
import {HttpClient, HttpErrorResponse} from '@angular/common/http';
import {catchError, tap} from 'rxjs/operators';
import {BehaviorSubject, Observable, throwError} from 'rxjs';
import {jwtDecode} from 'jwt-decode';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RefreshRequest {
  refresh_token: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  name: string;
}


export interface LoginResponse {
  access_token: string;
  refresh_token?: string;
  expires_in?: number;
}

@Injectable({providedIn: 'root'})
export class AuthService {
  private loggedIn$ = new BehaviorSubject<boolean>(this.hasToken());
  private api = 'http://localhost:8080/api/auth';

  private hasToken(): boolean {
    return !!localStorage.getItem('accessToken');
  }

  isLoggedIn$ = this.loggedIn$.asObservable();
  constructor(private http: HttpClient) {
  }

  login(body: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.api}/login`, body).pipe(
      tap(res => {
        this.storeTokens(res);
        this.loggedIn$.next(true);
      }),
      catchError((error: HttpErrorResponse) => {
        let message = 'Login failed';

        if (error.status === 401) {
          message = 'Incorrect email or password';
        } else if (error.status === 0) {
          message = 'Unable to reach server';
        } else if (error.error?.message) {
          message = error.error.message;
        }

        return throwError(() => new Error(message));
      })
    );
  }

  private decodeToken(token: string): any | null {
    try {
      const payload = token.split('.')[1];
      return JSON.parse(atob(payload));
    } catch {
      return null;
    }
  }

  get tokenExpiry(): number | null {
    const token = this.token;
    if (!token) return null;

    const decoded = jwtDecode(token);
    return decoded?.exp ? decoded.exp * 1000 : null; // ms
  }

  get userRole(): string | null {
    const token = this.token;
    if (!token) return null;
    const decoded = jwtDecode(token);
    // @ts-ignore
    return decoded?.role;
  }

  isTokenExpired(bufferMs = 30_000): boolean {
    const expiry = this.tokenExpiry;
    if (!expiry) return true;

    return Date.now() + bufferMs >= expiry;
  }

  register(body: RegisterRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.api}/signup`, body).pipe(
      tap(res => this.storeTokens(res)),
      catchError((error: HttpErrorResponse) => {
        let message = 'Registration failed';

        if (error.status === 401) {
          message = 'Invalid email';
        } else if (error.status === 0) {
          message = 'Unable to reach server';
        } else if (error.error?.message) {
          message = error.error.message;
        }

        return throwError(() => new Error(message));
      })
    );
  }

    getUsers(body: any): Observable<any> {
    return this.http.post<LoginResponse>(`${this.api}/grab-users`, body).pipe(
     tap(res => {
        console.log(res)
      }),
      catchError((error: HttpErrorResponse) => {
        let message = 'Registration failed';

        if (error.status === 401) {
          message = 'Invalid email';
        } else if (error.status === 0) {
          message = 'Unable to reach server';
        } else if (error.error?.message) {
          message = error.error.message;
        }

        return throwError(() => new Error(message));
      })
    );
  }

  refresh(): Observable<LoginResponse> {
  const refreshToken = localStorage.getItem('refreshToken');

  if (!refreshToken) {
    return throwError(() => new Error('No refresh token'));
  }

  return this.http.post<LoginResponse>(
    `${this.api}/refresh`,
    { refresh_token: refreshToken }
  ).pipe(
    tap(res => this.storeTokens(res))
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
    this.loggedIn$.next(false);
  }

  get token() {
    return localStorage.getItem('accessToken');
  }

  isLoggedIn(): boolean {
    return !!this.token;
  }
}
