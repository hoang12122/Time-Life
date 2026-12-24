import {PublicClientApplication} from '@azure/msal-browser';
window.ms=async (clientId,tenant)=>{
const app=new PublicClientApplication({auth:{clientId,authority:'https://login.microsoftonline.com/'+tenant,redirectUri:location.origin+'/'},cache:{cacheLocation:'sessionStorage'}});
await app.initialize();
const result=await app.handleRedirectPromise(),account=result?.account||app.getAllAccounts()[0],scopes=['Files.ReadWrite'];
return {account,login:()=>app.loginRedirect({scopes,prompt:'select_account'}),logout:()=>app.logoutRedirect({account,postLogoutRedirectUri:location.origin+'/'}),token:async()=> (await app.acquireTokenSilent({account,scopes})).accessToken};
}
