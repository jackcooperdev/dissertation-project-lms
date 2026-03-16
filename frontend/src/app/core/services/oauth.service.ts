import {Injectable} from "@angular/core";
import {OAuthEvent, OAuthService} from "angular-oauth2-oidc";
import {authConfig} from "./auth.config";
import {jwtDecode} from 'jwt-decode';
import {BehaviorSubject} from 'rxjs';

@Injectable({ providedIn: "root" })
export class OAuthWrapperService {
  private loggedInSubject = new BehaviorSubject<boolean>(false);

  isLoggedIn$ = this.loggedInSubject.asObservable();
  constructor(private oauth: OAuthService) {}

  private initialized = false;

  async init() {

    if (this.initialized) return;
    this.initialized = true;

    this.oauth.configure(authConfig);
    await this.oauth.loadDiscoveryDocument();
    this.oauth.setupAutomaticSilentRefresh();

    this.updateLoginState();

    this.oauth.events.subscribe((e: OAuthEvent) => {
      if (
        e.type === "token_received" ||
        e.type === "token_refreshed" ||
        e.type === "logout"
      ) {
        this.updateLoginState();
      }
    });
  }

  login() {
    this.oauth.initCodeFlow(); // redirects to /authorize
  }

  private updateLoginState() {
    this.loggedInSubject.next(this.oauth.hasValidAccessToken());
  }

  async refresh() {
    try {
      const tokens = await this.oauth.refreshToken();
      console.log("Token refreshed", tokens);
      return tokens;
    } catch (err) {
      console.error("Refresh failed", err);
      throw err;
    }
  }

  async logout() {

    await fetch("http://localhost:8080/api/auth/logout", {
      method: "POST",
      credentials: "include"
    });

    this.oauth.logOut(); // clears client token
  }


  get userRole(): string | null {
    const token = this.token;
    if (!token)  return null;

    const decoded = jwtDecode(token);
    //@ts-ignore
    return decoded?.role;
  }

  get userGrav() : string | null {
    const token = this.token;
    if (!token)  return null;
    const decoded = jwtDecode(token);
    //@ts-ignore
    return decoded?.avatar;
  }

  isLoggedIn(): boolean {
    return !!this.token;
  }
  get token() {
    return this.oauth.getAccessToken();
  }
}
