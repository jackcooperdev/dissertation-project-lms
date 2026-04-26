import {Injectable} from "@angular/core";
import {OAuthEvent, OAuthService} from "angular-oauth2-oidc";
import {authConfig} from "./auth.config";
import {jwtDecode} from 'jwt-decode';
import {BehaviorSubject} from 'rxjs';
import {HttpClient} from '@angular/common/http';
import {Title} from '@angular/platform-browser';
import {Router} from '@angular/router';
interface DecodedToken {
  role?: string;
  avatar?: string;
  sub?:string;
}

@Injectable({ providedIn: "root" })
export class OAuthWrapperService {
  private loggedInSubject = new BehaviorSubject<boolean>(false);
  private BASE_URL:any = process.env?.['BASE_URL'] || 'http://localhost:8080';
  isLoggedIn$ = this.loggedInSubject.asObservable();
  constructor(private oauth: OAuthService,private http: HttpClient,private title:Title,private router:Router) {}

  private initialized = false;
  application_name:any='LMS'
  async init() {
    if (this.initialized) return;
    this.initialized = true;


    this.get_config().subscribe(config => {
      console.log(config.name);
      this.application_name = config.name;
      this.title.setTitle(this.application_name)
    });

    console.log(this.application_name)
    this.oauth.setStorage(localStorage);
    this.oauth.configure(authConfig);

    await this.oauth.loadDiscoveryDocument();

    await this.oauth.tryLogin();

    console.log(this.oauth.getAccessToken())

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
      if (e.type === 'token_refresh_error') {
        this.logout()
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
      `${this.BASE_URL}/api/auth/register`,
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
      console.log('HHHHHH')
      console.error("Refresh failed", err);
      throw err;
    }
  }

  logout() {
    this.http.post(
      `${this.BASE_URL}/api/auth/logout`,
      {},
      { withCredentials: true }
    ).subscribe(() => {
      this.oauth.logOut();
      this.router.navigate(['/']);
    });
  }

  updatePassword(payload:any) {
    this.http.put(
      `${this.BASE_URL}/api/auth/account`,
      payload,
      { withCredentials: true }
    ).subscribe(() => {
      console.log('update password successfully');
    });
  }


  resend_verify() {
    return this.http.get(
      `${this.BASE_URL}/api/auth/resend`,
      { withCredentials: true }
    );
  }


  get_config() {
    return this.http.get<{name:string}>(
      `${this.BASE_URL}/api/config`,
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

  get userId(): string | null {
    return this.decoded?.sub ?? null;
  }

  get app_name(): string {
    return this.application_name;
  }

  isLoggedIn(): boolean {
    return this.oauth.hasValidAccessToken();
  }
  get token(): string | null {
    return this.oauth.getAccessToken();
  }
}
