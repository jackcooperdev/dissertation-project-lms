export type OAuthClient = {
    id: string
    secret?: string
    redirectUris: string[]
    grants: string[]
}

export const oauthClients: OAuthClient[] = [

    {
        id: "angular-spa",
        redirectUris: [
            "http://localhost:4200/auth/callback",
            "http://localhost:4200/silent-refresh.html"
        ],
        grants: ["authorization_code","refresh_token"]
    },

    {
        id: "apidog",
        secret: process.env.APIDOG_SECRET,
        redirectUris: [
            "https://oauth.pstmn.io/v1/callback",
            "http://localhost:8080/api/auth/oauth/example"
        ],
        grants: ["authorization_code","refresh_token"]
    }

];
export function getClient(clientId: string) {
    return oauthClients.find(c => c.id === clientId);
}
