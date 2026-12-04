'use client';

import React from "react";
import { AuthProvider } from "react-oidc-context";

// these are the sites own address (localhost while developing, the S3 address once deployed)
// window doesnt exist while Next builds the static pages, so it falls back to localhost there
const siteUrl = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000'

// Amazon Cognito settings and config
const cognitoAuthConfig = {
  authority: "https://cognito-idp.us-east-2.amazonaws.com/us-east-2_WobuaD2Md",
  client_id: "3nc95kbmejk8mrh69bs7g7gu26",
  redirect_uri: siteUrl,
  response_type: "code",
  scope: "email openid aws.cognito.signin.user.admin",
};


export default function Authentication({ children }: { children : React.ReactNode }) {
    return <AuthProvider {...cognitoAuthConfig}>{children}</AuthProvider>
}