import {Injectable} from "@angular/core";
import {OAuthEvent, OAuthService} from "angular-oauth2-oidc";
import {authConfig} from "./auth.config";
import {jwtDecode} from 'jwt-decode';
import {BehaviorSubject} from 'rxjs';
import {HttpClient} from '@angular/common/http';
interface DecodedToken {
  role?: string;
  avatar?: string;
}

@Injectable({ providedIn: "root" })
export class OAuthWrapperService {
  private loggedInSubject = new BehaviorSubject<boolean>(false);

  isLoggedIn$ = this.loggedInSubject.asObservable();
  constructor(private oauth: OAuthService,private http: HttpClient) {}

  private initialized = false;

  async init() {
    if (this.initialized) return;
    this.initialized = true;

    this.oauth.setStorage(localStorage);
    this.oauth.configure(authConfig);

    await this.oauth.loadDiscoveryDocumentAndTryLogin();

    this.oauth.setupAutomaticSilentRefresh();

    this.updateLoginState();

    this.oauth.events.subscribe((e: OAuthEvent) => {
      if (
        e.type === 'token_received' ||
        e.type === 'token_refreshed' ||
        e.type === 'logout'
      ) {
        this.updateLoginState();
      }
    });
  }
  login() {
    this.oauth.initCodeFlow(); // redirects to /authorize
  }

  register(data: {
    name: string
    email: string
    password: string
  }) {

    return this.http.post(
      "http://localhost:8080/api/auth/register",
      data,
      {
        withCredentials: true
      }
    );

  }

  private updateLoginState() {
    const loggedIn = this.oauth.hasValidAccessToken();
    this.loggedInSubject.next(loggedIn);
  }

  async refresh() {
    try {
      return await this.oauth.refreshToken();
    } catch (err) {
      console.error("Refresh failed", err);
      throw err;
    }
  }

  logout() {
    this.http.post(
      "http://localhost:8080/api/auth/logout",
      {},
      { withCredentials: true }
    ).subscribe(() => {
      this.oauth.logOut();
    });
  }


  resend_verify() {
    return this.http.get(
      "http://localhost:8080/api/auth/resend",
      { withCredentials: true }
    );
  }


  get userRole(): string | null {
    const role = this.decoded?.role;

    if (role === "admin") return "instructor";

    return role ?? null;
  }

get decoded(): DecodedToken | null {
  const token = this.token;
  if (!token) return null;

  return jwtDecode<DecodedToken>(token);
}

  get userGrav(): string | null {
    return this.decoded?.avatar ?? null;
  }

  isLoggedIn(): boolean {
    return this.oauth.hasValidAccessToken();
  }
  get token(): string | null {
    return this.oauth.getAccessToken();
  }
}
