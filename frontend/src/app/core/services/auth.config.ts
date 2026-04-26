import {AuthConfig} from 'angular-oauth2-oidc';
const BASE_URL = process.env?.['BASE_URL'] || 'http://localhost:8080';
export const authConfig: AuthConfig = {
  issuer: BASE_URL,
  redirectUri: window.location.origin + "/auth/callback",
  clientId: "angular-spa",
  responseType: "code",
  scope: "openid profile",
  requireHttps: false,
  disablePKCE: false,
  showDebugInformation: true, // helps trace issues
  strictDiscoveryDocumentValidation: false,
  timeoutFactor:0.75,
  sessionChecksEnabled:false,
};
